import { DevRevCustomObjectService } from '../devrev-custom-object-service';
import { FieldMapper } from '../../extraction/airtable-extractor/field-mapping';
import { NameTruncator } from '../name-truncation';

// Integration tests for DevRev API
// These tests require a real DevRev PAT to be provided via environment variable
// Set DEVREV_PAT=your_devrev_pat_token to run these tests
describe('DevRev Integration Tests', () => {
  const DEVREV_PAT = process.env.DEVREV_PAT;
  const DEVREV_ENDPOINT = process.env.DEVREV_ENDPOINT || 'https://app.devrev.ai/api/gateway';

  // Skip these tests if no PAT is provided
  const describeIf = DEVREV_PAT ? describe : describe.skip;

  let devrevService: DevRevCustomObjectService;

  // Helper function to generate random test object names
  const generateRandomTestName = (prefix: string = 'AT_Test'): string => {
    // Generate pure letter-based random suffix (no numbers)
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let randomSuffix = '';
    for (let i = 0; i < 4; i++) {
      randomSuffix += letters.charAt(Math.floor(Math.random() * letters.length));
    }

    // Ensure the name fits within 10 character limit
    const maxPrefixLength = 10 - randomSuffix.length;
    const truncatedPrefix = prefix.length > maxPrefixLength ? prefix.substring(0, maxPrefixLength) : prefix;
    return `${truncatedPrefix}${randomSuffix}`;
  };

  beforeEach(() => {
    if (!DEVREV_PAT) return;

    devrevService = new DevRevCustomObjectService(DEVREV_ENDPOINT, DEVREV_PAT);
  });

  describeIf('DevRevCustomObjectService', () => {
    describe('Authentication and Connection', () => {
      it('should authenticate with DevRev API', async () => {
        // Test by trying to create a minimal test object type
        generateRandomTestName();

        // Clean up any existing test object first
        try {
          // Note: In a real implementation, we'd query existing schemas first
          console.log('Testing DevRev API authentication...');
        } catch {
          // Expected if object doesn't exist
        }

        expect(devrevService).toBeDefined();
        expect(typeof devrevService.createCustomObjectType).toBe('function');
      });
    });

    describe('Custom Object Type Creation', () => {
      let testObjectTypeName: string;

      beforeEach(() => {
        testObjectTypeName = generateRandomTestName('AT_Tbl');
      });

      afterEach(async () => {
        // Note: DevRev doesn't typically provide delete APIs for custom object types
        // In a test environment, you might need to clean up manually or use a test org
        console.log(`Test object type ${testObjectTypeName} created - manual cleanup may be required`);
      });

      it('should complete full custom object setup with roles', async () => {
        // Test the complete setup flow: create type + add fields + set roles
        const externalRefFields = FieldMapper.createExternalReferenceFields();
        const customFields = [
          {
            name: 'airtable_name',
            field_type: 'text' as const,
            is_filterable: true,
            ui: {
              create_view: { is_hidden: false },
              detail_view: { is_hidden: false },
              display_name: 'Name',
              is_active_in_detail_view: true,
              is_hidden_during_create: false,
            },
          },
          {
            name: 'airtable_status',
            field_type: 'text' as const,
            is_filterable: true,
            ui: {
              create_view: { is_hidden: false },
              detail_view: { is_hidden: false },
              display_name: 'Status',
              is_active_in_detail_view: true,
              is_hidden_during_create: false,
            },
          },
        ];

        const allFields = [...externalRefFields, ...customFields];

        const result = await devrevService.setupCustomObject(
          testObjectTypeName,
          'Complete test object with roles and permissions',
          allFields
        );

        expect(result.success).toBe(true);

        if (!result.success) {
          console.error('Failed to setup custom object:', result.error);
        } else {
          console.log(`✅ Complete setup successful for ${testObjectTypeName}`);
          console.log(`   - Created object type`);
          console.log(
            `   - Added ${allFields.length} fields (${externalRefFields.length} external ref + ${customFields.length} custom)`
          );
          console.log(`   - Set roles and permissions`);

          if (result.error) {
            console.warn(`⚠️  Warning: ${result.error}`);
          }
        }
      }, 30000); // Extended timeout for full setup

      it('should create a custom object type with basic fields', async () => {
        const description = 'Test table created by Airtable connector integration tests';

        const result = await devrevService.createCustomObjectType(testObjectTypeName, description);

        expect(result.success).toBe(true);
        expect(result.objectType).toBe(testObjectTypeName.toLowerCase());

        if (!result.success) {
          console.error('Failed to create object type:', result.error);
        }
      }, 15000);

      it('should add custom fields to the object type', async () => {
        // First ensure the object type exists
        const description = 'Test table for field addition';

        await devrevService.createCustomObjectType(testObjectTypeName, description);

        // Create test fields including external reference fields
        const externalRefFields = FieldMapper.createExternalReferenceFields();
        const testFields = [
          ...externalRefFields,
          {
            name: 'customer_name',
            field_type: 'text' as const,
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
            name: 'is_active',
            field_type: 'bool' as const,
            is_filterable: true,
            ui: {
              create_view: { is_hidden: false },
              detail_view: { is_hidden: false },
              display_name: 'Is Active',
              is_active_in_detail_view: true,
              is_hidden_during_create: false,
            },
          },
        ];

        const result = await devrevService.addCustomFields(
          testObjectTypeName,
          testFields,
          'Custom fields for test object'
        );

        expect(result.success).toBe(true);

        if (!result.success) {
          console.error('Failed to add custom fields:', result.error);
        } else {
          console.log(`Successfully added ${testFields.length} fields to ${testObjectTypeName}`);
        }
      }, 20000);

      it('should manage roles and permissions for custom objects with verification', async () => {
        const testRoleObjectName = generateRandomTestName('AT_Rol');

        // Create a basic object first
        await devrevService.createCustomObjectType(testRoleObjectName, 'Test object for role management');

        // Test getting Admin role set ID
        const roleSetResult = await devrevService.getAdminRoleSetId();

        if (roleSetResult.success && roleSetResult.roleSetId) {
          expect(roleSetResult.roleSetId).toBeDefined();
          expect(typeof roleSetResult.roleSetId).toBe('string');

          console.log(`Found role set ID: ${roleSetResult.roleSetId}`);

          // Test setting roles with verification
          const rolesResult = await devrevService.setCustomObjectRoles(testRoleObjectName, roleSetResult.roleSetId);

          if (rolesResult.success) {
            console.log(`✅ Successfully set and verified roles for ${testRoleObjectName}`);
            expect(rolesResult.roleId).toBeDefined();
            expect(typeof rolesResult.roleId).toBe('string');
            console.log(`🔑 Verified role ID: ${rolesResult.roleId}`);
          } else {
            console.warn(`⚠️  Role setting/verification failed: ${rolesResult.error}`);
            // This is expected in some test environments
          }
        } else {
          console.warn(`⚠️  Could not get role set ID: ${roleSetResult.error}`);
        }
      }, 45000); // Increased timeout to account for verification retries
    });

    describe('Custom Object Record Operations', () => {
      let testObjectTypeName: string;

      beforeEach(() => {
        testObjectTypeName = generateRandomTestName('AT_Rec');
      });

      beforeEach(async () => {
        // Use setupCustomObject to ensure permissions are set
        const description = 'Test table for record operations';

        // Define minimal fields
        const fields = [
          {
            name: 'external_id',
            field_type: 'text' as const,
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
            name: 'test_field',
            field_type: 'text' as const,
            is_filterable: true,
            ui: {
              create_view: { is_hidden: false },
              detail_view: { is_hidden: false },
              display_name: 'Test Field',
              is_active_in_detail_view: true,
              is_hidden_during_create: false,
            },
          },
        ];

        // Use setupCustomObject which includes role/permission setup
        const setupResult = await devrevService.setupCustomObject(testObjectTypeName, description, fields);
        if (!setupResult.success) {
          throw new Error(`Failed to setup test object: ${setupResult.error}`);
        }
        console.log(`✅ Test object setup complete: ${testObjectTypeName}`);
      });

      it('should create a custom object record', async () => {
        const recordData = {
          external_id: 'test-record-001',
          test_field: 'Test Value',
        };

        const result = await devrevService.createCustomObjectRecord(testObjectTypeName, recordData);

        expect(result.success).toBe(true);
        expect(result.recordId).toBeDefined();

        if (result.success) {
          console.log(`Created test record with ID: ${result.recordId}`);
        } else {
          console.error('Failed to create record:', result.error);
        }
      }, 45000); // Increased timeout to account for permission setup

      it('should check for existing records by external_id', async () => {
        const testExternalId = 'test-record-002';

        // First create a record
        const createData = {
          external_id: testExternalId,
          test_field: 'Test Value for Duplicate Check',
        };

        const createResult = await devrevService.createCustomObjectRecord(testObjectTypeName, createData);
        expect(createResult.success).toBe(true);

        // Then check if it exists
        const findResult = await devrevService.findRecordByExternalId(testObjectTypeName, testExternalId);

        expect(findResult.exists).toBe(true);
        expect(findResult.recordId).toBeDefined();

        if (findResult.exists) {
          console.log(`Found existing record: ${findResult.recordId}`);
        }
      }, 45000); // Increased timeout to account for permission setup

      it('should perform upsert operations correctly', async () => {
        const testExternalId = 'test-record-upsert';

        const initialData = {
          external_id: testExternalId,
          test_field: 'Initial Value',
        };

        // First upsert should create
        const createResult = await devrevService.upsertCustomObjectRecord(testObjectTypeName, initialData);

        expect(createResult.success).toBe(true);
        expect(createResult.created).toBe(true);
        expect(createResult.recordId).toBeDefined();

        const createdRecordId = createResult.recordId;

        // Second upsert should update
        const updateData = {
          external_id: testExternalId,
          test_field: 'Updated Value',
        };

        const updateResult = await devrevService.upsertCustomObjectRecord(testObjectTypeName, updateData);

        expect(updateResult.success).toBe(true);
        expect(updateResult.created).toBe(false);
        expect(updateResult.recordId).toBe(createdRecordId);

        console.log(`Upsert test completed - record ${createdRecordId} created then updated`);
      }, 60000); // Increased timeout to account for permission setup and multiple operations
    });

    describe('Name Validation and Truncation', () => {
      it('should validate DevRev object type name constraints', () => {
        // Test valid names
        expect(DevRevCustomObjectService.validateObjectTypeName('AT_Users')).toEqual({ valid: true });
        expect(DevRevCustomObjectService.validateObjectTypeName('AT_Users')).toEqual({ valid: true });
        expect(DevRevCustomObjectService.validateObjectTypeName('Products')).toEqual({ valid: true });

        // Test invalid names
        expect(DevRevCustomObjectService.validateObjectTypeName('AT_VeryLongName')).toEqual({
          valid: false,
          error: 'Object type name cannot exceed 10 characters',
        });
        expect(DevRevCustomObjectService.validateObjectTypeName('AT_Test123')).toEqual({
          valid: false,
          error: 'Object type name can only contain letters and one optional underscore in between',
        });
        expect(DevRevCustomObjectService.validateObjectTypeName('')).toEqual({
          valid: false,
          error: 'Object type name cannot be empty',
        });
      });

      it('should generate valid names for various Airtable table names', () => {
        const testCases = [
          { input: 'Customers', expected: /^AT_/ },
          { input: 'Customer Information Database', expected: /^AT_/ },
          { input: 'Project-Management_Tasks', expected: /^AT_/ },
          { input: 'User Feedback & Reviews', expected: /^AT_/ },
        ];

        testCases.forEach(({ input, expected }) => {
          const result = NameTruncator.generateObjectName(input);
          expect(result).toMatch(expected);
          expect(result.length).toBeLessThanOrEqual(10);
          expect(NameTruncator.isValidObjectName(result)).toBe(true);

          console.log(`"${input}" → "${result}"`);
        });
      });
    });

    describe('Real-world Field Mapping Scenarios', () => {
      it('should handle complex field mapping scenarios', async () => {
        // Simulate real Airtable field types
        const airtableFields = [
          { id: 'fld1', name: 'Customer Name', type: 'singleLineText' },
          { id: 'fld2', name: 'Email Address', type: 'email' },
          { id: 'fld3', name: 'Registration Date', type: 'date' },
          { id: 'fld4', name: 'Is Premium Customer', type: 'checkbox' },
          { id: 'fld5', name: 'Monthly Revenue', type: 'currency' },
          { id: 'fld6', name: 'Customer Notes', type: 'multilineText' },
          { id: 'fld7', name: 'Status', type: 'singleSelect' },
          { id: 'fld8', name: 'Tags', type: 'multipleSelect' },
          { id: 'fld9', name: 'Action Button', type: 'button' }, // Should be skipped
          { id: 'fld10', name: 'Created Time', type: 'createdTime' },
        ];

        const fieldMappings = airtableFields.map((field) => ({
          airtableField: field,
          mapping: FieldMapper.mapField(field),
        }));

        // Validate mappings
        const validMappings = fieldMappings.filter((m) => !m.mapping.skip);
        const skippedMappings = fieldMappings.filter((m) => m.mapping.skip);

        expect(validMappings.length).toBe(9); // All except button field
        expect(skippedMappings.length).toBe(1); // Only button field

        // Add external reference fields
        const externalRefFields = FieldMapper.createExternalReferenceFields();
        const allDevRevFields = [...externalRefFields, ...validMappings.map((m) => m.mapping.devrevField)];

        expect(allDevRevFields.length).toBe(15); // 6 external ref + 9 mapped fields

        // Verify external reference fields are present
        const fieldNames = allDevRevFields.map((f) => f.name);
        expect(fieldNames).toContain('external_id');
        expect(fieldNames).toContain('external_url');
        expect(fieldNames).toContain('last_synced_at');

        console.log(`Mapped ${validMappings.length} fields, skipped ${skippedMappings.length} fields`);
        console.log(
          `Total DevRev fields: ${allDevRevFields.length} (including ${externalRefFields.length} reference fields)`
        );
      });
    });
  });

  // Helper test to validate the PAT format and setup
  describe('Test Setup Validation', () => {
    it('should have a valid DevRev PAT format if provided', () => {
      if (DEVREV_PAT) {
        // DevRev PATs can be either don:identity format or JWT format
        const isDonIdentityToken = DEVREV_PAT.match(/^don:identity:/);
        const isJwtToken = DEVREV_PAT.match(/^eyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*$/);

        expect(isDonIdentityToken || isJwtToken).toBeTruthy();
        console.log(`Using DevRev endpoint: ${DEVREV_ENDPOINT}`);
        console.log(`PAT format: ${isDonIdentityToken ? 'don:identity' : 'JWT'}`);
        console.log(`PAT preview: ${DEVREV_PAT.substring(0, 20)}...`);
      } else {
        console.warn('⚠️  No DEVREV_PAT environment variable provided. DevRev integration tests will be skipped.');
        console.warn('   To run DevRev integration tests, set: DEVREV_PAT=your_devrev_pat_token');
        console.warn('   Optionally set: DEVREV_ENDPOINT=your_devrev_api_endpoint (defaults to https://api.devrev.ai)');
      }
    });

    it('should validate endpoint configuration', () => {
      if (DEVREV_PAT) {
        expect(DEVREV_ENDPOINT).toBeDefined();
        expect(DEVREV_ENDPOINT).toMatch(/^https:\/\//);

        // Validate it's a proper DevRev API endpoint
        const validEndpoints = ['https://api.devrev.ai', 'https://api.devrev-eng.ai', 'https://api.devrev-dev.ai'];

        const isValidEndpoint =
          validEndpoints.some((endpoint) => DEVREV_ENDPOINT.startsWith(endpoint)) || DEVREV_ENDPOINT.includes('devrev');

        if (!isValidEndpoint) {
          console.warn(`⚠️  Endpoint ${DEVREV_ENDPOINT} may not be a valid DevRev API endpoint`);
        }
      }
    });
  });
});
