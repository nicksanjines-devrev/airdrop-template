import { NameTruncator } from '../name-truncation';

describe('NameTruncator', () => {
  describe('generateObjectName', () => {
    it('should handle short names without truncation', () => {
      const result = NameTruncator.generateObjectName('Users');
      expect(result).toBe('AT_Users');
      expect(result.length).toBeLessThanOrEqual(10);
    });

    it('should truncate long names intelligently', () => {
      const result = NameTruncator.generateObjectName('Customer Information Database');
      expect(result).toMatch(/^AT_/);
      expect(result.length).toBeLessThanOrEqual(10);
      expect(result).toMatch(/^AT_[a-zA-Z]+$/);
    });

    it('should handle names with special characters', () => {
      const result = NameTruncator.generateObjectName('User-Profile & Settings');
      expect(result).toMatch(/^AT_/);
      expect(result.length).toBeLessThanOrEqual(10);
      expect(result).toMatch(/^AT_[a-zA-Z]+$/);
    });

    it('should handle single word names', () => {
      const result = NameTruncator.generateObjectName('Customers');
      expect(result).toMatch(/^AT_/);
      expect(result.length).toBeLessThanOrEqual(10);
    });

    it('should handle empty or invalid names', () => {
      const result = NameTruncator.generateObjectName('');
      expect(result).toBe('AT_Unknown');
      expect(result.length).toBeLessThanOrEqual(10);
    });

    it('should remove numbers and special characters', () => {
      const result = NameTruncator.generateObjectName('Table123_$%^');
      expect(result).toMatch(/^AT_/);
      expect(result).toMatch(/^AT_[a-zA-Z]+$/);
    });
  });

  describe('isValidObjectName', () => {
    it('should validate correct names', () => {
      expect(NameTruncator.isValidObjectName('AT_Users')).toBe(true);
      expect(NameTruncator.isValidObjectName('AT_Items')).toBe(true);
      expect(NameTruncator.isValidObjectName('AT_A')).toBe(true);
    });

    it('should reject names that are too long', () => {
      expect(NameTruncator.isValidObjectName('VeryLongTableName')).toBe(false);
      expect(NameTruncator.isValidObjectName('AT_VeryLong')).toBe(false);
    });

    it('should reject names with invalid characters', () => {
      expect(NameTruncator.isValidObjectName('User-Profile')).toBe(false);
      expect(NameTruncator.isValidObjectName('AT_Users123')).toBe(false);
      expect(NameTruncator.isValidObjectName('_Invalid')).toBe(false);
    });

    it('should reject names without AT_ prefix', () => {
      expect(NameTruncator.isValidObjectName('Users')).toBe(false);
      expect(NameTruncator.isValidObjectName('Items')).toBe(false);
    });

    it('should reject empty names', () => {
      expect(NameTruncator.isValidObjectName('')).toBe(false);
      expect(NameTruncator.isValidObjectName('AT_')).toBe(false);
    });
  });
});
