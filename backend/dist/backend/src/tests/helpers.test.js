"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// backend/src/tests/helpers.test.ts
const ai_1 = require("../services/ai");
describe('GrowEasy AI Lead Importer Helper Services', () => {
    describe('splitIntoBatches()', () => {
        it('should split an array into equal sized chunk arrays based on a standard configuration step', () => {
            const items = [1, 2, 3, 4, 5, 6, 7];
            const result = (0, ai_1.splitIntoBatches)(items, 3);
            expect(result).toEqual([[1, 2, 3], [4, 5, 6], [7]]);
        });
        it('should return an empty nested configuration structure if input parameters contain no rows', () => {
            const result = (0, ai_1.splitIntoBatches)([], 10);
            expect(result).toEqual([]);
        });
    });
    describe('escapeCsvField()', () => {
        it('should convert standard system carriage returns and layout newlines into explicit literal escape sequences', () => {
            const rawText = 'Line one.\r\nLine two.\nLine three.\rEnd.';
            const cleanText = (0, ai_1.escapeCsvField)(rawText);
            expect(cleanText).toBe('Line one.\\nLine two.\\nLine three.\\nEnd.');
        });
    });
    describe('shouldSkipRow()', () => {
        it('should approve passing evaluations if a dataset contains clear matching email parameters anywhere inside fields', () => {
            const validRow = {
                fullName: 'John Doe',
                customEmailField: 'test@groweasy.ai',
                notes: 'Interested in meridian_tower'
            };
            const check = (0, ai_1.shouldSkipRow)(validRow);
            expect(check.skip).toBe(false);
        });
        it('should flag an active skip state when data arrays are devoid of both email elements and functional phone numbers', () => {
            const invalidRow = {
                name: 'Ghost Lead',
                city: 'Hyderabad',
                notes: 'Left a broken address token string but no contact info'
            };
            const check = (0, ai_1.shouldSkipRow)(invalidRow);
            expect(check.skip).toBe(true);
            expect(check.reason).toBe('No email or mobile number found');
        });
    });
});
