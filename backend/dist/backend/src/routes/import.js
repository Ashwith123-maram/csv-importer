"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// backend/src/routes/import.ts
const express_1 = require("express");
const ai_1 = require("../services/ai");
const db_1 = require("../services/db");
const router = (0, express_1.Router)();
// GET /api/history
router.get('/history', (req, res) => {
    try {
        const userId = String(req.query.userId || '').trim();
        let history = (0, db_1.getHistory)() || [];
        if (userId) {
            history = history.filter((item) => item.createdBy === userId);
        }
        res.setHeader('Content-Type', 'application/json');
        return res.status(200).json(history);
    }
    catch (error) {
        console.error('Error fetching data history metrics:', error);
        return res.status(500).json({ error: 'Failed to retrieve import history items.' });
    }
});
// POST /api/import
router.post('/import', async (req, res) => {
    const { rows, filename, userId } = req.body;
    // Basic Input Boundary Validation
    if (!filename) {
        return res.status(400).json({ error: 'Filename is required.' });
    }
    if (!rows || !Array.isArray(rows)) {
        return res.status(400).json({ error: 'Rows must be a valid JSON array.' });
    }
    if (rows.length === 0) {
        return res.status(400).json({ error: 'Rows array cannot be empty.' });
    }
    // Enforce explicit non-buffered NDJSON headers for stream-responsiveness
    res.setHeader('Content-Type', 'application/x-ndjson');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    const importId = 'imp_' + Math.random().toString(36).substring(2, 11);
    try {
        const result = await (0, ai_1.processLeadsImport)(rows, (processed, total, message) => {
            // Direct chunk writes out to network pipe channel
            const progressChunk = {
                type: 'progress',
                processed,
                total,
                message,
            };
            res.write(JSON.stringify(progressChunk) + '\n');
        });
        const responsePayload = {
            importId,
            imported: result.imported,
            skipped: result.skipped,
            totalImported: result.imported.length,
            totalSkipped: result.skipped.length,
        };
        // Construct history item conforming perfectly to Shared Specification schema bounds
        const historyItem = {
            id: importId,
            filename,
            timestamp: new Date().toISOString(),
            createdBy: userId || 'admin',
            totalImported: result.imported.length,
            totalSkipped: result.skipped.length,
            imported: result.imported,
            skipped: result.skipped,
            importedCount: result.imported.length,
            skippedCount: result.skipped.length
        };
        (0, db_1.addHistoryItem)(historyItem);
        // Conclude with absolute final result mapping payload
        const resultChunk = {
            type: 'result',
            data: responsePayload,
        };
        res.write(JSON.stringify(resultChunk) + '\n');
        return res.end();
    }
    catch (error) {
        console.error('Import processing error:', error);
        const errorChunk = {
            type: 'error',
            message: error?.message || 'Internal server error during import processing.',
        };
        res.write(JSON.stringify(errorChunk) + '\n');
        return res.end();
    }
});
exports.default = router;
