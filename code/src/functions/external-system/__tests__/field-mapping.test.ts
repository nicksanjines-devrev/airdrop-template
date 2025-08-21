import { FieldMapper } from '../../extraction/airtable-extractor/field-mapping';

describe('FieldMapper', () => {
  describe('createExternalReferenceFields', () => {
    it('should create all required external reference fields', () => {
      const fields = FieldMapper.createExternalReferenceFields();

      expect(fields).toHaveLength(6);

      const fieldNames = fields.map((f) => f.name);
      expect(fieldNames).toContain('external_id');
      expect(fieldNames).toContain('external_url');
      expect(fieldNames).toContain('external_system_type');
      expect(fieldNames).toContain('last_synced_at');
      expect(fieldNames).toContain('airtable_base_id');
      expect(fieldNames).toContain('airtable_table_id');
    });

    it('should have correct field types for external reference fields', () => {
      const fields = FieldMapper.createExternalReferenceFields();

      const externalIdField = fields.find((f) => f.name === 'external_id');
      expect(externalIdField?.field_type).toBe('text');
      expect(externalIdField?.is_filterable).toBe(true);

      const lastSyncedField = fields.find((f) => f.name === 'last_synced_at');
      expect(lastSyncedField?.field_type).toBe('timestamp');
      expect(lastSyncedField?.is_filterable).toBe(true);
    });
  });

  describe('mapField', () => {
    it('should map single line text to text field', () => {
      const airtableField = {
        id: 'fld123',
        name: 'Customer Name',
        type: 'singleLineText',
      };

      const result = FieldMapper.mapField(airtableField);

      expect(result.devrevField.field_type).toBe('text');
      expect(result.devrevField.name).toBe('customer_name');
      expect(result.devrevField.ui.display_name).toBe('Customer Name');
      expect(result.skip).toBe(false);
    });

    it('should map checkbox to boolean field', () => {
      const airtableField = {
        id: 'fld456',
        name: 'Is Active',
        type: 'checkbox',
      };

      const result = FieldMapper.mapField(airtableField);

      expect(result.devrevField.field_type).toBe('bool');
      expect(result.devrevField.name).toBe('is_active');
      expect(result.skip).toBe(false);
    });

    it('should skip button fields', () => {
      const airtableField = {
        id: 'fld789',
        name: 'Action Button',
        type: 'button',
      };

      const result = FieldMapper.mapField(airtableField);

      expect(result.skip).toBe(true);
    });

    it('should map number to double field', () => {
      const airtableField = {
        id: 'fld101',
        name: 'Price',
        type: 'number',
      };

      const result = FieldMapper.mapField(airtableField);

      expect(result.devrevField.field_type).toBe('double');
      expect(result.devrevField.name).toBe('price');
      expect(result.skip).toBe(false);
    });
  });
});
