import { AirdropEvent } from '@devrev/ts-adaas';
import { AirtableClient } from '../../common/airtable_api';

// Integration tests for Airtable API
// These tests require a real Airtable PAT to be provided via environment variable
// Set AIRTABLE_PAT=your_pat_token to run these tests
describe('Airtable Integration Tests', () => {
  const AIRTABLE_PAT = process.env.AIRTABLE_PAT;

  // Skip these tests if no PAT is provided
  const describeIf = AIRTABLE_PAT ? describe : describe.skip;

  let mockEvent: AirdropEvent;
  let airtableClient: AirtableClient;

  beforeEach(() => {
    if (!AIRTABLE_PAT) return;

    // Create a minimal mock that satisfies both AirtableClient and AirtableSyncService
    mockEvent = {
      payload: {
        connection_data: {
          key: AIRTABLE_PAT,
        },
      },
      execution_metadata: {
        devrev_endpoint: 'https://api.devrev.ai',
      },
      context: {
        secrets: {
          service_account_token: 'test-token',
        },
      },
    } as AirdropEvent;

    airtableClient = new AirtableClient(mockEvent);
    // Note: AirtableSyncService requires full DevRev context, skipping for integration tests
    // syncService = new AirtableSyncService(mockEvent);
  });

  describeIf('AirtableClient', () => {
    describe('Connection and Authentication', () => {
      it('should successfully connect to Airtable API', async () => {
        const isConnected = await airtableClient.testConnection();
        expect(isConnected).toBe(true);
      }, 10000); // 10 second timeout for API calls

      it('should fetch accessible bases', async () => {
        const bases = await airtableClient.getBases();
        expect(Array.isArray(bases)).toBe(true);
        expect(bases.length).toBeGreaterThan(0);

        // Validate structure of first base
        if (bases.length > 0) {
          const base = bases[0];
          expect(base).toHaveProperty('id');
          expect(base).toHaveProperty('name');
          expect(base).toHaveProperty('permissionLevel');
          expect(typeof base.id).toBe('string');
          expect(typeof base.name).toBe('string');
          expect(base.id).toMatch(/^app[a-zA-Z0-9]{14}$/); // Airtable base ID format
        }
      }, 15000);
    });

    describe('Base and Table Operations', () => {
      let testBaseId: string;

      beforeEach(async () => {
        // Get the first available base for testing
        const bases = await airtableClient.getBases();
        if (bases.length === 0) {
          throw new Error('No Airtable bases found. Please ensure your PAT has access to at least one base.');
        }
        testBaseId = bases[0].id;
      });

      it('should fetch tables from a base', async () => {
        const tables = await airtableClient.getTables(testBaseId);
        expect(Array.isArray(tables)).toBe(true);

        if (tables.length > 0) {
          const table = tables[0];
          expect(table).toHaveProperty('id');
          expect(table).toHaveProperty('name');
          expect(typeof table.id).toBe('string');
          expect(typeof table.name).toBe('string');
          expect(table.id).toMatch(/^tbl[a-zA-Z0-9]{14}$/); // Airtable table ID format
        }
      }, 15000);

      it('should fetch table metadata including fields', async () => {
        const tables = await airtableClient.getTables(testBaseId);
        if (tables.length === 0) {
          console.warn('No tables found in base, skipping metadata test');
          return;
        }

        const tableId = tables[0].id;
        const metadata = await airtableClient.getTableMetadata(testBaseId, tableId);

        expect(metadata).toHaveProperty('id', tableId);
        expect(metadata).toHaveProperty('name');
        expect(metadata).toHaveProperty('fields');
        expect(Array.isArray(metadata.fields)).toBe(true);

        // Validate field structure
        if (metadata.fields.length > 0) {
          const field = metadata.fields[0];
          expect(field).toHaveProperty('id');
          expect(field).toHaveProperty('name');
          expect(field).toHaveProperty('type');
          expect(typeof field.id).toBe('string');
          expect(typeof field.name).toBe('string');
          expect(typeof field.type).toBe('string');
        }
      }, 15000);

      it('should fetch records from a table', async () => {
        const tables = await airtableClient.getTables(testBaseId);
        if (tables.length === 0) {
          console.warn('No tables found in base, skipping records test');
          return;
        }

        const tableId = tables[0].id;
        const records = await airtableClient.getRecords(testBaseId, tableId, { maxRecords: 5 });

        expect(Array.isArray(records)).toBe(true);

        if (records.length > 0) {
          const record = records[0];
          expect(record).toHaveProperty('id');
          expect(record).toHaveProperty('fields');
          expect(record).toHaveProperty('createdTime');
          expect(typeof record.id).toBe('string');
          expect(typeof record.fields).toBe('object');
          expect(record.id).toMatch(/^rec[a-zA-Z0-9]{14}$/); // Airtable record ID format
        }
      }, 15000);
    });
  });

  describeIf('Field Mapping Logic', () => {
    describe('Data Transformation', () => {
      it('should demonstrate field mapping for common Airtable field types', async () => {
        // This test doesn't require real API calls, but demonstrates the mapping logic
        // that would be used with real data
        const mockFields = [
          { id: 'fld1', name: 'Customer Name', type: 'singleLineText' },
          { id: 'fld2', name: 'Email Address', type: 'email' },
          { id: 'fld3', name: 'Is Premium', type: 'checkbox' },
          { id: 'fld4', name: 'Registration Date', type: 'date' },
          { id: 'fld5', name: 'Score', type: 'number' },
          { id: 'fld6', name: 'Notes', type: 'multilineText' },
        ];

        // Import FieldMapper for testing
        const { FieldMapper } = await import('../../extraction/airtable-extractor/field-mapping');

        const mappings = mockFields.map((field) => ({
          airtableField: field,
          mapping: FieldMapper.mapField(field),
        }));

        // Verify mappings
        expect(mappings[0].mapping.devrevField.field_type).toBe('text'); // singleLineText
        expect(mappings[1].mapping.devrevField.field_type).toBe('text'); // email
        expect(mappings[2].mapping.devrevField.field_type).toBe('bool'); // checkbox
        expect(mappings[3].mapping.devrevField.field_type).toBe('date'); // date
        expect(mappings[4].mapping.devrevField.field_type).toBe('double'); // number
        expect(mappings[5].mapping.devrevField.field_type).toBe('rich_text'); // multilineText

        // Check that no fields are skipped for these common types
        const skippedMappings = mappings.filter((m) => m.mapping.skip);
        expect(skippedMappings).toHaveLength(0);
      });
    });
  });

  // Helper test to validate the PAT format
  describe('Test Setup Validation', () => {
    it('should have a valid Airtable PAT format if provided', () => {
      if (AIRTABLE_PAT) {
        expect(AIRTABLE_PAT).toMatch(/^pat[a-zA-Z0-9.]{10,}$/);
      } else {
        console.warn('⚠️  No AIRTABLE_PAT environment variable provided. Integration tests will be skipped.');
        console.warn('   To run integration tests, set: AIRTABLE_PAT=your_personal_access_token');
      }
    });
  });
});
