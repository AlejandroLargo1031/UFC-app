import { pool } from '../../configs/db.js';
import { parsePagination } from '../eventos/model.js';

export async function upsertPelea(pelea) {
  const result = await pool.query(
    `INSERT INTO peleas (
      evento_id, peleador1_id, peleador2_id, ganador_id, metodo, ufc_stats_id, fight_url
    ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    ON CONFLICT (ufc_stats_id) WHERE ufc_stats_id IS NOT NULL
    DO UPDATE SET
      evento_id = EXCLUDED.evento_id,
      peleador1_id = EXCLUDED.peleador1_id,
      peleador2_id = EXCLUDED.peleador2_id,
      ganador_id = EXCLUDED.ganador_id,
      metodo = EXCLUDED.metodo,
      fight_url = EXCLUDED.fight_url
    RETURNING *`,
    [
      pelea.evento_id,
      pelea.peleador1_id,
      pelea.peleador2_id,
      pelea.ganador_id,
      pelea.metodo,
      pelea.ufc_stats_id,
      pelea.fight_url,
    ]
  );
  return result.rows[0];
}

export async function getAllPeleas({ page, limit, offset } = parsePagination({})) {
  const countResult = await pool.query('SELECT COUNT(*)::int AS total FROM peleas');
  const total = countResult.rows[0].total;

  const result = await pool.query(
    `SELECT p.id, e.nombre AS evento,
            p1.nombre AS peleador1, p2.nombre AS peleador2,
            pg.nombre AS ganador, p.metodo, p.youtube_video_id
     FROM peleas p
     JOIN eventos e ON p.evento_id = e.id
     JOIN peleadores p1 ON p.peleador1_id = p1.id
     JOIN peleadores p2 ON p.peleador2_id = p2.id
     LEFT JOIN peleadores pg ON p.ganador_id = pg.id
     ORDER BY e.fecha DESC NULLS LAST, p.id
     LIMIT $1 OFFSET $2`,
    [limit, offset]
  );

  return {
    data: result.rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 0,
    },
  };
}

export async function getFighterUfcStatsIdsFromRecentCompletedEvents(limit = 2) {
  const result = await pool.query(
    `SELECT DISTINCT p.ufc_stats_id
     FROM peleas pe
     JOIN eventos e ON pe.evento_id = e.id
     JOIN peleadores p ON p.id IN (pe.peleador1_id, pe.peleador2_id)
     WHERE e.estado = 'completado'
       AND p.ufc_stats_id IS NOT NULL
       AND e.id IN (
         SELECT id FROM eventos
         WHERE estado = 'completado'
         ORDER BY fecha DESC NULLS LAST
         LIMIT $1
       )`,
    [limit]
  );
  return result.rows.map((row) => row.ufc_stats_id);
}
