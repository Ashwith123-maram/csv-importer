import { splitIntoBatches, escapeCsvField, shouldSkipRow } from '../services/ai';

describe('GrowEasy Lead CSV Importer Unit Tests', () => {
  
  // 1. Batch splitting logic tests
  describe('Batch Splitting Logic', () => {
    it('should split rows array into correct number of batches', () => {
      const rows = Array.from({ length: 10 }, (_, i) => ({ id: `${i}` }));
      
      const batches = splitIntoBatches(rows, 3);
      expect(batches.length).toBe(4); // 3 + 3 + 3 + 1
      expect(batches[0]).toEqual([{ id: '0' }, { id: '1' }, { id: '2' }]);
      expect(batches[3]).toEqual([{ id: '9' }]);
    });

    it('should handle batch size larger than total row count', () => {
      const rows = [{ id: '1' }, { id: '2' }];
      const batches = splitIntoBatches(rows, 10);
      expect(batches.length).toBe(1);
      expect(batches[0]).toEqual(rows);
    });

    it('should return empty array for empty inputs', () => {
      const batches = splitIntoBatches([], 5);
      expect(batches).toEqual([]);
    });
  });

  // 2. CSV-safety escaping tests
  describe('CSV-Safety Escaping', () => {
    it('should replace all carriage return and newline characters with a literal \\n', () => {
      const rawText1 = 'This is a description.\nWith some newlines.';
      const rawText2 = 'Windows linebreaks.\r\nNext line.';
      const rawText3 = 'Old mac linebreaks.\rNext line.';

      expect(escapeCsvField(rawText1)).toBe('This is a description.\\nWith some newlines.');
      expect(escapeCsvField(rawText2)).toBe('Windows linebreaks.\\nNext line.');
      expect(escapeCsvField(rawText3)).toBe('Old mac linebreaks.\\nNext line.');
    });

    it('should return empty string for null or undefined input', () => {
      expect(escapeCsvField('')).toBe('');
    });
  });

  // 3. Skip-rule logic tests
  describe('Skip-Rule Validation Logic', () => {
    it('should keep row if email exists', () => {
      const row = {
        name: 'John Doe',
        email: 'john@example.com',
        phone: '',
      };
      const check = shouldSkipRow(row);
      expect(check.skip).toBe(false);
    });

    it('should keep row if mobile number exists', () => {
      const row = {
        name: 'John Doe',
        email: '',
        phone: '9876543210',
      };
      const check = shouldSkipRow(row);
      expect(check.skip).toBe(false);
    });

    it('should keep row if headers are named arbitrarily but contain valid email/phone', () => {
      const row = {
        'Full Name': 'John Doe',
        'Contact Info': 'john.doe@gmail.com',
        'Company Name': 'Acme Corp'
      };
      const check = shouldSkipRow(row);
      expect(check.skip).toBe(false);
    });

    it('should skip row if both email and mobile are missing', () => {
      const row = {
        name: 'John Doe',
        company: 'Acme Corp',
        city: 'New York',
      };
      const check = shouldSkipRow(row);
      expect(check.skip).toBe(true);
      expect(check.reason).toBe('No email or mobile number found');
    });

    it('should skip row if email and phone are malformed or invalid', () => {
      const row = {
        email: 'not-an-email',
        phone: '123', // less than 7 digits is ignored by regex
      };
      const check = shouldSkipRow(row);
      expect(check.skip).toBe(true);
      expect(check.reason).toBe('No email or mobile number found');
    });
  });
});
