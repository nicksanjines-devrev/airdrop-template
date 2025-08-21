import { ExtractorEventType, processTask, NormalizedItem } from '@devrev/ts-adaas';

import { AirtableSyncService, SyncConfiguration } from '../../external-system/airtable-sync-service';
import { ExtractorState } from '../index';

// Normalize Airtable table configuration for storage
function normalizeAirtableTable(tableConfig: any): NormalizedItem {
  return {
    id: tableConfig.tableId,
    created_date: new Date().toISOString(),
    modified_date: new Date().toISOString(),
    data: {
      table_id: tableConfig.tableId,
      table_name: tableConfig.tableName,
      base_id: tableConfig.baseId,
      devrev_object_type: tableConfig.devrevObjectType,
      sync_status: tableConfig.syncStatus || 'configured',
      last_sync: tableConfig.lastSyncTime || null,
    },
  };
}

const repos = [
  {
    itemType: 'airtable_tables',
    normalize: normalizeAirtableTable,
  },
];

processTask<ExtractorState>({
  task: async ({ adapter }) => {
    adapter.initializeRepos(repos);

    try {
      // Initialize Airtable sync service
      const syncService = new AirtableSyncService(adapter.event);

      // Get the selected table from event context
      const eventContext = adapter.event.payload.event_context;
      const selectedSyncUnitId = eventContext?.external_sync_unit_id || eventContext?.external_sync_unit;
      const selectedSyncUnitName = eventContext?.external_sync_unit_name || 'Unknown Table';

      if (!selectedSyncUnitId) {
        console.log('No table selected for data extraction');
        await adapter.emit(ExtractorEventType.ExtractionDataDone);
        return;
      }

      // Parse the sync unit ID to get base and table IDs (format: baseId_tableId)
      const [baseId, tableId] = selectedSyncUnitId.split('_');

      if (!baseId || !tableId) {
        console.error(`Invalid sync unit ID format: ${selectedSyncUnitId}`);
        await adapter.emit(ExtractorEventType.ExtractionDataError, {
          error: {
            message: `Invalid table selection format: ${selectedSyncUnitId}`,
          },
        });
        return;
      }

      console.log(
        `Creating DevRev custom object for selected table: ${selectedSyncUnitName} (${tableId}) in base ${baseId}`
      );

      // Get table info to get the proper DevRev object name and details
      console.log(`📋 [Data Extraction] Fetching table details for baseId: ${baseId}, tableId: ${tableId}`);
      
      const tables = await syncService.discoverTablesInBase(baseId);
      const selectedTable = tables.find((table: any) => table.id === tableId);

      if (!selectedTable) {
        console.error(`❌ Table ${tableId} not found in base ${baseId}. Available tables:`, tables.map(t => ({ id: t.id, name: t.name })));
        throw new Error(`Table ${tableId} not found in base ${baseId}`);
      }

      console.log(`✅ Found selected table: ${selectedTable.name} with suggested object name: ${selectedTable.suggestedObjectName}`);

      // Get base name - we need to fetch it since table doesn't include base name
      const bases = await syncService.discoverBases();
      const selectedBase = bases.find((base) => base.id === baseId);
      const baseName = selectedBase?.name || 'Unknown Base';
      
      console.log(`📋 Base name resolved: ${baseName}`);

      const syncConfig: SyncConfiguration = {
        baseId: baseId,
        baseName: baseName,
        selectedTables: [
          {
            tableId: tableId,
            tableName: selectedTable.name,
            devrevObjectType: selectedTable.suggestedObjectName,
            isEnabled: true,
          },
        ],
      };

      console.log(`Creating DevRev custom object for table: ${selectedTable.name}`);

      // Create custom objects for all selected tables
      const result = await syncService.createCustomObjectsForTables(syncConfig);

      if (!result.success) {
        console.error(`Failed to create custom object for table ${selectedTable.name}:`, result.errors);
      }

      // Store table configurations in the repo
      const tableConfigs = syncConfig.selectedTables.map((table) => ({
        ...table,
        baseId: syncConfig.baseId,
        baseName: syncConfig.baseName,
        syncStatus: result.tableResults.find((r) => r.tableId === table.tableId)?.success ? 'ready' : 'failed',
      }));

      await adapter.getRepo('airtable_tables')?.push(tableConfigs);

      // Update state
      if (adapter.state.airtable_tables) {
        adapter.state.airtable_tables.completed = true;
      }

      console.log(`✅ Data extraction phase completed. Custom object created for table: ${selectedTable.name}`);
      await adapter.emit(ExtractorEventType.ExtractionDataDone);
    } catch (error) {
      console.error('Failed to extract Airtable data:', error);
      await adapter.emit(ExtractorEventType.ExtractionDataError, {
        error: {
          message: error instanceof Error ? error.message : 'Failed to extract Airtable data',
        },
      });
    }
  },
  onTimeout: async ({ adapter }) => {
    await adapter.emit(ExtractorEventType.ExtractionDataProgress);
  },
});
