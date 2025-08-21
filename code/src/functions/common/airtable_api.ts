import Airtable from 'airtable';
import { AirdropEvent } from '@devrev/ts-adaas';

export interface AirtableBase {
  id: string;
  name: string;
  permissionLevel: string;
}

export interface AirtableTable {
  id: string;
  name: string;
  primaryFieldId: string;
  description?: string;
}

export interface AirtableField {
  id: string;
  name: string;
  type: string;
  options?: Record<string, unknown>;
}

export interface AirtableRecord {
  id: string;
  createdTime: string;
  fields: Record<string, unknown>;
}

export interface AirtableTableMetadata {
  id: string;
  name: string;
  description?: string;
  fields: AirtableField[];
}

/**
 * Rate limiting helper for DevRev APIs
 * Note: Airtable SDK handles its own rate limiting automatically
 */
export class DevRevRateLimitHandler {
  private static readonly RETRY_DELAYS = [1000, 2000, 4000, 8000, 16000]; // Exponential backoff

  static async handleRateLimit<T>(operation: () => Promise<T>, maxRetries: number = 5): Promise<T> {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error: unknown) {
        // Handle DevRev 429 rate limiting
        if ((error as any).status === 429 || (error as any).statusCode === 429) {
          const retryAfter =
            (error as any).headers?.['retry-after'] || (error as any).response?.headers?.['retry-after'];

          if (attempt < maxRetries) {
            const delay = retryAfter
              ? parseInt(retryAfter) * 1000
              : this.RETRY_DELAYS[Math.min(attempt, this.RETRY_DELAYS.length - 1)];

            console.log(`DevRev API rate limited. Retrying in ${delay}ms (attempt ${attempt + 1}/${maxRetries})`);
            await new Promise((resolve) => setTimeout(resolve, delay));
            continue;
          }
        }

        throw error;
      }
    }
    throw new Error('Max retries exceeded for DevRev API');
  }
}

export class AirtableClient {
  private airtable: Airtable;
  private apiToken: string;

  constructor(event: AirdropEvent) {
    this.apiToken = event.payload.connection_data.key;
    this.airtable = new Airtable({
      apiKey: this.apiToken,
      requestTimeout: 30000, // 30 second timeout
    });
  }

  /**
   * Fetch all accessible bases for the authenticated user
   * Note: Airtable SDK handles rate limiting automatically
   */
  async getBases(): Promise<AirtableBase[]> {
    console.log(`🔍 getBases(): Starting API call to fetch bases...`);
    const startTime = Date.now();
    
    try {
      // Use the meta API to get bases
      console.log(`📡 getBases(): Making GET request to https://api.airtable.com/v0/meta/bases`);
      
      const response = await fetch('https://api.airtable.com/v0/meta/bases', {
        headers: {
          Authorization: `Bearer ${this.apiToken.substring(0, 10)}...`, // Log partial token for debugging
          'Content-Type': 'application/json',
        },
        // Add timeout to prevent hanging
        signal: AbortSignal.timeout(15000) // 15 second timeout
      });

      const fetchDuration = Date.now() - startTime;
      console.log(`📡 getBases(): Fetch completed in ${fetchDuration}ms, status: ${response.status}`);

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ getBases(): API error ${response.status}: ${errorText}`);
        throw new Error(`Failed to fetch bases: ${response.status} ${response.statusText} - ${errorText}`);
      }

      console.log(`📋 getBases(): Parsing JSON response...`);
      const data = await response.json();
      
      console.log(`✅ getBases(): Successfully parsed response with ${data.bases?.length || 0} bases`);
      
      const bases = data.bases.map((base: { id: string; name: string; permissionLevel: string }) => ({
        id: base.id,
        name: base.name,
        permissionLevel: base.permissionLevel,
      }));
      
      console.log(`🎉 getBases(): Completed successfully in ${Date.now() - startTime}ms`);
      return bases;
    } catch (error) {
      const totalDuration = Date.now() - startTime;
      console.error(`❌ getBases(): Failed after ${totalDuration}ms:`, error);
      throw error;
    }
  }

  /**
   * Fetch tables for a specific base
   * Note: Airtable SDK handles rate limiting automatically
   */
  async getTables(baseId: string): Promise<AirtableTable[]> {
    const maxRetries = 3;
    let attempt = 0;

    while (attempt < maxRetries) {
      try {
        console.log(`📡 API call: GET /meta/bases/${baseId}/tables (attempt ${attempt + 1}/${maxRetries})`);

        const response = await fetch(`https://api.airtable.com/v0/meta/bases/${baseId}/tables`, {
          headers: {
            Authorization: `Bearer ${this.apiToken}`,
            'Content-Type': 'application/json',
          },
          // Add timeout to prevent hanging
          signal: AbortSignal.timeout(10000), // 10 second timeout
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(
            `Failed to fetch tables for base ${baseId}: ${response.status} ${response.statusText} - ${errorText}`
          );
        }

        const data = await response.json();
        console.log(`✅ API response: Found ${data.tables?.length || 0} tables for base ${baseId}`);

        return data.tables.map(
          (table: { id: string; name: string; description?: string; primaryFieldId?: string }) => ({
            id: table.id,
            name: table.name,
            primaryFieldId: table.primaryFieldId,
            description: table.description,
          })
        );
      } catch (error) {
        attempt++;
        console.error(`❌ Attempt ${attempt}/${maxRetries} failed for base ${baseId}:`, error);

        if (attempt >= maxRetries) {
          throw error;
        }

        // Wait before retrying (exponential backoff)
        await new Promise((resolve) => setTimeout(resolve, Math.pow(2, attempt) * 1000));
      }
    }

    throw new Error(`Failed to fetch tables after ${maxRetries} attempts`);
  }

  /**
   * Fetch detailed metadata for a specific table including field definitions
   * Note: Airtable SDK handles rate limiting automatically
   */
  async getTableMetadata(baseId: string, tableId: string): Promise<AirtableTableMetadata> {
    try {
      const response = await fetch(`https://api.airtable.com/v0/meta/bases/${baseId}/tables`, {
        headers: {
          Authorization: `Bearer ${this.apiToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch table metadata: ${response.statusText}`);
      }

      const data = await response.json();
      const table = data.tables.find((t: { id: string }) => t.id === tableId);

      if (!table) {
        throw new Error(`Table ${tableId} not found in base ${baseId}`);
      }

      return {
        id: table.id,
        name: table.name,
        description: table.description,
        fields: table.fields.map(
          (field: { id: string; name: string; type: string; options?: Record<string, unknown> }) => ({
            id: field.id,
            name: field.name,
            type: field.type,
            options: field.options,
          })
        ),
      };
    } catch (error) {
      console.error(`Error fetching metadata for table ${tableId}:`, error);
      throw error;
    }
  }

  /**
   * Fetch records from a table with support for incremental sync
   * Note: Airtable SDK handles rate limiting automatically
   */
  async getRecords(
    baseId: string,
    tableId: string,
    options: {
      modifiedSince?: string;
      maxRecords?: number;
      pageSize?: number;
      fields?: string[];
    } = {}
  ): Promise<AirtableRecord[]> {
    try {
      const base = this.airtable.base(baseId);
      const table = base(tableId);

      const selectOptions: Record<string, unknown> = {
        pageSize: options.pageSize || 100,
      };

      if (options.maxRecords) {
        selectOptions.maxRecords = options.maxRecords;
      }

      if (options.fields) {
        selectOptions.fields = options.fields;
      }

      // Add formula filter for incremental sync
      if (options.modifiedSince) {
        selectOptions.filterByFormula = `IS_AFTER({Last Modified}, '${options.modifiedSince}')`;
      }

      const records: AirtableRecord[] = [];

      await table.select(selectOptions).eachPage((pageRecords, fetchNextPage) => {
        pageRecords.forEach((record) => {
          records.push({
            id: record.id,
            createdTime: (record.get('Created Time') as string) || record._rawJson.createdTime,
            fields: record.fields,
          });
        });
        fetchNextPage();
      });

      return records;
    } catch (error) {
      console.error(`Error fetching records from table ${tableId}:`, error);
      throw error;
    }
  }

  /**
   * Test the connection by fetching bases
   */
  async testConnection(): Promise<boolean> {
    try {
      const bases = await this.getBases();
      return bases.length >= 0; // Even 0 bases is a valid response
    } catch (error) {
      console.error('Connection test failed:', error);
      return false;
    }
  }
}
