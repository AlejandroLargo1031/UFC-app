import { pool } from '../../configs/db.js';
import { parsePagination } from '../eventos/model.js';

export async function getAllPeleadores({ page, limit, offset } = parsePagination({})) {
  const countResult = await pool.query('SELECT COUNT(*)::int AS total FROM peleadores');
  const total = countResult.rows[0].total;

  const result = await pool.query(
    'SELECT * FROM peleadores ORDER BY nombre LIMIT $1 OFFSET $2',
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

export async function getPeleadorById(id) {
  const result = await pool.query('SELECT * FROM peleadores WHERE id = $1', [id]);
  return result.rows[0] ?? null;
}

export async function upsertPeleador(peleador) {
  const result = await pool.query(
    `INSERT INTO peleadores (
      nombre, apodo, categoria, ganadas, perdidas, empates,
      altura, alcance, estilo, ufc_stats_id, profile_url,
      imagen_url, instagram, twitter, facebook, ufc_slug, ufc_athlete_url
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
    ON CONFLICT (ufc_stats_id) WHERE ufc_stats_id IS NOT NULL
    DO UPDATE SET
      nombre = EXCLUDED.nombre,
      apodo = EXCLUDED.apodo,
      categoria = EXCLUDED.categoria,
      ganadas = EXCLUDED.ganadas,
      perdidas = EXCLUDED.perdidas,
      empates = EXCLUDED.empates,
      altura = EXCLUDED.altura,
      alcance = EXCLUDED.alcance,
      estilo = EXCLUDED.estilo,
      profile_url = EXCLUDED.profile_url,
      imagen_url = COALESCE(EXCLUDED.imagen_url, peleadores.imagen_url),
      instagram = COALESCE(EXCLUDED.instagram, peleadores.instagram),
      twitter = COALESCE(EXCLUDED.twitter, peleadores.twitter),
      facebook = COALESCE(EXCLUDED.facebook, peleadores.facebook),
      ufc_slug = COALESCE(EXCLUDED.ufc_slug, peleadores.ufc_slug),
      ufc_athlete_url = COALESCE(EXCLUDED.ufc_athlete_url, peleadores.ufc_athlete_url)
    RETURNING *`,
    [
      peleador.nombre,
      peleador.apodo,
      peleador.categoria,
      peleador.ganadas,
      peleador.perdidas,
      peleador.empates,
      peleador.altura,
      peleador.alcance,
      peleador.estilo,
      peleador.ufc_stats_id,
      peleador.profile_url,
      peleador.imagen_url ?? null,
      peleador.instagram ?? null,
      peleador.twitter ?? null,
      peleador.facebook ?? null,
      peleador.ufc_slug ?? null,
      peleador.ufc_athlete_url ?? null,
    ]
  );
  return result.rows[0];
}

export async function updatePeleadorMedia(id, media) {
  const result = await pool.query(
    `UPDATE peleadores SET
      imagen_url = COALESCE($2, imagen_url),
      instagram = COALESCE($3, instagram),
      twitter = COALESCE($4, twitter),
      facebook = COALESCE($5, facebook),
      ufc_slug = COALESCE($6, ufc_slug),
      ufc_athlete_url = COALESCE($7, ufc_athlete_url),
      apodo = COALESCE($8, apodo)
    WHERE id = $1
    RETURNING *`,
    [
      id,
      media.imagen_url,
      media.instagram,
      media.twitter,
      media.facebook,
      media.ufc_slug,
      media.ufc_athlete_url,
      media.apodo,
    ]
  );
  return result.rows[0];
}

export async function getPeleadoresSinMedia() {
  const result = await pool.query(
    `SELECT id, nombre, ganadas, perdidas, empates,
            imagen_url, instagram, twitter, facebook
     FROM peleadores
     WHERE imagen_url IS NULL OR instagram IS NULL
     ORDER BY nombre`
  );
  return result.rows;
}

export async function getByUfcStatsId(ufcStatsId) {
  const result = await pool.query(
    'SELECT * FROM peleadores WHERE ufc_stats_id = $1',
    [ufcStatsId]
  );
  return result.rows[0] ?? null;
}

export async function findIdByUfcStatsId(ufcStatsId) {
  const result = await pool.query(
    'SELECT id FROM peleadores WHERE ufc_stats_id = $1',
    [ufcStatsId]
  );
  return result.rows[0]?.id ?? null;
}

export async function ensurePeleadorByUfcStatsId(ufcStatsId, nombre) {
  const existingId = await findIdByUfcStatsId(ufcStatsId);
  if (existingId) return existingId;

  const result = await pool.query(
    `INSERT INTO peleadores (nombre, ufc_stats_id)
     VALUES ($1, $2)
     ON CONFLICT (ufc_stats_id) WHERE ufc_stats_id IS NOT NULL
     DO UPDATE SET nombre = EXCLUDED.nombre
     RETURNING id`,
    [nombre, ufcStatsId]
  );
  return result.rows[0].id;
}
