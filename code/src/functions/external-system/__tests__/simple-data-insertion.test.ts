import { DevRevCustomObjectService } from '../devrev-custom-object-service';
import { FieldMapper, DevRevFieldDefinition } from '../../extraction/airtable-extractor/field-mapping';

// Helper function to conditionally run tests
const describeIf = (condition: boolean, ...args: Parameters<typeof describe>) =>
  condition ? describe(...args) : describe.skip(...args);

describe('Simple Data Insertion Test', () => {
  const DEVREV_PAT = process.env.DEVREV_PAT;
  const DEVREV_ENDPOINT = process.env.DEVREV_ENDPOINT || 'https://app.devrev.ai/api/gateway';

  // Helper to generate random test names (letters only)
  const generateRandomTestName = (prefix: string): string => {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const randomSuffix = Array.from({ length: 6 }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
    return `${prefix}${randomSuffix}`;
  };

  describeIf(!!DEVREV_PAT, 'Complete Data Insertion Flow', () => {
    let devrevService: DevRevCustomObjectService;
    let testObjectName: string;

    beforeEach(() => {
      devrevService = new DevRevCustomObjectService(DEVREV_ENDPOINT, DEVREV_PAT || '');
      testObjectName = generateRandomTestName('AT_Data');
    });

    it('should create object schema and successfully insert data records', async () => {
      console.log(`\n🧪 Testing complete data insertion flow: ${testObjectName}`);

      try {
        // Step 1: Create comprehensive field definitions
        console.log('📝 Step 1: Setting up schema...');

        const allFields: DevRevFieldDefinition[] = [
          // External reference fields - essential for Airtable sync
          ...FieldMapper.createExternalReferenceFields(),

          // Business fields - simulating real Airtable data
          {
            name: 'customer_name',
            field_type: 'text',
            is_filterable: true,
            ui: {
              create_view: { is_hidden: false },
              detail_view: { is_hidden: false },
              display_name: 'Customer Name',
              is_active_in_detail_view: true,
              is_hidden_during_create: false,
            },
          },
          {
            name: 'priority_score',
            field_type: 'double',
            is_filterable: true,
            ui: {
              create_view: { is_hidden: false },
              detail_view: { is_hidden: false },
              display_name: 'Priority Score',
              is_active_in_detail_view: true,
              is_hidden_during_create: false,
            },
          },
          {
            name: 'is_active',
            field_type: 'bool',
            is_filterable: true,
            ui: {
              create_view: { is_hidden: false },
              detail_view: { is_hidden: false },
              display_name: 'Is Active',
              is_active_in_detail_view: true,
              is_hidden_during_create: false,
            },
          },
          {
            name: 'created_date',
            field_type: 'date',
            is_filterable: true,
            ui: {
              create_view: { is_hidden: false },
              detail_view: { is_hidden: false },
              display_name: 'Created Date',
              is_active_in_detail_view: true,
              is_hidden_during_create: false,
            },
          },
        ];

        // Step 2: Create complete object with all fields in one operation
        console.log('🏗️ Step 2: Creating custom object with all fields...');

        const setupResult = await devrevService.setupCustomObject(
          testObjectName,
          'Complete test object for data insertion validation',
          allFields
        );

        expect(setupResult.success).toBe(true);
        if (!setupResult.success) {
          throw new Error(`Setup failed: ${setupResult.error}`);
        }

        console.log(`✅ Successfully created custom object: ${testObjectName}`);
        if (setupResult.roleId) {
          console.log(`🔑 Role verified and ready: ${setupResult.roleId}`);
        }

        // Step 3: Create test data records (no manual wait needed - role verification handles timing)
        console.log('📊 Step 3: Creating test data records...');

        const testRecords = [
          {
            // External reference fields (simulating Airtable record)
            external_id: 'airtable_rec_001',
            external_url: 'https://airtable.com/appXXX/tblYYY/airtable_rec_001',
            external_system_type: 'airtable',
            last_synced_at: new Date().toISOString(),
            airtable_base_id: 'appTestBase123',
            airtable_table_id: 'tblTestTable456',

            // Business fields
            customer_name: 'Acme Corporation',
            priority_score: 9.5,
            is_active: true,
            created_date: '2024-01-15',
          },
          {
            // External reference fields (different record)
            external_id: 'airtable_rec_002',
            external_url: 'https://airtable.com/appXXX/tblYYY/airtable_rec_002',
            external_system_type: 'airtable',
            last_synced_at: new Date().toISOString(),
            airtable_base_id: 'appTestBase123',
            airtable_table_id: 'tblTestTable456',

            // Business fields
            customer_name: 'TechStart Inc',
            priority_score: 7.2,
            is_active: false,
            created_date: '2024-01-16',
          },
        ];

        const createdRecords: string[] = [];

        for (let i = 0; i < testRecords.length; i++) {
          const record = testRecords[i];
          console.log(`📝 Creating record ${i + 1}/${testRecords.length}: ${record.customer_name}`);

          const createResult = await devrevService.createCustomObjectRecord(testObjectName, record);

          expect(createResult.success).toBe(true);
          if (!createResult.success) {
            console.error(`Failed to create record ${i + 1}:`, createResult.error);
            throw new Error(`Failed to create record ${i + 1}: ${createResult.error}`);
          }

          expect(createResult.recordId).toBeDefined();
          if (createResult.recordId) {
            createdRecords.push(createResult.recordId);
          }

          console.log(`✅ Created record ${i + 1}: ${createResult.recordId}`);
        }

        console.log(`✅ Successfully created ${createdRecords.length} records`);

        // Step 5: Test record lookup functionality
        console.log('🔍 Step 5: Testing record lookup...');

        const findResult = await devrevService.findRecordByExternalId(testObjectName, testRecords[0].external_id);

        expect(findResult.exists).toBe(true);
        expect(findResult.recordId).toBe(createdRecords[0]);

        console.log(`✅ Successfully found record by external_id: ${findResult.recordId}`);

        // Step 6: Test upsert functionality
        console.log('🔄 Step 6: Testing upsert functionality...');

        const updatedRecord = {
          ...testRecords[0],
          customer_name: 'Acme Corporation (Updated)',
          priority_score: 8.8,
          last_synced_at: new Date().toISOString(),
        };

        const upsertResult = await devrevService.upsertCustomObjectRecord(testObjectName, updatedRecord);

        expect(upsertResult.success).toBe(true);
        expect(upsertResult.created).toBe(false); // Should be update
        expect(upsertResult.recordId).toBe(createdRecords[0]);

        console.log(`✅ Successfully updated record via upsert: ${upsertResult.recordId}`);

        // Summary
        console.log('\n🎉 Data Insertion Test Summary:');
        console.log(`  ✅ Object created: ${testObjectName}`);
        console.log(`  ✅ Fields: ${allFields.length} fields`);
        console.log(`  ✅ Records created: ${createdRecords.length}`);
        console.log(`  ✅ Record lookup: Working`);
        console.log(`  ✅ Upsert functionality: Working`);
        console.log('\n🚀 Complete Airtable → DevRev data sync flow is functional!\n');
      } catch (error) {
        console.error('\n❌ Data Insertion Test Failed:', error);
        throw error;
      }
    }, 90000); // 90 second timeout to account for role verification

    it('should handle field type validation correctly', async () => {
      console.log(`\n🧪 Field Type Validation: ${testObjectName}`);

      try {
        // Test with different DevRev field types
        const fieldTypeTests: DevRevFieldDefinition[] = [
          {
            name: 'external_id',
            field_type: 'text',
            is_filterable: true,
            ui: {
              create_view: { is_hidden: true },
              detail_view: { is_hidden: false },
              display_name: 'External ID',
              is_active_in_detail_view: true,
              is_hidden_during_create: true,
            },
          },
          {
            name: 'sample_text',
            field_type: 'text',
            is_filterable: true,
            ui: {
              create_view: { is_hidden: false },
              detail_view: { is_hidden: false },
              display_name: 'Sample Text',
              is_active_in_detail_view: true,
              is_hidden_during_create: false,
            },
          },
          {
            name: 'sample_number',
            field_type: 'double',
            is_filterable: true,
            ui: {
              create_view: { is_hidden: false },
              detail_view: { is_hidden: false },
              display_name: 'Sample Number',
              is_active_in_detail_view: true,
              is_hidden_during_create: false,
            },
          },
          {
            name: 'sample_bool',
            field_type: 'bool',
            is_filterable: true,
            ui: {
              create_view: { is_hidden: false },
              detail_view: { is_hidden: false },
              display_name: 'Sample Boolean',
              is_active_in_detail_view: true,
              is_hidden_during_create: false,
            },
          },
          {
            name: 'sample_timestamp',
            field_type: 'timestamp',
            is_filterable: true,
            ui: {
              create_view: { is_hidden: false },
              detail_view: { is_hidden: false },
              display_name: 'Sample Timestamp',
              is_active_in_detail_view: true,
              is_hidden_during_create: false,
            },
          },
        ];

        const setupResult = await devrevService.setupCustomObject(
          testObjectName,
          'Field type validation test',
          fieldTypeTests
        );

        expect(setupResult.success).toBe(true);
        if (setupResult.roleId) {
          console.log(`🔑 Role verified and ready: ${setupResult.roleId}`);
        }

        // Test with data matching each field type
        const testRecord = {
          external_id: 'field_type_test_001',
          sample_text: 'Hello World 🌍',
          sample_number: 3.14159,
          sample_bool: true,
          sample_timestamp: new Date().toISOString(),
        };

        const createResult = await devrevService.createCustomObjectRecord(testObjectName, testRecord);

        expect(createResult.success).toBe(true);
        expect(createResult.recordId).toBeDefined();

        console.log(`✅ Successfully created record with all field types: ${createResult.recordId}`);
      } catch (error) {
        console.error('\n❌ Field Type Validation Failed:', error);
        throw error;
      }
    }, 60000); // 60 second timeout to account for role verification
  });

  describeIf(!DEVREV_PAT, 'Skipped Tests', () => {
    it('should skip tests when DEVREV_PAT is not provided', () => {
      console.log('⚠️  Skipping data insertion tests - DEVREV_PAT environment variable not set');
      console.log('   To run these tests:');
      console.log('   1. Set DEVREV_PAT=your_devrev_pat_token');
      console.log('   2. Run: npm test -- --testNamePattern="Simple Data Insertion"');
    });
  });
});
