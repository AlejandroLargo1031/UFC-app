import { pool } from '../configs/db.js';
import { asyncHandler } from '../middlewares/asyncHandler.js';
import { adminAuth } from '../middlewares/adminAuth.js';
import { getRecentSyncRuns } from '../modules/syncRuns/model.js';

export const healthCheck = asyncHandler(async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'ok' });
  } catch {
    res.status(503).json({ status: 'error', db: 'unavailable' });
  }
});

export const getSyncRuns = asyncHandler(async (req, res) => {
  const limit = Math.min(50, parseInt(req.query.limit, 10) || 10);
  const runs = await getRecentSyncRuns(limit);
  res.json(runs);
});

export { adminAuth };
