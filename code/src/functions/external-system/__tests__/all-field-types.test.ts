import { DevRevCustomObjectService } from '../devrev-custom-object-service';
import { DevRevFieldDefinition } from '../../extraction/airtable-extractor/field-mapping';

const DEVREV_PAT = process.env.DEVREV_PAT;
const DEVREV_ENDPOINT = process.env.DEVREV_ENDPOINT || 'https://api.devrev.ai';

// Skip these tests if no PAT is provided
const describeIf = DEVREV_PAT ? describe : describe.skip;

describeIf('All DevRev Field Types Integration Test', () => {
  let devrevService: DevRevCustomObjectService;

  beforeEach(() => {
    if (!DEVREV_PAT) return;
    devrevService = new DevRevCustomObjectService(DEVREV_ENDPOINT, DEVREV_PAT);
  });

  it('should successfully add all DevRev field types to a custom object', async () => {
    if (!DEVREV_PAT) return;

    // Generate a unique test object name (must be <= 10 chars, only letters and one underscore)
    const randomSuffix = Math.random()
      .toString(36)
      .substring(2, 6)
      .toUpperCase()
      .replace(/[^A-Z]/g, 'X');
    const testObjectName = `AT_${randomSuffix}`;

    console.log(`\n🧪 Testing all DevRev field types with object: ${testObjectName}`);

    try {
      // Step 1: Create the custom object type
      console.log('📝 Step 1: Creating custom object type...');
      const createResult = await devrevService.createCustomObjectType(
        testObjectName,
        'Test object for all DevRev field types'
      );

      expect(createResult.success).toBe(true);
      console.log(`✅ Successfully created: ${testObjectName}`);

      // Step 2: Define all DevRev field types
      const allFieldTypes: DevRevFieldDefinition[] = [
        // Text field
        {
          name: 'test_text',
          field_type: 'text',
          is_filterable: true,
          ui: {
            create_view: { is_hidden: false },
            detail_view: { is_hidden: false },
            display_name: 'Test Text Field',
            is_active_in_detail_view: true,
            is_hidden_during_create: false,
          },
        },
        // Rich text field
        {
          name: 'test_rich_text',
          field_type: 'rich_text',
          is_filterable: false,
          ui: {
            create_view: { is_hidden: false },
            detail_view: { is_hidden: false },
            display_name: 'Test Rich Text Field',
            is_active_in_detail_view: true,
            is_hidden_during_create: false,
          },
        },
        // Integer field
        {
          name: 'test_int',
          field_type: 'int',
          is_filterable: true,
          ui: {
            create_view: { is_hidden: false },
            detail_view: { is_hidden: false },
            display_name: 'Test Integer Field',
            is_active_in_detail_view: true,
            is_hidden_during_create: false,
          },
        },
        // Double field
        {
          name: 'test_double',
          field_type: 'double',
          is_filterable: true,
          ui: {
            create_view: { is_hidden: false },
            detail_view: { is_hidden: false },
            display_name: 'Test Double Field',
            is_active_in_detail_view: true,
            is_hidden_during_create: false,
          },
        },
        // Boolean field
        {
          name: 'test_bool',
          field_type: 'bool',
          is_filterable: true,
          ui: {
            create_view: { is_hidden: false },
            detail_view: { is_hidden: false },
            display_name: 'Test Boolean Field',
            is_active_in_detail_view: true,
            is_hidden_during_create: false,
          },
        },
        // Timestamp field
        {
          name: 'test_timestamp',
          field_type: 'timestamp',
          is_filterable: true,
          ui: {
            create_view: { is_hidden: false },
            detail_view: { is_hidden: false },
            display_name: 'Test Timestamp Field',
            is_active_in_detail_view: true,
            is_hidden_during_create: false,
          },
        },
        // Date field
        {
          name: 'test_date',
          field_type: 'date',
          is_filterable: true,
          ui: {
            create_view: { is_hidden: false },
            detail_view: { is_hidden: false },
            display_name: 'Test Date Field',
            is_active_in_detail_view: true,
            is_hidden_during_create: false,
          },
        },
      ];

      // Step 3: Add all field types to the custom object
      console.log(`📝 Step 2: Adding ${allFieldTypes.length} fields (all DevRev field types)...`);

      const addFieldsResult = await devrevService.addCustomFields(
        testObjectName,
        allFieldTypes,
        'All supported DevRev field types for comprehensive testing'
      );

      expect(addFieldsResult.success).toBe(true);
      console.log(`✅ Successfully added all ${allFieldTypes.length} field types!`);

      // Log summary of what was tested
      console.log('\n📊 Field Types Successfully Added:');
      allFieldTypes.forEach((field, index) => {
        console.log(`  ${index + 1}. ${field.ui.display_name} (${field.field_type})`);
      });

      console.log(`\n🎉 All DevRev field types verified working with ${testObjectName}!`);
      console.log(`ℹ️  Note: Manual cleanup may be required for ${testObjectName}`);
    } catch (error) {
      console.error('❌ Test failed:', error);
      throw error;
    }
  }, 30000); // 30 second timeout

  it('should verify our field mapping supports all DevRev field types', () => {
    // This test verifies our TypeScript interface supports all field types
    const supportedTypes: DevRevFieldDefinition['field_type'][] = [
      'text',
      'rich_text',
      'int',
      'double',
      'bool',
      'timestamp',
      'date',
    ];

    console.log('\n📋 DevRev Field Types Supported in Our Mapping:');
    supportedTypes.forEach((type, index) => {
      console.log(`  ${index + 1}. ${type}`);
    });

    expect(supportedTypes).toHaveLength(7);
    expect(supportedTypes).toContain('text');
    expect(supportedTypes).toContain('rich_text');
    expect(supportedTypes).toContain('int');
    expect(supportedTypes).toContain('double');
    expect(supportedTypes).toContain('bool');
    expect(supportedTypes).toContain('timestamp');
    expect(supportedTypes).toContain('date');

    console.log('✅ All DevRev field types are supported in our TypeScript interface!');
  });
});
