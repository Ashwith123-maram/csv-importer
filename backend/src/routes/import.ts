// backend/src/routes/import.ts
import { Router, Request, Response } from 'express';
import { processLeadsImport } from '../services/ai';
import { addHistoryItem, getHistory } from '../services/db';
import { ImportResponse, ImportHistoryItem } from '../../../shared/types';

const router = Router();

// GET /api/history
router.get('/history', (req: Request, res: Response) => {
  try {
    const userId = String(req.query.userId || '').trim();
    let history = getHistory() || [];
    if (userId) {
      history = history.filter((item) => item.createdBy === userId);
    }
    res.setHeader('Content-Type', 'application/json');
    return res.status(200).json(history);
  } catch (error: any) {
    console.error('Error fetching data history metrics:', error);
    return res.status(500).json({ error: 'Failed to retrieve import history items.' });
  }
});

// POST /api/import
router.post('/import', async (req: Request, res: Response) => {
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
    const result = await processLeadsImport(rows, (processed, total, message) => {
      // Direct chunk writes out to network pipe channel
      const progressChunk = {
        type: 'progress',
        processed,
        total,
        message,
      };
      res.write(JSON.stringify(progressChunk) + '\n');
    });

    const responsePayload: ImportResponse = {
      importId,
      imported: result.imported,
      skipped: result.skipped,
      totalImported: result.imported.length,
      totalSkipped: result.skipped.length,
    };

    // Construct history item conforming perfectly to Shared Specification schema bounds
    const historyItem: ImportHistoryItem = {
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
    addHistoryItem(historyItem);

    // Conclude with absolute final result mapping payload
    const resultChunk = {
      type: 'result',
      data: responsePayload,
    };
    res.write(JSON.stringify(resultChunk) + '\n');
    return res.end();
  } catch (error: any) {
    console.error('Import processing error:', error);
    const errorChunk = {
      type: 'error',
      message: error?.message || 'Internal server error during import processing.',
    };
    res.write(JSON.stringify(errorChunk) + '\n');
    return res.end();
  }
});

export default router;