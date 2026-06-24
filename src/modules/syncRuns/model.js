import { pool } from '../../configs/db.js';

export async function createSyncRun(tipo) {
  const result = await pool.query(
    `INSERT INTO sync_runs (tipo, status) VALUES ($1, 'running') RETURNING *`,
    [tipo]
  );
  return result.rows[0];
}

export async function finishSyncRun(id, status, detalles) {
  const result = await pool.query(
    `UPDATE sync_runs
     SET status = $2, finished_at = NOW(), detalles = $3
     WHERE id = $1
     RETURNING *`,
    [id, status, detalles ? JSON.stringify(detalles) : null]
  );
  return result.rows[0];
}

export async function getRecentSyncRuns(limit = 10) {
  const result = await pool.query(
    `SELECT id, tipo, status, started_at, finished_at, detalles
     FROM sync_runs
     ORDER BY started_at DESC
     LIMIT $1`,
    [limit]
  );
  return result.rows;
}

export async function withSyncRun(tipo, fn) {
  const run = await createSyncRun(tipo);
  try {
    const result = await fn();
    await finishSyncRun(run.id, 'success', result);
    return result;
  } catch (error) {
    await finishSyncRun(run.id, 'error', { message: error.message });
    throw error;
  }
}
