import { DevRevRateLimitHandler } from '../common/airtable_api';
import { DevRevFieldDefinition } from '../extraction/airtable-extractor/field-mapping';

export interface CustomObjectSchema {
  description: string;
  is_custom_leaf_type: boolean;
  leaf_type: string;
  type: 'tenant_fragment';
  id_prefix: string;
  stock_field_overrides: Record<string, unknown>[];
  fields?: DevRevFieldDefinition[];
}

export interface CustomObjectCreationResult {
  success: boolean;
  objectType?: string;
  error?: string;
}

/**
 * Service for creating and managing DevRev custom objects
 */
export class DevRevCustomObjectService {
  private baseUrl: string;
  private authToken: string;

  constructor(baseUrl: string, authToken: string) {
    this.baseUrl = baseUrl;
    this.authToken = authToken;
    console.log(`DevRevCustomObjectService initialized with baseUrl: ${baseUrl}`);
    console.log(
      `Auth token format: ${authToken.startsWith('eyJ') ? 'JWT' : authToken.startsWith('don:') ? 'don:identity' : 'unknown'}`
    );
  }

  /**
   * Create a custom object type in DevRev
   */
  async createCustomObjectType(objectType: string, description: string): Promise<CustomObjectCreationResult> {
    return DevRevRateLimitHandler.handleRateLimit(async () => {
      try {
        const payload: CustomObjectSchema = {
          description: description,
          is_custom_leaf_type: true,
          leaf_type: objectType.toLowerCase(),
          type: 'tenant_fragment',
          id_prefix: DevRevCustomObjectService.generateIdPrefix(objectType),
          stock_field_overrides: [],
        };

        const url = `${this.baseUrl}/schemas.custom.set`;
        console.log(`Creating custom object type: ${objectType}`);
        console.log(`API URL: ${url}`);
        console.log(`Request payload:`, JSON.stringify(payload, null, 2));
        console.log(`Request headers:`, {
          Authorization: `Bearer ${this.authToken.substring(0, 20)}...`,
          'Content-Type': 'application/json',
        });

        const response = await fetch(url, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.authToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error(`Failed to create custom object type ${objectType}:`, errorText);
          return {
            success: false,
            error: `HTTP ${response.status}: ${errorText}`,
          };
        }

        await response.json();
        console.log(`Successfully created custom object type: ${objectType}`);

        return {
          success: true,
          objectType: objectType,
        };
      } catch (error) {
        console.error(`Error creating custom object type ${objectType}:`, error);
        return {
          success: false,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    });
  }

  /**
   * Add custom fields to an existing custom object type
   */
  async addCustomFields(
    objectType: string,
    fields: DevRevFieldDefinition[],
    description: string
  ): Promise<CustomObjectCreationResult> {
    return DevRevRateLimitHandler.handleRateLimit(async () => {
      try {
        const payload: CustomObjectSchema = {
          description: description,
          fields: fields,
          is_custom_leaf_type: true,
          leaf_type: objectType.toLowerCase(),
          type: 'tenant_fragment',
          id_prefix: DevRevCustomObjectService.generateIdPrefix(objectType),
          stock_field_overrides: [],
        };

        const url = `${this.baseUrl}/schemas.custom.set`;
        console.log(`Adding ${fields.length} custom fields to object type: ${objectType}`);
        console.log(`API URL: ${url}`);
        console.log(`Request payload:`, JSON.stringify(payload, null, 2));
        console.log(`Request headers:`, {
          Authorization: `Bearer ${this.authToken.substring(0, 20)}...`,
          'Content-Type': 'application/json',
        });

        const response = await fetch(url, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.authToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error(`Failed to add fields to custom object type ${objectType}:`, errorText);
          return {
            success: false,
            error: `HTTP ${response.status}: ${errorText}`,
          };
        }

        await response.json();
        console.log(`Successfully added custom fields to object type: ${objectType}`);

        return {
          success: true,
          objectType: objectType,
        };
      } catch (error) {
        console.error(`Error adding fields to custom object type ${objectType}:`, error);
        return {
          success: false,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    });
  }

  /**
   * Create a complete custom object with fields in one operation
   */
  async createCustomObjectWithFields(
    objectType: string,
    description: string,
    fields: DevRevFieldDefinition[]
  ): Promise<CustomObjectCreationResult> {
    try {
      // Step 1: Create the object type
      const objectResult = await this.createCustomObjectType(objectType, description);

      if (!objectResult.success) {
        return objectResult;
      }

      // Step 2: Add fields if any are provided
      if (fields && fields.length > 0) {
        const fieldsResult = await this.addCustomFields(objectType, fields, description);

        if (!fieldsResult.success) {
          return {
            success: false,
            error: `Object created but failed to add fields: ${fieldsResult.error}`,
          };
        }
      }

      return {
        success: true,
        objectType: objectType,
      };
    } catch (error) {
      console.error(`Error in createCustomObjectWithFields for ${objectType}:`, error);
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Get the schema for a custom object type to retrieve actual field names
   */
  async getCustomObjectSchema(
    objectType: string
  ): Promise<{ success: boolean; fields?: DevRevFieldDefinition[]; error?: string }> {
    return DevRevRateLimitHandler.handleRateLimit(async () => {
      try {
        const leafType = objectType.toLowerCase();
        const url = `${this.baseUrl}/internal/schemas.custom.list?is_custom_leaf_type=true&leaf_type=${leafType}&limit=1000&types=tenant_fragment`;

        console.log(`Getting schema for object type: ${objectType}`);
        console.log(`API URL: ${url}`);

        const response = await fetch(url, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${this.authToken}`,
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          const errorText = await response.text();
          return {
            success: false,
            error: `HTTP ${response.status}: ${errorText}`,
          };
        }

        const result = await response.json();
        const schemas = result.result || [];

        if (schemas.length === 0) {
          return {
            success: false,
            error: `No schema found for object type: ${objectType}`,
          };
        }

        const schema = schemas[0];
        console.log(`Found schema with ${schema.fields?.length || 0} fields`);

        return {
          success: true,
          fields: schema.fields || [],
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    });
  }

  /**
   * Transform field data using the correct field names from schema
   */
  private transformFieldData(
    recordData: Record<string, unknown>,
    schemaFields: DevRevFieldDefinition[]
  ): Record<string, unknown> {
    const transformedData: Record<string, unknown> = {};

    // Create a mapping from field name to data_name
    const fieldMapping = new Map<string, string>();
    schemaFields.forEach((field) => {
      if (field.data_name) {
        fieldMapping.set(field.name, field.data_name);
      }
    });

    // Transform each field using the correct data_name
    for (const [fieldName, value] of Object.entries(recordData)) {
      const dataName = fieldMapping.get(fieldName);
      if (dataName) {
        transformedData[dataName] = value;
        console.log(`Mapped field: ${fieldName} -> ${dataName} = ${value}`);
      } else {
        console.warn(`No schema field found for: ${fieldName}`);
      }
    }

    return transformedData;
  }

  /**
   * Check if a custom object type already exists
   */
  async customObjectExists(objectType: string): Promise<boolean> {
    const schemaResult = await this.getCustomObjectSchema(objectType);
    return schemaResult.success;
  }

  /**
   * Generate a valid ID prefix from object type name
   * ID prefix rules: Min 2 chars, max 10 chars, only letters (no numbers or special chars)
   */
  static generateIdPrefix(objectType: string): string {
    // Remove AT_ prefix and convert to uppercase
    let prefix = objectType.replace(/^AT_/, '').toUpperCase();

    // Keep only letters but preserve the original structure as much as possible
    // Replace numbers and special chars with letters to maintain length
    prefix = prefix
      .replace(/0/g, 'O')
      .replace(/1/g, 'I')
      .replace(/2/g, 'Z')
      .replace(/3/g, 'E')
      .replace(/4/g, 'A')
      .replace(/5/g, 'S')
      .replace(/6/g, 'G')
      .replace(/7/g, 'T')
      .replace(/8/g, 'B')
      .replace(/9/g, 'Q')
      .replace(/[^A-Z]/g, 'X'); // Replace any remaining non-letters with X

    // Ensure minimum length of 2 characters (DevRev requirement)
    if (prefix.length < 2) {
      prefix = prefix.padEnd(2, 'AT');
    }

    // Truncate to 10 characters if needed (max length)
    if (prefix.length > 10) {
      prefix = prefix.substring(0, 10);
    }

    // Fallback if somehow still empty
    if (prefix.length === 0) {
      prefix = 'AT';
    }

    return prefix;
  }

  /**
   * Validate object type name meets DevRev requirements
   */
  static validateObjectTypeName(objectType: string): { valid: boolean; error?: string } {
    if (!objectType) {
      return { valid: false, error: 'Object type name cannot be empty' };
    }

    if (objectType.length > 10) {
      return { valid: false, error: 'Object type name cannot exceed 10 characters' };
    }

    // Only letters allowed, with one optional underscore in between
    // Pattern: letters, optionally followed by underscore and more letters
    if (!/^[a-zA-Z]+(_[a-zA-Z]+)?$/.test(objectType)) {
      return {
        valid: false,
        error: 'Object type name can only contain letters and one optional underscore in between',
      };
    }

    return { valid: true };
  }

  /**
   * Check if a record with the given external_id already exists with retry logic for permission propagation delays
   */
  async findRecordByExternalId(
    objectType: string,
    externalId: string
  ): Promise<{ exists: boolean; recordId?: string; error?: string }> {
    return DevRevRateLimitHandler.handleRateLimit(async () => {
      try {
        // First, get the schema to understand the correct field names
        const schemaResult = await this.getCustomObjectSchema(objectType);
        if (!schemaResult.success) {
          return {
            exists: false,
            error: `Failed to get schema: ${schemaResult.error}`,
          };
        }

        // Find the data_name for external_id field
        const externalIdField = schemaResult.fields?.find((field) => field.name === 'external_id');
        if (!externalIdField) {
          return {
            exists: false,
            error: 'external_id field not found in schema',
          };
        }

        // Query for existing record with this external_id using the correct field name
        // Use GET with URL parameters as per DevRev API specification
        console.log(`Finding record by external_id: ${externalId}`);
        console.log(`Using field name: ${externalIdField.data_name || 'external_id'}`);

        // Retry logic for 403 errors (permission propagation delay)
        const maxRetries = 15; // 30 seconds total (2 seconds * 15 retries)
        const retryDelay = 2000; // 2 seconds

        for (let attempt = 1; attempt <= maxRetries; attempt++) {
          // Search through all pages if necessary
          let cursor: string | undefined = undefined;
          let foundRecord = null;
          let totalRecordsChecked = 0;

          do {
            const url: string = cursor
              ? `${this.baseUrl}/internal/custom-objects.list?leaf_type=${objectType.toLowerCase()}&cursor=${cursor}`
              : `${this.baseUrl}/internal/custom-objects.list?leaf_type=${objectType.toLowerCase()}`;

            console.log(`API URL: ${url}`);

            const response: Response = await fetch(url, {
              method: 'GET',
              headers: {
                Authorization: `Bearer ${this.authToken}`,
                'Content-Type': 'application/json',
              },
            });

            console.log(`Response status: ${response.status} (attempt ${attempt}/${maxRetries})`);

            if (!response.ok) {
              const errorText: string = await response.text();

              // If it's a 403 error and we haven't exhausted retries, wait and try again
              if (response.status === 403 && attempt < maxRetries) {
                console.warn(
                  `⏳ 403 Forbidden (attempt ${attempt}/${maxRetries}) - waiting ${retryDelay / 1000}s for permission propagation...`
                );
                console.warn(`🔍 403 Troubleshooting - Record Lookup API Request Details:`);
                console.warn(`   URL: ${url}`);
                console.warn(`   Method: GET`);
                console.warn(
                  `   Headers: ${JSON.stringify(
                    {
                      Authorization: `Bearer ${this.authToken.substring(0, 20)}...`,
                      'Content-Type': 'application/json',
                    },
                    null,
                    4
                  )}`
                );
                console.warn(
                  `   Looking for external_id: ${externalId} in field: ${externalIdField.data_name || 'external_id'}`
                );
                console.warn(`   Error Response: ${errorText}`);
                await new Promise((resolve) => setTimeout(resolve, retryDelay));
                break; // Break out of pagination loop to retry
              }

              // For non-403 errors or final attempt, return the error
              console.error(`Record lookup failed (attempt ${attempt}/${maxRetries}):`, errorText);
              if (response.status === 403) {
                console.error(`🔍 Final 403 Error - Complete Record Lookup API Request Details:`);
                console.error(`   URL: ${url}`);
                console.error(`   Method: GET`);
                console.error(
                  `   Headers: ${JSON.stringify(
                    {
                      Authorization: `Bearer ${this.authToken.substring(0, 20)}...`,
                      'Content-Type': 'application/json',
                    },
                    null,
                    4
                  )}`
                );
                console.error(
                  `   Looking for external_id: ${externalId} in field: ${externalIdField.data_name || 'external_id'}`
                );
                console.error(`   Full Error Response: ${errorText}`);
              }
              return {
                exists: false,
                error: `HTTP ${response.status}: ${errorText}`,
              };
            }

            const result: { result?: any[]; next_cursor?: string } = await response.json();
            const records = result.result || [];
            totalRecordsChecked += records.length;

            console.log(`Retrieved ${records.length} records in this page (${totalRecordsChecked} total checked)`);

            if (attempt > 1) {
              console.log(`✅ Record lookup succeeded after ${attempt} attempts`);
            }

            // Filter records to find the one with matching external_id
            for (const record of records) {
              const customFields = (record as any).custom_fields || {};
              if (customFields[externalIdField.data_name || 'external_id'] === externalId) {
                foundRecord = record;
                break;
              }
            }

            if (foundRecord) {
              console.log(
                `Found matching record with external_id: ${externalId} after checking ${totalRecordsChecked} records`
              );
              return {
                exists: true,
                recordId: (foundRecord as any).id,
              };
            }

            // Check if there are more pages
            cursor = result.next_cursor;
          } while (cursor && !foundRecord);

          // If we get here and it's not the last attempt, wait for eventual consistency
          if (!foundRecord && attempt < maxRetries) {
            console.log(
              `No record found with external_id: ${externalId} after checking ${totalRecordsChecked} total records. Waiting for eventual consistency (attempt ${attempt}/${maxRetries})...`
            );
            await new Promise((resolve) => setTimeout(resolve, retryDelay));
            continue; // Retry the search
          }

          // If we get here, we successfully searched all pages but didn't find the record (final attempt)
          if (!foundRecord) {
            console.log(
              `No record found with external_id: ${externalId} after checking ${totalRecordsChecked} total records (final attempt)`
            );
            return {
              exists: false,
            };
          }
        }

        // This should never be reached, but just in case
        return {
          exists: false,
          error: 'Unexpected end of retry loop',
        };
      } catch (error) {
        return {
          exists: false,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    });
  }

  /**
   * Update an existing custom object record with retry logic for permission propagation delays
   */
  async updateCustomObjectRecord(
    objectType: string,
    recordId: string,
    recordData: Record<string, unknown>
  ): Promise<{ success: boolean; error?: string }> {
    return DevRevRateLimitHandler.handleRateLimit(async () => {
      try {
        // First, get the schema to understand the correct field names
        const schemaResult = await this.getCustomObjectSchema(objectType);
        if (!schemaResult.success) {
          return {
            success: false,
            error: `Failed to get schema: ${schemaResult.error}`,
          };
        }

        // Transform the record data using the correct field names
        const transformedFields = this.transformFieldData(recordData, schemaResult.fields || []);

        const url = `${this.baseUrl}/internal/custom-objects.update`;
        console.log(`Updating record: ${recordId}`);
        console.log(`API URL: ${url}`);

        const payload = {
          id: recordId,
          custom_fields: transformedFields,
        };

        console.log(`Request payload:`, JSON.stringify(payload, null, 2));

        // Retry logic for 403 errors (permission propagation delay)
        const maxRetries = 15; // 30 seconds total (2 seconds * 15 retries)
        const retryDelay = 2000; // 2 seconds

        for (let attempt = 1; attempt <= maxRetries; attempt++) {
          const response = await fetch(url, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${this.authToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
          });

          console.log(`Response status: ${response.status} (attempt ${attempt}/${maxRetries})`);

          if (response.ok) {
            if (attempt > 1) {
              console.log(`✅ Record update succeeded after ${attempt} attempts`);
            }
            return {
              success: true,
            };
          }

          const errorText = await response.text();

          // If it's a 403 error and we haven't exhausted retries, wait and try again
          if (response.status === 403 && attempt < maxRetries) {
            console.warn(
              `⏳ 403 Forbidden (attempt ${attempt}/${maxRetries}) - waiting ${retryDelay / 1000}s for permission propagation...`
            );
            console.warn(`🔍 403 Troubleshooting - Record Update API Request Details:`);
            console.warn(`   URL: ${url}`);
            console.warn(`   Method: POST`);
            console.warn(
              `   Headers: ${JSON.stringify(
                {
                  Authorization: `Bearer ${this.authToken.substring(0, 20)}...`,
                  'Content-Type': 'application/json',
                },
                null,
                4
              )}`
            );
            console.warn(`   Payload: ${JSON.stringify(payload, null, 4)}`);
            console.warn(`   Error Response: ${errorText}`);
            await new Promise((resolve) => setTimeout(resolve, retryDelay));
            continue;
          }

          // For non-403 errors or final attempt, return the error
          console.error(`Record update failed (attempt ${attempt}/${maxRetries}):`, errorText);
          if (response.status === 403) {
            console.error(`🔍 Final 403 Error - Complete Record Update API Request Details:`);
            console.error(`   URL: ${url}`);
            console.error(`   Method: POST`);
            console.error(
              `   Headers: ${JSON.stringify(
                {
                  Authorization: `Bearer ${this.authToken.substring(0, 20)}...`,
                  'Content-Type': 'application/json',
                },
                null,
                4
              )}`
            );
            console.error(`   Payload: ${JSON.stringify(payload, null, 4)}`);
            console.error(`   Full Error Response: ${errorText}`);
          }
          return {
            success: false,
            error: `HTTP ${response.status}: ${errorText}`,
          };
        }

        // This should never be reached, but just in case
        return {
          success: false,
          error: 'Unexpected end of retry loop',
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    });
  }

  /**
   * Create or update a record (upsert operation based on external_id)
   */
  async upsertCustomObjectRecord(
    objectType: string,
    recordData: Record<string, unknown>
  ): Promise<{ success: boolean; recordId?: string; created: boolean; error?: string }> {
    try {
      const externalId = recordData.external_id;
      if (!externalId) {
        return {
          success: false,
          created: false,
          error: 'external_id is required for upsert operation',
        };
      }

      // Check if record already exists
      const existingRecord = await this.findRecordByExternalId(objectType, String(externalId));

      if (existingRecord.error) {
        return {
          success: false,
          created: false,
          error: `Failed to check for existing record: ${existingRecord.error}`,
        };
      }

      if (existingRecord.exists && existingRecord.recordId) {
        // Update existing record
        const updateResult = await this.updateCustomObjectRecord(objectType, existingRecord.recordId, recordData);
        return {
          success: updateResult.success,
          recordId: existingRecord.recordId,
          created: false,
          error: updateResult.error,
        };
      } else {
        // Create new record
        const createResult = await this.createCustomObjectRecord(objectType, recordData);
        return {
          success: createResult.success,
          recordId: createResult.recordId,
          created: true,
          error: createResult.error,
        };
      }
    } catch (error) {
      return {
        success: false,
        created: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Set roles/permissions for a custom object type to allow read/write operations
   * Step 3: POST to role-sets.update with the specified payload structure
   * Step 4: Verify the role was created and has proper CRUD privileges
   */
  async setCustomObjectRoles(
    objectType: string,
    adminRoleSetId: string
  ): Promise<{ success: boolean; roleId?: string; error?: string }> {
    return DevRevRateLimitHandler.handleRateLimit(async () => {
      try {
        // Step 3: Create the exact payload structure as specified
        // Use leaf_type (objectType converted to lowercase) for custom_object_target
        const leafType = objectType.toLowerCase();

        const payload = {
          create_roles: [
            {
              caveats: [],
              custom_object_target: leafType, // Use leaf_type format
              include_all_subtypes: false,
              privileges: ['create', 'read', 'update', 'delete'],
              target: 'custom_object',
            },
          ],
          id: adminRoleSetId, // The DON from "Admins role"
          roles: {
            remove: [],
          },
        };

        const url = `${this.baseUrl}/internal/role-sets.update`;
        console.log(`Setting roles for custom object: ${objectType}`);
        console.log(`API URL: ${url}`);
        console.log(`Request payload:`, JSON.stringify(payload, null, 2));

        const response = await fetch(url, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.authToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errorText = await response.text();
          return {
            success: false,
            error: `HTTP ${response.status}: ${errorText}`,
          };
        }

        const roleSetResponse = await response.json();
        console.log(`Role set update response:`, JSON.stringify(roleSetResponse, null, 2));

        // Step 4: Find the role ID for our custom object from the response
        const createdRoleId = this.findRoleIdForCustomObject(roleSetResponse, leafType);

        if (!createdRoleId) {
          return {
            success: false,
            error: 'Could not find role ID for custom object in response',
          };
        }

        console.log(`Found role ID for ${objectType}: ${createdRoleId}`);

        // Step 5: Verify the role has proper privileges (with retry logic)
        const verificationResult = await this.verifyRolePrivileges(createdRoleId, leafType);

        if (!verificationResult.success) {
          return {
            success: false,
            error: `Role verification failed: ${verificationResult.error}`,
          };
        }

        console.log(`Successfully set and verified roles for custom object type: ${objectType}`);
        return {
          success: true,
          roleId: createdRoleId,
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    });
  }

  /**
   * Find the role ID for a custom object from the role-sets.update response
   */
  private findRoleIdForCustomObject(roleSetResponse: any, leafType: string): string | null {
    try {
      const roles = roleSetResponse?.role_set?.roles;
      if (!Array.isArray(roles)) {
        console.warn('No roles array found in role set response');
        return null;
      }

      // Find the role that matches our custom object target
      const matchingRole = roles.find(
        (role: { target?: string; custom_object_target?: string }) =>
          role.target === 'custom_object' && role.custom_object_target === leafType
      );

      return matchingRole?.id || null;
    } catch (error) {
      console.error('Error finding role ID:', error);
      return null;
    }
  }

  /**
   * Verify that a role has the proper CRUD privileges by checking the role details
   * Retries for up to 30 seconds to wait for role propagation
   */
  private async verifyRolePrivileges(roleId: string, leafType: string): Promise<{ success: boolean; error?: string }> {
    const maxRetries = 6; // 30 seconds total (5 seconds * 6 retries)
    const retryDelay = 5000; // 5 seconds
    const expectedPrivileges = ['create', 'read', 'update', 'delete'];

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`🔍 Verifying role privileges (attempt ${attempt}/${maxRetries})...`);

        const url = `${this.baseUrl}/internal/roles.get?id=${roleId}`;
        console.log(`Fetching role details from: ${url}`);

        const response = await fetch(url, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${this.authToken}`,
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.warn(`Role fetch failed (attempt ${attempt}): HTTP ${response.status}: ${errorText}`);

          if (attempt === maxRetries) {
            return {
              success: false,
              error: `Failed to fetch role after ${maxRetries} attempts: HTTP ${response.status}: ${errorText}`,
            };
          }

          // Wait before retrying
          console.log(`⏱️ Waiting ${retryDelay / 1000} seconds before retry...`);
          await new Promise((resolve) => setTimeout(resolve, retryDelay));
          continue;
        }

        const roleResponse = await response.json();
        console.log(`Role details response:`, JSON.stringify(roleResponse, null, 2));

        const role = roleResponse?.role;
        if (!role) {
          console.warn(`No role found in response (attempt ${attempt})`);

          if (attempt === maxRetries) {
            return {
              success: false,
              error: 'No role found in response after all retries',
            };
          }

          await new Promise((resolve) => setTimeout(resolve, retryDelay));
          continue;
        }

        // Verify the role matches our expectations
        if (role.custom_object_target !== leafType) {
          return {
            success: false,
            error: `Role target mismatch: expected ${leafType}, got ${role.custom_object_target}`,
          };
        }

        // Check if all required privileges are present
        const rolePrivileges = role.privileges || [];
        const missingPrivileges = expectedPrivileges.filter((privilege) => !rolePrivileges.includes(privilege));

        if (missingPrivileges.length === 0) {
          console.log(`✅ Role verification successful! All CRUD privileges confirmed.`);
          return { success: true };
        }

        console.warn(`Missing privileges (attempt ${attempt}): ${missingPrivileges.join(', ')}`);
        console.log(`Current privileges: ${rolePrivileges.join(', ')}`);

        if (attempt === maxRetries) {
          return {
            success: false,
            error: `Role missing required privileges after ${maxRetries} attempts: ${missingPrivileges.join(', ')}`,
          };
        }

        // Wait before retrying
        console.log(`⏱️ Waiting ${retryDelay / 1000} seconds for privileges to propagate...`);
        await new Promise((resolve) => setTimeout(resolve, retryDelay));
      } catch (error) {
        console.error(`Error verifying role privileges (attempt ${attempt}):`, error);

        if (attempt === maxRetries) {
          return {
            success: false,
            error: `Verification failed after ${maxRetries} attempts: ${error instanceof Error ? error.message : String(error)}`,
          };
        }

        await new Promise((resolve) => setTimeout(resolve, retryDelay));
      }
    }

    return {
      success: false,
      error: 'Unexpected end of verification loop',
    };
  }

  /**
   * Get the "Admins role" role set ID for updating custom object permissions
   * Step 1: Query role sets with applicable_principal_type=1
   * Step 2: Find role set with name="Admins role" and return its ID (DON)
   */
  async getAdminRoleSetId(): Promise<{ success: boolean; roleSetId?: string; error?: string }> {
    return DevRevRateLimitHandler.handleRateLimit(async () => {
      try {
        // Step 1: POST to role-sets.list with applicable_principal_type=1
        const url = `${this.baseUrl}/internal/role-sets.list`;
        console.log(`Getting role sets for admin role`);
        console.log(`API URL: ${url}`);

        const payload = {
          applicable_principal_type: 1,
        };

        console.log(`Request payload:`, JSON.stringify(payload, null, 2));

        const response = await fetch(url, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.authToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errorText = await response.text();
          return {
            success: false,
            error: `HTTP ${response.status}: ${errorText}`,
          };
        }

        const result = await response.json();

        // Step 2: Find role set with name="Admins role"
        const roleSets = result.role_sets || [];
        const adminRoleSet = roleSets.find((roleSet: { name?: string }) => roleSet.name === 'Admins role');

        if (adminRoleSet && adminRoleSet.id) {
          console.log(`Found "Admins role" with ID: ${adminRoleSet.id}`);
          return {
            success: true,
            roleSetId: adminRoleSet.id,
          };
        } else {
          console.error(
            `Error: "Admins role" not found in role sets. Available roles:`,
            roleSets.map((rs: { name?: string }) => rs.name)
          );
          return {
            success: false,
            error: 'Critical error: "Admins role" not found in role sets list. This role should always be present.',
          };
        }
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    });
  }

  /**
   * Complete setup for a custom object: create type, add fields, set roles with verification
   */
  async setupCustomObject(
    objectType: string,
    description: string,
    fields: DevRevFieldDefinition[]
  ): Promise<{ success: boolean; roleId?: string; error?: string }> {
    try {
      console.log(`🚀 Starting complete setup for custom object: ${objectType}`);

      // Step 1: Create the custom object type
      console.log('📋 Step 1: Creating custom object type...');
      const createResult = await this.createCustomObjectType(objectType, description);
      if (!createResult.success) {
        return { success: false, error: `Failed to create object type: ${createResult.error}` };
      }

      // Step 2: Add custom fields
      console.log('🏗️ Step 2: Adding custom fields...');
      const fieldsResult = await this.addCustomFields(objectType, fields, `Custom fields for ${objectType}`);
      if (!fieldsResult.success) {
        return { success: false, error: `Failed to add fields: ${fieldsResult.error}` };
      }

      // Step 3: Get Admin role set ID
      console.log('🔐 Step 3: Getting Admin role set ID...');
      const roleSetResult = await this.getAdminRoleSetId();
      if (!roleSetResult.success) {
        console.error(`Error: Could not get "Admins role" role set ID: ${roleSetResult.error}`);
        // This is an error condition - Admins role should always be there
        return {
          success: false,
          error: `Failed to get "Admins role" role set ID: ${roleSetResult.error}`,
        };
      }

      // Step 4: Set roles for the custom object with verification
      console.log('🔒 Step 4: Setting roles and verifying permissions...');
      const rolesResult = await this.setCustomObjectRoles(objectType, roleSetResult.roleSetId || '');
      if (!rolesResult.success) {
        console.warn(`Warning: Could not set/verify roles: ${rolesResult.error}`);
        return {
          success: false,
          error: `Failed to set or verify roles: ${rolesResult.error}`,
        };
      }

      console.log(`✅ Successfully completed setup for custom object: ${objectType}`);
      console.log(`🔑 Role verification completed - permissions are ready for record operations`);
      return {
        success: true,
        roleId: rolesResult.roleId,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Create a data record for the custom object with retry logic for permission propagation delays
   * This would be used during the actual data sync phase
   */
  async createCustomObjectRecord(
    objectType: string,
    recordData: Record<string, unknown>
  ): Promise<{ success: boolean; recordId?: string; error?: string }> {
    return DevRevRateLimitHandler.handleRateLimit(async () => {
      try {
        // First, get the schema to understand the correct field names
        const schemaResult = await this.getCustomObjectSchema(objectType);
        if (!schemaResult.success) {
          return {
            success: false,
            error: `Failed to get schema: ${schemaResult.error}`,
          };
        }

        // Transform the record data using the correct field names
        const transformedFields = this.transformFieldData(recordData, schemaResult.fields || []);

        // Use the internal custom objects API endpoint
        const url = `${this.baseUrl}/internal/custom-objects.create`;
        const payload = {
          leaf_type: objectType.toLowerCase(),
          custom_fields: transformedFields,
        };

        console.log(`Creating record for object type: ${objectType}`);
        console.log(`API URL: ${url}`);
        console.log(`Request payload:`, JSON.stringify(payload, null, 2));

        // Retry logic for 403 errors (permission propagation delay)
        const maxRetries = 15; // 30 seconds total (2 seconds * 15 retries)
        const retryDelay = 2000; // 2 seconds

        for (let attempt = 1; attempt <= maxRetries; attempt++) {
          const response = await fetch(url, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${this.authToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
          });

          console.log(`Response status: ${response.status} (attempt ${attempt}/${maxRetries})`);

          if (response.ok) {
            const result = await response.json();
            if (attempt > 1) {
              console.log(`✅ Record creation succeeded after ${attempt} attempts`);
            }
            return {
              success: true,
              recordId: result.custom_object?.id,
            };
          }

          const errorText = await response.text();

          // If it's a 403 error and we haven't exhausted retries, wait and try again
          if (response.status === 403 && attempt < maxRetries) {
            console.warn(
              `⏳ 403 Forbidden (attempt ${attempt}/${maxRetries}) - waiting ${retryDelay / 1000}s for permission propagation...`
            );
            console.warn(`🔍 403 Troubleshooting - API Request Details:`);
            console.warn(`   URL: ${url}`);
            console.warn(`   Method: POST`);
            console.warn(
              `   Headers: ${JSON.stringify(
                {
                  Authorization: `Bearer ${this.authToken.substring(0, 20)}...`,
                  'Content-Type': 'application/json',
                },
                null,
                4
              )}`
            );
            console.warn(`   Payload: ${JSON.stringify(payload, null, 4)}`);
            console.warn(`   Error Response: ${errorText}`);
            await new Promise((resolve) => setTimeout(resolve, retryDelay));
            continue;
          }

          // For non-403 errors or final attempt, return the error
          console.error(`Record creation failed (attempt ${attempt}/${maxRetries}):`, errorText);
          if (response.status === 403) {
            console.error(`🔍 Final 403 Error - Complete API Request Details:`);
            console.error(`   URL: ${url}`);
            console.error(`   Method: POST`);
            console.error(
              `   Headers: ${JSON.stringify(
                {
                  Authorization: `Bearer ${this.authToken.substring(0, 20)}...`,
                  'Content-Type': 'application/json',
                },
                null,
                4
              )}`
            );
            console.error(`   Payload: ${JSON.stringify(payload, null, 4)}`);
            console.error(`   Full Error Response: ${errorText}`);
          }
          return {
            success: false,
            error: `HTTP ${response.status}: ${errorText}`,
          };
        }

        // This should never be reached, but just in case
        return {
          success: false,
          error: 'Unexpected end of retry loop',
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    });
  }
}
