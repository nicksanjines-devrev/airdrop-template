import { AirtableField } from '../../common/airtable_api';

export interface DevRevFieldDefinition {
  name: string;
  field_type: 'text' | 'rich_text' | 'int' | 'double' | 'bool' | 'timestamp' | 'date';
  is_filterable: boolean;
  data_name?: string; // Added for schema retrieval
  ui: {
    create_view: { is_hidden: boolean };
    detail_view: { is_hidden: boolean };
    display_name: string;
    is_active_in_detail_view: boolean;
    is_hidden_during_create: boolean;
  };
}

export interface FieldMappingResult {
  devrevField: DevRevFieldDefinition;
  transformValue: (value: unknown) => unknown;
  skip: boolean;
}

/**
 * Maps Airtable field types to DevRev field types based on our approved mapping strategy
 */
export class FieldMapper {
  /**
   * Create standard external reference fields for Airtable tracking
   */
  static createExternalReferenceFields(): DevRevFieldDefinition[] {
    return [
      {
        name: 'external_id',
        field_type: 'text',
        is_filterable: true,
        ui: {
          create_view: { is_hidden: true },
          detail_view: { is_hidden: false },
          display_name: 'AirTable Record ID',
          is_active_in_detail_view: true,
          is_hidden_during_create: true,
        },
      },
      {
        name: 'external_url',
        field_type: 'text',
        is_filterable: false,
        ui: {
          create_view: { is_hidden: true },
          detail_view: { is_hidden: false },
          display_name: 'Link to AirTable Record',
          is_active_in_detail_view: true,
          is_hidden_during_create: true,
        },
      },
      {
        name: 'external_system_type',
        field_type: 'text',
        is_filterable: true,
        ui: {
          create_view: { is_hidden: true },
          detail_view: { is_hidden: true },
          display_name: 'External System',
          is_active_in_detail_view: false,
          is_hidden_during_create: true,
        },
      },
      {
        name: 'last_synced_at',
        field_type: 'timestamp',
        is_filterable: true,
        ui: {
          create_view: { is_hidden: true },
          detail_view: { is_hidden: false },
          display_name: 'Last Synced',
          is_active_in_detail_view: true,
          is_hidden_during_create: true,
        },
      },
      {
        name: 'airtable_base_id',
        field_type: 'text',
        is_filterable: true,
        ui: {
          create_view: { is_hidden: true },
          detail_view: { is_hidden: false },
          display_name: 'AirTable Base ID',
          is_active_in_detail_view: false,
          is_hidden_during_create: true,
        },
      },
      {
        name: 'airtable_table_id',
        field_type: 'text',
        is_filterable: true,
        ui: {
          create_view: { is_hidden: true },
          detail_view: { is_hidden: false },
          display_name: 'AirTable Table ID',
          is_active_in_detail_view: false,
          is_hidden_during_create: true,
        },
      },
    ];
  }

  /**
   * Map an Airtable field to a DevRev field definition
   */
  static mapField(airtableField: AirtableField): FieldMappingResult {
    const fieldName = this.sanitizeFieldName(airtableField.name);
    const displayName = airtableField.name;

    // Handle different Airtable field types
    switch (airtableField.type) {
      // Direct text mappings
      case 'singleLineText':
      case 'email':
      case 'phoneNumber':
      case 'url':
        return this.createTextField(fieldName, displayName, (value) => (value ? String(value) : ''));

      case 'multilineText':
      case 'richText':
        return this.createRichTextField(fieldName, displayName, (value) => (value ? String(value) : ''));

      // Numeric mappings
      case 'number':
      case 'currency':
      case 'percent':
        return this.createDoubleField(fieldName, displayName, (value) => {
          if (value === null || value === undefined) return 0;
          const num = Number(value);
          return isNaN(num) ? 0 : num;
        });

      case 'rating':
        return this.createDoubleField(fieldName, displayName, (value) => {
          if (value === null || value === undefined) return 0;
          const num = Number(value);
          return isNaN(num) ? 0 : num;
        });

      case 'autoNumber':
        return this.createIntField(fieldName, displayName, (value) => {
          if (value === null || value === undefined) return 0;
          const num = Number(value);
          return isNaN(num) ? 0 : Math.floor(num); // Ensure integer
        });

      // Boolean mapping
      case 'checkbox':
        return this.createBooleanField(fieldName, displayName, (value) => Boolean(value));

      // Date/time mappings
      case 'date':
        return this.createDateField(fieldName, displayName, (value) => {
          if (!value) return null;
          try {
            const date = new Date(value as string | number | Date);
            return date.toISOString().split('T')[0]; // ISO date format YYYY-MM-DD
          } catch {
            return null;
          }
        });

      case 'dateTime':
      case 'createdTime':
      case 'lastModifiedTime':
        return this.createTimestampField(fieldName, displayName, (value) => {
          if (!value) return null;
          try {
            const date = new Date(value as string | number | Date);
            return date.toISOString(); // ISO timestamp format
          } catch {
            return null;
          }
        });

      // Selection types - convert to text
      case 'singleSelect':
        return this.createTextField(fieldName, displayName, (value) => {
          if (!value) return '';
          return typeof value === 'object' ? (value as any).name || String(value) : String(value);
        });

      case 'multipleSelects':
        return this.createTextField(fieldName, displayName, (value) => {
          if (!value || !Array.isArray(value)) return '';
          return value
            .map((item) => (typeof item === 'object' ? (item as any).name || String(item) : String(item)))
            .join(', ');
        });

      // Complex types - convert to text
      case 'multipleAttachments':
        return this.createTextField(fieldName, displayName, (value) => {
          if (!value || !Array.isArray(value)) return '';
          return value
            .map((attachment) => (attachment as any).url || (attachment as any).filename || String(attachment))
            .join(', ');
        });

      case 'multipleRecordLinks':
        return this.createTextField(fieldName, displayName, (value) => {
          if (!value || !Array.isArray(value)) return '';
          // For linked records, we'll store the record IDs as text
          // In a real implementation, you might want to resolve these to display names
          return value.join(', ');
        });

      case 'lookup':
      case 'rollup':
        return this.createTextField(fieldName, displayName, (value) => {
          if (!value) return '';
          if (Array.isArray(value)) {
            return value.join(', ');
          }
          return String(value);
        });

      case 'formula':
        // Check if formula result is numeric to determine field type
        if (
          typeof (airtableField.options as any)?.result?.type === 'string' &&
          (airtableField.options as any).result.type === 'number'
        ) {
          return this.createDoubleField(fieldName, displayName, (value) => {
            if (value === null || value === undefined) return 0;
            const num = Number(value);
            return isNaN(num) ? 0 : num;
          });
        } else {
          return this.createTextField(fieldName, displayName, (value) => {
            if (value === null || value === undefined) return '';
            return String(value);
          });
        }

      case 'count':
        return this.createTextField(fieldName, displayName, (value) => (value ? String(value) : '0'));

      case 'createdBy':
      case 'lastModifiedBy':
        return this.createTextField(fieldName, displayName, (value) => {
          if (!value) return '';
          return (value as any).name || (value as any).email || String(value);
        });

      case 'duration':
        return this.createTextField(fieldName, displayName, (value) => {
          if (!value) return '';
          // Convert duration to human readable format
          const seconds = Number(value);
          if (isNaN(seconds)) return String(value);

          const hours = Math.floor(seconds / 3600);
          const minutes = Math.floor((seconds % 3600) / 60);
          const remainingSeconds = seconds % 60;

          return `${hours}h ${minutes}m ${remainingSeconds}s`;
        });

      case 'barcode':
        return this.createTextField(fieldName, displayName, (value) => (value ? String(value) : ''));

      // Skip button fields as they're interactive elements
      case 'button':
        return {
          devrevField: this.createTextField(fieldName, displayName, () => '').devrevField,
          transformValue: () => '',
          skip: true,
        };

      default:
        // Fallback to text for unknown field types
        console.warn(`Unknown Airtable field type: ${airtableField.type}, falling back to text`);
        return this.createTextField(fieldName, displayName, (value) => (value ? String(value) : ''));
    }
  }

  /**
   * Sanitize field names for DevRev (letters, numbers, underscores only)
   */
  private static sanitizeFieldName(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_') // Replace non-alphanumeric with underscore
      .replace(/_+/g, '_') // Collapse multiple underscores
      .replace(/^_|_$/g, '') // Remove leading/trailing underscores
      .substring(0, 50); // Limit length
  }

  private static createTextField(
    name: string,
    displayName: string,
    transform: (value: unknown) => string
  ): FieldMappingResult {
    return {
      devrevField: {
        name,
        field_type: 'text',
        is_filterable: true,
        ui: {
          create_view: { is_hidden: false },
          detail_view: { is_hidden: false },
          display_name: displayName,
          is_active_in_detail_view: true,
          is_hidden_during_create: false,
        },
      },
      transformValue: transform,
      skip: false,
    };
  }

  private static createRichTextField(
    name: string,
    displayName: string,
    transform: (value: unknown) => string
  ): FieldMappingResult {
    return {
      devrevField: {
        name,
        field_type: 'rich_text',
        is_filterable: false,
        ui: {
          create_view: { is_hidden: false },
          detail_view: { is_hidden: false },
          display_name: displayName,
          is_active_in_detail_view: true,
          is_hidden_during_create: false,
        },
      },
      transformValue: transform,
      skip: false,
    };
  }

  private static createIntField(
    name: string,
    displayName: string,
    transform: (value: unknown) => number
  ): FieldMappingResult {
    return {
      devrevField: {
        name,
        field_type: 'int',
        is_filterable: true,
        ui: {
          create_view: { is_hidden: false },
          detail_view: { is_hidden: false },
          display_name: displayName,
          is_active_in_detail_view: true,
          is_hidden_during_create: false,
        },
      },
      transformValue: transform,
      skip: false,
    };
  }

  private static createDoubleField(
    name: string,
    displayName: string,
    transform: (value: unknown) => number
  ): FieldMappingResult {
    return {
      devrevField: {
        name,
        field_type: 'double',
        is_filterable: true,
        ui: {
          create_view: { is_hidden: false },
          detail_view: { is_hidden: false },
          display_name: displayName,
          is_active_in_detail_view: true,
          is_hidden_during_create: false,
        },
      },
      transformValue: transform,
      skip: false,
    };
  }

  private static createBooleanField(
    name: string,
    displayName: string,
    transform: (value: unknown) => boolean
  ): FieldMappingResult {
    return {
      devrevField: {
        name,
        field_type: 'bool',
        is_filterable: true,
        ui: {
          create_view: { is_hidden: false },
          detail_view: { is_hidden: false },
          display_name: displayName,
          is_active_in_detail_view: true,
          is_hidden_during_create: false,
        },
      },
      transformValue: transform,
      skip: false,
    };
  }

  private static createDateField(
    name: string,
    displayName: string,
    transform: (value: unknown) => string | null
  ): FieldMappingResult {
    return {
      devrevField: {
        name,
        field_type: 'date',
        is_filterable: true,
        ui: {
          create_view: { is_hidden: false },
          detail_view: { is_hidden: false },
          display_name: displayName,
          is_active_in_detail_view: true,
          is_hidden_during_create: false,
        },
      },
      transformValue: transform,
      skip: false,
    };
  }

  private static createTimestampField(
    name: string,
    displayName: string,
    transform: (value: unknown) => string | null
  ): FieldMappingResult {
    return {
      devrevField: {
        name,
        field_type: 'timestamp',
        is_filterable: true,
        ui: {
          create_view: { is_hidden: false },
          detail_view: { is_hidden: false },
          display_name: displayName,
          is_active_in_detail_view: true,
          is_hidden_during_create: false,
        },
      },
      transformValue: transform,
      skip: false,
    };
  }
}
