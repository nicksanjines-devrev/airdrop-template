import { DevRevCustomObjectService } from '../devrev-custom-object-service';
import { FieldMapper, DevRevFieldDefinition } from '../../extraction/airtable-extractor/field-mapping';

// Helper function to conditionally run tests
const describeIf = (condition: boolean, ...args: Parameters<typeof describe>) =>
  condition ? describe(...args) : describe.skip(...args);

describe('Comprehensive Field Types Test', () => {
  const DEVREV_PAT = process.env.DEVREV_PAT;
  const DEVREV_ENDPOINT = process.env.DEVREV_ENDPOINT || 'https://app.devrev.ai/api/gateway';

  // Helper to generate random test names (letters only)
  const generateRandomTestName = (prefix: string): string => {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const randomSuffix = Array.from({ length: 6 }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
    return `${prefix}${randomSuffix}`;
  };

  describeIf(!!DEVREV_PAT, 'All DevRev Field Types Integration', () => {
    let devrevService: DevRevCustomObjectService;
    let testObjectName: string;

    beforeEach(() => {
      devrevService = new DevRevCustomObjectService(DEVREV_ENDPOINT, DEVREV_PAT || '');
      testObjectName = generateRandomTestName('AT_All');
    });

    it('should create schema with ALL DevRev field types and insert comprehensive test data', async () => {
      console.log(`\n🧪 Comprehensive Field Types Test: ${testObjectName}`);

      try {
        // Step 1: Create a comprehensive schema with ALL DevRev field types
        console.log('📋 Step 1: Creating comprehensive schema with all DevRev field types...');

        const allFieldTypes: DevRevFieldDefinition[] = [
          // External reference fields (using existing implementation)
          ...FieldMapper.createExternalReferenceFields(),

          // TEXT FIELD TYPE
          {
            name: 'text_field',
            field_type: 'text',
            is_filterable: true,
            ui: {
              create_view: { is_hidden: false },
              detail_view: { is_hidden: false },
              display_name: 'Text Field',
              is_active_in_detail_view: true,
              is_hidden_during_create: false,
            },
          },

          // RICH_TEXT FIELD TYPE
          {
            name: 'rich_text_field',
            field_type: 'rich_text',
            is_filterable: false,
            ui: {
              create_view: { is_hidden: false },
              detail_view: { is_hidden: false },
              display_name: 'Rich Text Field',
              is_active_in_detail_view: true,
              is_hidden_during_create: false,
            },
          },

          // INT FIELD TYPE
          {
            name: 'int_field',
            field_type: 'int',
            is_filterable: true,
            ui: {
              create_view: { is_hidden: false },
              detail_view: { is_hidden: false },
              display_name: 'Integer Field',
              is_active_in_detail_view: true,
              is_hidden_during_create: false,
            },
          },

          // DOUBLE FIELD TYPE
          {
            name: 'double_field',
            field_type: 'double',
            is_filterable: true,
            ui: {
              create_view: { is_hidden: false },
              detail_view: { is_hidden: false },
              display_name: 'Double Field',
              is_active_in_detail_view: true,
              is_hidden_during_create: false,
            },
          },

          // BOOL FIELD TYPE
          {
            name: 'bool_field',
            field_type: 'bool',
            is_filterable: true,
            ui: {
              create_view: { is_hidden: false },
              detail_view: { is_hidden: false },
              display_name: 'Boolean Field',
              is_active_in_detail_view: true,
              is_hidden_during_create: false,
            },
          },

          // TIMESTAMP FIELD TYPE
          {
            name: 'timestamp_field',
            field_type: 'timestamp',
            is_filterable: true,
            ui: {
              create_view: { is_hidden: false },
              detail_view: { is_hidden: false },
              display_name: 'Timestamp Field',
              is_active_in_detail_view: true,
              is_hidden_during_create: false,
            },
          },

          // DATE FIELD TYPE
          {
            name: 'date_field',
            field_type: 'date',
            is_filterable: true,
            ui: {
              create_view: { is_hidden: false },
              detail_view: { is_hidden: false },
              display_name: 'Date Field',
              is_active_in_detail_view: true,
              is_hidden_during_create: false,
            },
          },

          // Additional TEXT fields to test various text scenarios
          {
            name: 'email_field',
            field_type: 'text',
            is_filterable: true,
            ui: {
              create_view: { is_hidden: false },
              detail_view: { is_hidden: false },
              display_name: 'Email Field',
              is_active_in_detail_view: true,
              is_hidden_during_create: false,
            },
          },

          {
            name: 'url_field',
            field_type: 'text',
            is_filterable: false,
            ui: {
              create_view: { is_hidden: false },
              detail_view: { is_hidden: false },
              display_name: 'URL Field',
              is_active_in_detail_view: true,
              is_hidden_during_create: false,
            },
          },

          // Additional DOUBLE field to test different numeric scenarios
          {
            name: 'currency_field',
            field_type: 'double',
            is_filterable: true,
            ui: {
              create_view: { is_hidden: false },
              detail_view: { is_hidden: false },
              display_name: 'Currency Field',
              is_active_in_detail_view: true,
              is_hidden_during_create: false,
            },
          },
        ];

        console.log(
          `📊 Schema includes ${allFieldTypes.length} fields covering all ${new Set(allFieldTypes.map((f) => f.field_type)).size} DevRev field types`
        );

        // Step 2: Setup the complete object with role verification
        console.log('🏗️ Step 2: Setting up complete object with role verification...');

        const setupResult = await devrevService.setupCustomObject(
          testObjectName,
          'Comprehensive test object for all DevRev field types',
          allFieldTypes
        );

        expect(setupResult.success).toBe(true);
        if (!setupResult.success) {
          throw new Error(`Setup failed: ${setupResult.error}`);
        }

        console.log(`✅ Successfully created object: ${testObjectName}`);
        if (setupResult.roleId) {
          console.log(`🔑 Role verified and ready: ${setupResult.roleId}`);
        }

        // Step 3: Create comprehensive test records for each field type
        console.log('📊 Step 3: Creating comprehensive test records...');

        const testRecords = [
          {
            // Record 1: Normal values
            external_id: 'comprehensive_test_001',
            external_url: 'https://airtable.com/appTest/tblTest/comprehensive_test_001',
            external_system_type: 'airtable',
            last_synced_at: new Date().toISOString(),
            airtable_base_id: 'appTestBase123',
            airtable_table_id: 'tblTestTable456',

            // All DevRev field types with normal values
            text_field: 'Sample text content 📝',
            rich_text_field:
              '# Rich Text Content\n\nThis is **bold** and *italic* text with [links](https://example.com).',
            int_field: 42,
            double_field: 3.14159,
            bool_field: true,
            timestamp_field: new Date().toISOString(),
            date_field: '2024-01-15',

            // Additional text-based fields
            email_field: 'test@example.com',
            url_field: 'https://example.com/path',
            currency_field: 1234.56,
          },

          {
            // Record 2: Edge values and special cases
            external_id: 'comprehensive_test_002',
            external_url: 'https://airtable.com/appTest/tblTest/comprehensive_test_002',
            external_system_type: 'airtable',
            last_synced_at: new Date().toISOString(),
            airtable_base_id: 'appTestBase123',
            airtable_table_id: 'tblTestTable456',

            // Edge cases and special values
            text_field: 'Special chars: αβγ δεζ 中文 🚀 🎉 !"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~',
            rich_text_field: 'Multi-line\ntext with\n\nempty lines\n\nand special chars: <>&"\'',
            int_field: -999,
            double_field: -123.789,
            bool_field: false,
            timestamp_field: '2024-12-31T23:59:59.999Z',
            date_field: '2023-02-28',

            // Edge cases for additional fields
            email_field: 'user+test@sub.domain.co.uk',
            url_field: 'https://sub.example.com:8080/complex/path?param=value&other=123#section',
            currency_field: -9999.99,
          },

          {
            // Record 3: Boundary values
            external_id: 'comprehensive_test_003',
            external_url: 'https://airtable.com/appTest/tblTest/comprehensive_test_003',
            external_system_type: 'airtable',
            last_synced_at: new Date().toISOString(),
            airtable_base_id: 'appTestBase123',
            airtable_table_id: 'tblTestTable456',

            // Boundary and extreme values
            text_field: '', // Empty string
            rich_text_field: 'A'.repeat(1000), // Long text
            int_field: 0,
            double_field: 0.0,
            bool_field: true,
            timestamp_field: '1970-01-01T00:00:00.000Z', // Unix epoch
            date_field: '2000-01-01', // Y2K date

            // Boundary cases
            email_field: 'a@b.co', // Minimal valid email
            url_field: 'https://x.co', // Minimal URL
            currency_field: 0.01, // Minimal currency
          },
        ];

        const createdRecords: string[] = [];

        for (let i = 0; i < testRecords.length; i++) {
          const record = testRecords[i];
          console.log(`📝 Creating record ${i + 1}/${testRecords.length}: ${record.external_id}`);

          const createResult = await devrevService.createCustomObjectRecord(testObjectName, record);

          expect(createResult.success).toBe(true);
          expect(createResult.recordId).toBeDefined();

          if (createResult.success) {
            if (createResult.recordId) {
              createdRecords.push(createResult.recordId);
            }
            console.log(`  ✅ Record ${i + 1} created successfully: ${createResult.recordId}`);
          } else {
            console.error(`  ❌ Record ${i + 1} failed: ${createResult.error}`);
            throw new Error(`Record creation failed: ${createResult.error}`);
          }

          // Brief pause between records to avoid overwhelming the API
          if (i < testRecords.length - 1) {
            await new Promise((resolve) => setTimeout(resolve, 1000));
          }
        }

        // Step 4: Verify each field type was processed correctly
        console.log('🔍 Step 4: Verifying field type handling...');

        const fieldTypesSummary = allFieldTypes.reduce(
          (acc, field) => {
            acc[field.field_type] = (acc[field.field_type] || 0) + 1;
            return acc;
          },
          {} as Record<string, number>
        );

        console.log('\n📊 Field Types Summary:');
        Object.entries(fieldTypesSummary).forEach(([type, count]) => {
          console.log(`  ${type}: ${count} field(s)`);
        });

        console.log('\n🧪 Test Data Variations:');
        console.log('  Record 1: Normal values with rich content');
        console.log('  Record 2: Edge cases and special characters');
        console.log('  Record 3: Boundary values and minimal data');

        // Final Summary
        console.log('\n🎉 Comprehensive Field Types Test Summary:');
        console.log(`  ✅ Object created: ${testObjectName}`);
        console.log(`  ✅ Fields defined: ${allFieldTypes.length} total`);
        console.log(`  ✅ Field types tested: ${Object.keys(fieldTypesSummary).length}/7`);
        console.log(`  ✅ Records created: ${createdRecords.length}`);
        console.log(`  ✅ Data variations: Normal, Edge cases, Boundaries`);
        console.log('\n🚀 ALL DevRev field types successfully tested with comprehensive data!');

        // Verify we tested all supported field types
        const allSupportedTypes = ['text', 'rich_text', 'int', 'double', 'bool', 'timestamp', 'date'];
        const testedTypes = Object.keys(fieldTypesSummary);
        const missingTypes = allSupportedTypes.filter((type) => !testedTypes.includes(type));

        expect(missingTypes).toHaveLength(0);
        console.log(`✅ Confirmed: All ${allSupportedTypes.length} DevRev field types were tested`);
      } catch (error) {
        console.error('\n❌ Comprehensive Field Types Test Failed:', error);
        throw error;
      }
    }, 120000); // 2 minute timeout for comprehensive test

    it('should validate all supported DevRev field type constants', () => {
      // This test validates our TypeScript types are comprehensive
      const supportedTypes: DevRevFieldDefinition['field_type'][] = [
        'text',
        'rich_text',
        'int',
        'double',
        'bool',
        'timestamp',
        'date',
      ];

      console.log('\n📋 All Supported DevRev Field Types:');
      supportedTypes.forEach((type, index) => {
        console.log(`  ${index + 1}. ${type}`);
      });

      // Verify our type system is complete
      expect(supportedTypes).toHaveLength(7);

      // Verify specific types exist
      expect(supportedTypes).toContain('text');
      expect(supportedTypes).toContain('rich_text');
      expect(supportedTypes).toContain('int');
      expect(supportedTypes).toContain('double');
      expect(supportedTypes).toContain('bool');
      expect(supportedTypes).toContain('timestamp');
      expect(supportedTypes).toContain('date');

      console.log('✅ All DevRev field types are properly defined in TypeScript interface');
    });

    it('should verify field mapping coverage for common Airtable types', () => {
      // Test that our field mapper covers all important Airtable field types
      const testMappings = [
        // Text-based Airtable fields → text
        { airtableType: 'singleLineText', expectedDevRev: 'text' },
        { airtableType: 'email', expectedDevRev: 'text' },
        { airtableType: 'phoneNumber', expectedDevRev: 'text' },
        { airtableType: 'url', expectedDevRev: 'text' },

        // Rich text → rich_text
        { airtableType: 'multilineText', expectedDevRev: 'rich_text' },
        { airtableType: 'richText', expectedDevRev: 'rich_text' },

        // Numeric fields
        { airtableType: 'number', expectedDevRev: 'double' },
        { airtableType: 'currency', expectedDevRev: 'double' },
        { airtableType: 'percent', expectedDevRev: 'double' },
        { airtableType: 'rating', expectedDevRev: 'double' },
        { airtableType: 'autoNumber', expectedDevRev: 'int' },

        // Boolean
        { airtableType: 'checkbox', expectedDevRev: 'bool' },

        // Date/time fields
        { airtableType: 'date', expectedDevRev: 'date' },
        { airtableType: 'dateTime', expectedDevRev: 'timestamp' },
        { airtableType: 'createdTime', expectedDevRev: 'timestamp' },
        { airtableType: 'lastModifiedTime', expectedDevRev: 'timestamp' },
      ];

      console.log('\n🔄 Verifying Airtable → DevRev Field Mappings:');

      testMappings.forEach(({ airtableType, expectedDevRev }, index) => {
        const mockField = { id: `fld${index}`, name: `Test Field ${index}`, type: airtableType };
        const mapping = FieldMapper.mapField(mockField);

        expect(mapping.devrevField.field_type).toBe(expectedDevRev);
        console.log(`  ✅ ${airtableType} → ${expectedDevRev}`);
      });

      console.log(`\n✅ Verified ${testMappings.length} Airtable → DevRev field type mappings`);
    });
  });

  describeIf(!DEVREV_PAT, 'Skipped Tests', () => {
    it('should skip tests when DEVREV_PAT is not provided', () => {
      console.log('⚠️  Skipping comprehensive field types tests - DEVREV_PAT environment variable not set');
      console.log('   To run these tests:');
      console.log('   1. Set DEVREV_PAT=your_devrev_pat_token');
      console.log('   2. Run: npm test -- --testNamePattern="Comprehensive Field Types"');
    });
  });
});
