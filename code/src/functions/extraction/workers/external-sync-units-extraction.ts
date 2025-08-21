import { ExternalSyncUnit, ExtractorEventType, processTask } from '@devrev/ts-adaas';

import { AirtableSyncService } from '../../external-system/airtable-sync-service';

processTask({
  task: async ({ adapter }) => {
    const startTime = Date.now();
    console.log(`🚀 [${new Date().toISOString()}] External sync units discovery starting...`);
    
    try {
      // Initialize Airtable sync service
      console.log(`📡 [${Date.now() - startTime}ms] Step 1: Initializing Airtable sync service...`);
      const syncService = new AirtableSyncService(adapter.event);
      console.log(`✅ [${Date.now() - startTime}ms] Sync service initialized`);

      // Test connection first
      console.log(`📡 [${Date.now() - startTime}ms] Step 2: Testing Airtable connection...`);
      const connectionTest = await syncService.testConnection();
      if (!connectionTest) {
        throw new Error('Failed to connect to Airtable. Please verify your API token.');
      }
      console.log(`✅ [${Date.now() - startTime}ms] Connection test passed`);

      // Discover available bases
      console.log(`📡 [${Date.now() - startTime}ms] Step 3: Discovering Airtable bases...`);
      const bases = await syncService.discoverBases();
      console.log(`✅ [${Date.now() - startTime}ms] Found ${bases.length} accessible bases`);

      // Discover ALL tables from ALL bases and present them as selectable sync units
      // This gives users a complete view to select exactly which tables they want
      const allExternalSyncUnits: ExternalSyncUnit[] = [];
      let totalTablesFound = 0;

      console.log(`📡 [${Date.now() - startTime}ms] Step 4: Starting table discovery across ${bases.length} bases...`);

      for (let i = 0; i < bases.length; i++) {
        const base = bases[i];
        const baseStartTime = Date.now();

        try {
          console.log(`📡 [${Date.now() - startTime}ms] [${i + 1}/${bases.length}] Discovering tables in base: ${base.name} (${base.id})`);

          const tables = await syncService.discoverTablesInBase(base.id);
          const baseDuration = Date.now() - baseStartTime;
          console.log(`📊 [${Date.now() - startTime}ms] [${i + 1}/${bases.length}] Raw tables response: ${tables.length} tables found in ${baseDuration}ms`);

          // Add each table as a selectable sync unit with hierarchical naming
          const tableUnits = tables.map((table: any) => ({
            id: `${base.id}_${table.id}`, // Unique ID combining base and table
            name: `${base.name} → ${table.name}`, // Show hierarchy: "Base Name → Table Name"
            description: `Table "${table.name}" in base "${base.name}" (${base.permissionLevel} access) - Maps to DevRev object: ${table.suggestedObjectName}`,
            item_count: 0, // Will be determined during sync
            item_type: 'airtable_table',
            // Note: DevRev doesn't accept 'metadata' field, so we embed info in description and ID
          }));

          console.log(`🔄 [${Date.now() - startTime}ms] [${i + 1}/${bases.length}] Processing ${tables.length} tables into sync units...`);
          
          allExternalSyncUnits.push(...tableUnits);
          totalTablesFound += tables.length;

          console.log(
            `✅ [${Date.now() - startTime}ms] [${i + 1}/${bases.length}] Added ${tables.length} tables from "${base.name}" (${baseDuration}ms)`
          );
        } catch (error) {
          const baseDuration = Date.now() - baseStartTime;
          console.error(
            `❌ [${Date.now() - startTime}ms] [${i + 1}/${bases.length}] Failed to discover tables in base "${base.name}" (${base.id}) after ${baseDuration}ms:`,
            error
          );
          // Continue with other bases even if one fails
        }
      }

      console.log(
        `🎉 [${Date.now() - startTime}ms] Discovery completed! Found ${totalTablesFound} tables across ${bases.length} bases (${allExternalSyncUnits.length} sync units created)`
      );

      console.log(`📡 [${Date.now() - startTime}ms] Step 5: Emitting external sync units to DevRev...`);
      await adapter.emit(ExtractorEventType.ExtractionExternalSyncUnitsDone, {
        external_sync_units: allExternalSyncUnits,
      });
      console.log(`✅ [${Date.now() - startTime}ms] External sync units emitted successfully!`);
    } catch (error) {
      const totalDuration = Date.now() - startTime;
      console.error(`❌ [${totalDuration}ms] CRITICAL: External sync units extraction failed:`, error);
      
      // Log detailed error information for debugging
      if (error instanceof Error) {
        console.error(`❌ Error name: ${error.name}`);
        console.error(`❌ Error message: ${error.message}`);
        console.error(`❌ Error stack: ${error.stack}`);
      }
      
      await adapter.emit(ExtractorEventType.ExtractionExternalSyncUnitsError, {
        error: {
          message: error instanceof Error ? error.message : 'Failed to extract external sync units',
        },
      });
    }
  },
  onTimeout: async ({ adapter }) => {
    await adapter.emit(ExtractorEventType.ExtractionExternalSyncUnitsError, {
      error: {
        message: 'Failed to extract external sync units. Lambda timeout.',
      },
    });
  },
});
