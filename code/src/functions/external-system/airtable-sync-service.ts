import { AirdropEvent } from '@devrev/ts-adaas';
import { AirtableClient, AirtableRecord, AirtableField } from './airtable-client';
import { DevRevCustomObjectService } from './devrev-custom-object-service';
import { FieldMapper, DevRevFieldDefinition } from './field-mapping';
import { NameTruncator } from './name-truncation';

export interface SyncConfiguration {
  baseId: string;
  baseName: string;
  selectedTables: TableSyncConfig[];
}

export interface TableSyncConfig {
  tableId: string;
  tableName: string;
  devrevObjectType: string;
  isEnabled: boolean;
  lastSyncTime?: string;
}

export interface SyncResult {
  success: boolean;
  tablesProcessed: number;
  recordsProcessed: number;
  errors: string[];
  tableResults: TableSyncResult[];
}

export interface TableSyncResult {
  tableId: string;
  tableName: string;
  devrevObjectType: string;
  success: boolean;
  recordsProcessed: number;
  customObjectCreated: boolean;
  error?: string;
}

/**
 * Main service for orchestrating Airtable to DevRev sync operations
 */
export class AirtableSyncService {
  private airtableClient: AirtableClient;
  private devrevService: DevRevCustomObjectService;
  private event: AirdropEvent;

  constructor(event: AirdropEvent) {
    this.event = event;
    this.airtableClient = new AirtableClient(event);

    const devrevEndpoint = event.execution_metadata.devrev_endpoint;
    const authToken = event.context.secrets.service_account_token;
    this.devrevService = new DevRevCustomObjectService(devrevEndpoint, authToken);
  }

  /**
   * Discover available bases for user selection
   */
  async discoverBases() {
    try {
      console.log('Discovering Airtable bases...');
      const bases = await this.airtableClient.getBases();
      console.log(`Found ${bases.length} accessible bases`);
      return bases;
    } catch (error) {
      console.error('Failed to discover bases:', error);
      throw error;
    }
  }

  /**
   * Discover tables in a specific base with suggested DevRev object names
   */
  async discoverTablesInBase(baseId: string) {
    try {
      console.log(`Discovering tables in base: ${baseId}`);
      const tables = await this.airtableClient.getTables(baseId);

      // Generate suggested DevRev object names for each table
      const tablesWithSuggestions = tables.map((table) => ({
        ...table,
        suggestedObjectName: NameTruncator.generateObjectName(table.name),
        alternativeNames: NameTruncator.generateNameSuggestions(table.name),
      }));

      console.log(`Found ${tables.length} tables in base ${baseId}`);
      return tablesWithSuggestions;
    } catch (error) {
      console.error(`Failed to discover tables in base ${baseId}:`, error);
      throw error;
    }
  }

  /**
   * Analyze table structure and generate field mappings
   */
  async analyzeTableStructure(baseId: string, tableId: string) {
    try {
      console.log(`Analyzing structure for table: ${tableId}`);
      const tableMetadata = await this.airtableClient.getTableMetadata(baseId, tableId);

      // Map Airtable fields to DevRev field definitions
      const fieldMappings = tableMetadata.fields.map((field) => ({
        airtableField: field,
        mapping: FieldMapper.mapField(field),
      }));

      // Filter out skipped fields
      const validFields = fieldMappings.filter((mapping) => !mapping.mapping.skip);
      const skippedFields = fieldMappings.filter((mapping) => mapping.mapping.skip);

      // Add external reference fields for tracking Airtable records
      const externalReferenceFields = FieldMapper.createExternalReferenceFields();
      const allDevRevFields = [
        ...externalReferenceFields,
        ...validFields.map((mapping) => mapping.mapping.devrevField),
      ];

      console.log(
        `Table ${tableId}: ${validFields.length} fields mapped, ${skippedFields.length} fields skipped, ${externalReferenceFields.length} reference fields added`
      );

      return {
        tableMetadata,
        fieldMappings: validFields,
        skippedFields,
        devrevFields: allDevRevFields,
      };
    } catch (error) {
      console.error(`Failed to analyze table structure for ${tableId}:`, error);
      throw error;
    }
  }

  /**
   * Create DevRev custom objects for selected tables
   */
  async createCustomObjectsForTables(syncConfig: SyncConfiguration): Promise<SyncResult> {
    const result: SyncResult = {
      success: true,
      tablesProcessed: 0,
      recordsProcessed: 0,
      errors: [],
      tableResults: [],
    };

    console.log(`Creating custom objects for ${syncConfig.selectedTables.length} tables`);

    for (const tableConfig of syncConfig.selectedTables) {
      if (!tableConfig.isEnabled) {
        continue;
      }

      const tableResult: TableSyncResult = {
        tableId: tableConfig.tableId,
        tableName: tableConfig.tableName,
        devrevObjectType: tableConfig.devrevObjectType,
        success: false,
        recordsProcessed: 0,
        customObjectCreated: false,
      };

      try {
        console.log(`Processing table: ${tableConfig.tableName} -> ${tableConfig.devrevObjectType}`);

        // Validate object type name
        const validation = DevRevCustomObjectService.validateObjectTypeName(tableConfig.devrevObjectType);
        if (!validation.valid) {
          throw new Error(`Invalid object type name: ${validation.error}`);
        }

        // Analyze table structure
        const analysis = await this.analyzeTableStructure(syncConfig.baseId, tableConfig.tableId);

        // Create custom object with fields
        const objectResult = await this.devrevService.createCustomObjectWithFields(
          tableConfig.devrevObjectType,
          `Airtable table: ${tableConfig.tableName} from base: ${syncConfig.baseName}`,
          analysis.devrevFields
        );

        if (!objectResult.success) {
          throw new Error(objectResult.error || 'Failed to create custom object');
        }

        tableResult.customObjectCreated = true;
        tableResult.success = true;
        result.tablesProcessed++;

        console.log(`Successfully created custom object: ${tableConfig.devrevObjectType}`);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error(`Failed to process table ${tableConfig.tableName}:`, errorMessage);

        tableResult.error = errorMessage;
        result.errors.push(`Table ${tableConfig.tableName}: ${errorMessage}`);
        result.success = false;
      }

      result.tableResults.push(tableResult);
    }

    console.log(`Custom object creation complete. Success: ${result.success}, Tables: ${result.tablesProcessed}`);
    return result;
  }

  /**
   * Perform incremental sync of data from Airtable to DevRev
   */
  async syncTableData(syncConfig: SyncConfiguration, isFullSync: boolean = false): Promise<SyncResult> {
    const result: SyncResult = {
      success: true,
      tablesProcessed: 0,
      recordsProcessed: 0,
      errors: [],
      tableResults: [],
    };

    console.log(
      `Starting ${isFullSync ? 'full' : 'incremental'} data sync for ${syncConfig.selectedTables.length} tables`
    );

    for (const tableConfig of syncConfig.selectedTables) {
      if (!tableConfig.isEnabled) {
        continue;
      }

      const tableResult: TableSyncResult = {
        tableId: tableConfig.tableId,
        tableName: tableConfig.tableName,
        devrevObjectType: tableConfig.devrevObjectType,
        success: false,
        recordsProcessed: 0,
        customObjectCreated: false,
      };

      try {
        console.log(`Syncing data for table: ${tableConfig.tableName}`);

        // Get table structure for field mapping
        const analysis = await this.analyzeTableStructure(syncConfig.baseId, tableConfig.tableId);

        // Fetch records (incremental if not full sync)
        const recordOptions: Record<string, unknown> = {
          pageSize: 100,
        };

        if (!isFullSync && tableConfig.lastSyncTime) {
          recordOptions.modifiedSince = tableConfig.lastSyncTime;
          console.log(`Incremental sync since: ${tableConfig.lastSyncTime}`);
        }

        const records = await this.airtableClient.getRecords(syncConfig.baseId, tableConfig.tableId, recordOptions);

        console.log(`Retrieved ${records.length} records from table ${tableConfig.tableName}`);

        // Transform and create records in DevRev
        let processedCount = 0;
        for (const record of records) {
          try {
            const transformedData = this.transformRecord(
              record,
              analysis.fieldMappings,
              syncConfig.baseId,
              tableConfig.tableId
            );

            // Create or update record in DevRev (upsert based on external_id)
            const upsertResult = await this.devrevService.upsertCustomObjectRecord(
              tableConfig.devrevObjectType,
              transformedData
            );

            if (upsertResult.success) {
              processedCount++;
              const action = upsertResult.created ? 'created' : 'updated';
              console.log(`${action} record ${record.id} -> ${upsertResult.recordId}`);
            } else {
              console.warn(`Failed to upsert record ${record.id}:`, upsertResult.error);
            }
          } catch (recordError) {
            console.warn(`Failed to process record ${record.id}:`, recordError);
          }
        }

        tableResult.recordsProcessed = processedCount;
        tableResult.success = true;
        result.tablesProcessed++;
        result.recordsProcessed += processedCount;

        console.log(`Successfully synced ${processedCount} records for table ${tableConfig.tableName}`);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error(`Failed to sync data for table ${tableConfig.tableName}:`, errorMessage);

        tableResult.error = errorMessage;
        result.errors.push(`Table ${tableConfig.tableName}: ${errorMessage}`);
        result.success = false;
      }

      result.tableResults.push(tableResult);
    }

    console.log(`Data sync complete. Success: ${result.success}, Records: ${result.recordsProcessed}`);
    return result;
  }

  /**
   * Transform Airtable record to DevRev custom object data
   */
  private transformRecord(
    record: AirtableRecord,
    fieldMappings: Array<{
      airtableField: AirtableField;
      mapping: { devrevField: DevRevFieldDefinition; transformValue: (value: unknown) => unknown; skip: boolean };
    }>,
    baseId: string,
    tableId: string
  ): Record<string, unknown> {
    const transformedData: Record<string, unknown> = {};

    // Add external reference tracking fields
    transformedData.external_id = record.id;
    transformedData.external_url = `https://airtable.com/${baseId}/${tableId}/${record.id}`;
    transformedData.external_system_type = 'airtable';
    transformedData.last_synced_at = new Date().toISOString();
    transformedData.airtable_base_id = baseId;
    transformedData.airtable_table_id = tableId;

    // Transform each mapped field
    for (const fieldMapping of fieldMappings) {
      const airtableFieldName = fieldMapping.airtableField.name;
      const devrevFieldName = fieldMapping.mapping.devrevField.name;
      const transform = fieldMapping.mapping.transformValue;

      const rawValue = record.fields[airtableFieldName];
      const transformedValue = transform(rawValue);

      transformedData[devrevFieldName] = transformedValue;
    }

    return transformedData;
  }

  /**
   * Test the Airtable connection
   */
  async testConnection(): Promise<boolean> {
    return this.airtableClient.testConnection();
  }
}
