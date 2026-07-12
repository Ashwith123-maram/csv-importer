"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.splitIntoBatches = splitIntoBatches;
exports.escapeCsvField = escapeCsvField;
exports.shouldSkipRow = shouldSkipRow;
exports.processLeadsImport = processLeadsImport;
// backend/src/services/ai.ts
const genai_1 = require("@google/genai");
const openai_1 = __importDefault(require("openai"));
// Helper: Split rows into batches of size N
function splitIntoBatches(rows, batchSize) {
    const batches = [];
    for (let i = 0; i < rows.length; i += batchSize) {
        batches.push(rows.slice(i, i + batchSize));
    }
    return batches;
}
// Helper: Escape any line breaks in string fields to keep them CSV-safe
function escapeCsvField(text) {
    if (text == null || text === '')
        return '';
    const normalized = String(text);
    return normalized.replace(/\r\n/g, '\\n').replace(/\r/g, '\\n').replace(/\n/g, '\\n');
}
// Helper: Determine if a row should be skipped based on empty email AND mobile number
function shouldSkipRow(row) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /\d{7,}/;
    let hasEmail = false;
    let hasPhone = false;
    for (const key of Object.keys(row)) {
        const val = String(row[key] ?? '').trim();
        if (!val)
            continue;
        if (val.includes('@') && emailRegex.test(val)) {
            hasEmail = true;
        }
        if (val.replace(/[\s\-\+\(\)]/g, '').match(phoneRegex)) {
            hasPhone = true;
        }
    }
    if (!hasEmail && !hasPhone) {
        return { skip: true, reason: 'No email or mobile number found' };
    }
    return { skip: false, reason: '' };
}
const SYSTEM_PROMPT = `You are an expert CRM Data Integration assistant.
Your task is to take a batch of raw lead records (which may have arbitrary header names and formats) and intelligently map them to the GrowEasy fixed CRM schema.

Here is the exact CRM Schema (exact field names):
1. created_at: Lead creation date. Normalize it to a valid ISO format or date string parseable by JS 'new Date(created_at)'.
2. name: Full name of the lead.
3. email: Principal email address.
4. country_code: Dialing code (e.g. +1, +91).
5. mobile_without_country_code: Mobile number without the country code.
6. company: Company name.
7. city: City.
8. state: State.
9. country: Country.
10. lead_owner: Person managing this lead.
11. crm_status: Must be EXACTLY one of: "GOOD_LEAD_FOLLOW_UP", "DID_NOT_CONNECT", "BAD_LEAD", "SALE_DONE", or blank if no confident match.
12. crm_note: Catch-all field for remarks, follow-up notes, additional comments, and ANY EXTRA emails/phones beyond the first email/phone.
13. data_source: Must be EXACTLY one of: "leads_on_demand", "meridian_tower", "eden_park", "varah_swamy", "sarjapur_plots", or blank if no confident match.
14. possession_time: Intended possession timeline/remarks.
15. description: General description or project preference.

CRITICAL MAPPING & AI RULES:
- crm_status: Strictly match status values. If not matching any options, leave it empty.
- data_source: Strictly match source values. If not matching any options, leave it empty.
- Multiple emails/phones per row: Only extract the first email in 'email' and the first phone in 'mobile_without_country_code'. All other emails/phones must be appended to 'crm_note'.
- created_at: Normalize format to a JavaScript-parseable Date.
- CSV safety: Escape any line breaks in description or crm_note to literal '\\n'.
- Skip rule: If a record has NEITHER a valid email NOR a phone number, mark success as false and provide the reason: "No email or mobile number found".`;
async function mapBatchWithLlm(batch, batchIndex) {
    const geminiKey = process.env.GEMINI_API_KEY;
    const openAiKey = process.env.OPENAI_API_KEY;
    if (!geminiKey && !openAiKey) {
        throw new Error('No LLM API key configured in environment.');
    }
    const promptInput = JSON.stringify(batch.map((row, idx) => ({ index: idx, data: row })), null, 2);
    if (geminiKey) {
        const ai = new genai_1.GoogleGenAI({ apiKey: geminiKey });
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: [
                { role: 'user', parts: [{ text: `${SYSTEM_PROMPT}\n\nHere is the batch of records to map:\n${promptInput}` }] }
            ],
            config: {
                responseMimeType: 'application/json',
            }
        });
        const responseText = response.text || '';
        try {
            return JSON.parse(responseText);
        }
        catch (e) {
            throw new Error('LLM returned malformed JSON.');
        }
    }
    if (openAiKey) {
        const openai = new openai_1.default({ apiKey: openAiKey });
        const completion = await openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: [
                { role: 'system', content: SYSTEM_PROMPT },
                { role: 'user', content: `Here is the batch of records to map:\n${promptInput}` }
            ],
            response_format: { type: 'json_object' }
        });
        const responseText = completion.choices[0].message.content || '{}';
        try {
            return JSON.parse(responseText);
        }
        catch (e) {
            throw new Error('LLM returned malformed JSON.');
        }
    }
    throw new Error('No active API key configurations found.');
}
async function processLeadsImport(rows, onProgress) {
    const batchSize = parseInt(process.env.BATCH_SIZE || '30', 10);
    const totalRows = rows.length;
    const imported = [];
    const skipped = [];
    const rowsToProcess = [];
    for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const preCheck = shouldSkipRow(row);
        if (preCheck.skip) {
            skipped.push({
                rowNumber: i + 1,
                rowData: row,
                reason: preCheck.reason,
            });
        }
        else {
            rowsToProcess.push({ originalRow: row, index: i });
        }
    }
    const batches = splitIntoBatches(rowsToProcess, batchSize);
    const totalBatches = batches.length;
    for (let b = 0; b < totalBatches; b++) {
        const batch = batches[b];
        const batchInput = batch.map(item => item.originalRow);
        const progressPercent = Math.round(((b) / totalBatches) * 100);
        if (onProgress) {
            onProgress(skipped.length + imported.length, totalRows, `Processing batch ${b + 1} of ${totalBatches}... (${progressPercent}%)`);
        }
        let success = false;
        let result = null;
        let attempts = 0;
        while (!success && attempts < 2) {
            attempts++;
            try {
                result = await mapBatchWithLlm(batchInput, b + 1);
                success = true;
            }
            catch (err) {
                if (attempts >= 2) {
                    console.error(`[Batch ${b + 1}] All retries failed.`);
                }
            }
        }
        if (success && result && result.records) {
            for (let i = 0; i < batch.length; i++) {
                const originalInfo = batch[i];
                const llmResult = result.records.find(r => r.originalIndex === i);
                if (llmResult && llmResult.success && llmResult.mappedRecord) {
                    const mapped = llmResult.mappedRecord;
                    const emailVal = (mapped.email || '').trim();
                    const phoneVal = (mapped.mobile_without_country_code || '').trim();
                    if (!emailVal && !phoneVal) {
                        skipped.push({
                            rowNumber: originalInfo.index + 1,
                            rowData: originalInfo.originalRow,
                            reason: 'No email or mobile number found',
                        });
                        continue;
                    }
                    const record = {
                        created_at: mapped.created_at || new Date().toISOString(),
                        name: mapped.name || '',
                        email: emailVal,
                        country_code: mapped.country_code || '',
                        mobile_without_country_code: phoneVal,
                        company: mapped.company || '',
                        city: mapped.city || '',
                        state: mapped.state || '',
                        country: mapped.country || '',
                        lead_owner: mapped.lead_owner || '',
                        crm_status: mapped.crm_status || '',
                        crm_note: escapeCsvField(mapped.crm_note || ''),
                        data_source: mapped.data_source || '',
                        possession_time: mapped.possession_time || '',
                        description: escapeCsvField(mapped.description || ''),
                    };
                    imported.push(record);
                }
                else {
                    skipped.push({
                        rowNumber: originalInfo.index + 1,
                        rowData: originalInfo.originalRow,
                        reason: llmResult?.reason || 'Failed to map row via LLM',
                    });
                }
            }
        }
        else {
            for (const item of batch) {
                skipped.push({
                    rowNumber: item.index + 1,
                    rowData: item.originalRow,
                    reason: 'AI service error: Failed to map this batch after retries.',
                });
            }
        }
    }
    if (onProgress) {
        onProgress(totalRows, totalRows, 'Import mapping completed.');
    }
    return { imported, skipped };
}
