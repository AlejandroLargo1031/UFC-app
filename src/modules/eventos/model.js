import { pool } from '../../configs/db.js';

function parsePagination(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

function paginatedResult(rows, total, page, limit) {
  return {
    data: rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 0,
    },
  };
}

export async function getAllEventos({ page, limit, offset } = parsePagination({})) {
  const countResult = await pool.query('SELECT COUNT(*)::int AS total FROM eventos');
  const total = countResult.rows[0].total;

  const result = await pool.query(
    'SELECT * FROM eventos ORDER BY fecha DESC NULLS LAST LIMIT $1 OFFSET $2',
    [limit, offset]
  );
  return paginatedResult(result.rows, total, page, limit);
}

export async function getUpcomingEventos() {
  const result = await pool.query(
    `SELECT * FROM eventos WHERE estado = 'proximo' ORDER BY fecha ASC NULLS LAST`
  );
  return result.rows;
}

export async function getUpcomingEventosWithFights() {
  const eventos = await getUpcomingEventos();
  if (!eventos.length) return [];

  const eventoIds = eventos.map((e) => e.id);
  const peleasResult = await pool.query(
    `SELECT p.id, p.evento_id, p.metodo,
            p1.id AS peleador1_id, p1.nombre AS peleador1_nombre, p1.imagen_url AS peleador1_imagen,
            p2.id AS peleador2_id, p2.nombre AS peleador2_nombre, p2.imagen_url AS peleador2_imagen
     FROM peleas p
     JOIN peleadores p1 ON p.peleador1_id = p1.id
     JOIN peleadores p2 ON p.peleador2_id = p2.id
     WHERE p.evento_id = ANY($1)
     ORDER BY p.id`,
    [eventoIds]
  );

  const peleasByEvento = new Map();
  for (const pelea of peleasResult.rows) {
    if (!peleasByEvento.has(pelea.evento_id)) peleasByEvento.set(pelea.evento_id, []);
    peleasByEvento.get(pelea.evento_id).push({
      id: pelea.id,
      metodo: pelea.metodo,
      peleador1: {
        id: pelea.peleador1_id,
        nombre: pelea.peleador1_nombre,
        imagen_url: pelea.peleador1_imagen,
      },
      peleador2: {
        id: pelea.peleador2_id,
        nombre: pelea.peleador2_nombre,
        imagen_url: pelea.peleador2_imagen,
      },
    });
  }

  return eventos.map((evento) => ({
    ...evento,
    peleas: peleasByEvento.get(evento.id) ?? [],
    mainEvent: peleasByEvento.get(evento.id)?.[0] ?? null,
  }));
}

export async function getCompletedEventos({ page, limit, offset } = parsePagination({})) {
  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total FROM eventos WHERE estado = 'completado'`
  );
  const total = countResult.rows[0].total;

  const result = await pool.query(
    `SELECT * FROM eventos WHERE estado = 'completado' ORDER BY fecha DESC NULLS LAST LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  return paginatedResult(result.rows, total, page, limit);
}

export async function getEventoByIdWithFights(id) {
  const eventoResult = await pool.query('SELECT * FROM eventos WHERE id = $1', [id]);
  const evento = eventoResult.rows[0];
  if (!evento) return null;

  const peleasResult = await pool.query(
    `SELECT p.id, p.metodo, p.youtube_video_id, p.fight_url,
            p1.id AS peleador1_id, p1.nombre AS peleador1_nombre, p1.imagen_url AS peleador1_imagen,
            p2.id AS peleador2_id, p2.nombre AS peleador2_nombre, p2.imagen_url AS peleador2_imagen,
            pg.id AS ganador_id, pg.nombre AS ganador_nombre
     FROM peleas p
     JOIN peleadores p1 ON p.peleador1_id = p1.id
     JOIN peleadores p2 ON p.peleador2_id = p2.id
     LEFT JOIN peleadores pg ON p.ganador_id = pg.id
     WHERE p.evento_id = $1
     ORDER BY p.id`,
    [id]
  );

  return {
    ...evento,
    peleas: peleasResult.rows.map((p) => ({
      id: p.id,
      metodo: p.metodo,
      youtube_video_id: p.youtube_video_id,
      fight_url: p.fight_url,
      peleador1: {
        id: p.peleador1_id,
        nombre: p.peleador1_nombre,
        imagen_url: p.peleador1_imagen,
      },
      peleador2: {
        id: p.peleador2_id,
        nombre: p.peleador2_nombre,
        imagen_url: p.peleador2_imagen,
      },
      ganador: p.ganador_id
        ? { id: p.ganador_id, nombre: p.ganador_nombre }
        : null,
    })),
  };
}

export async function getRecentCompletedEventos(limit = 10) {
  const result = await pool.query(
    `SELECT * FROM eventos
     WHERE estado = 'completado'
     ORDER BY fecha DESC NULLS LAST
     LIMIT $1`,
    [limit]
  );
  return result.rows;
}

export async function upsertEvento(evento) {
  const result = await pool.query(
    `INSERT INTO eventos (nombre, fecha, lugar, ufc_stats_id, event_url, estado)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (ufc_stats_id) WHERE ufc_stats_id IS NOT NULL
     DO UPDATE SET
       nombre = EXCLUDED.nombre,
       fecha = EXCLUDED.fecha,
       lugar = EXCLUDED.lugar,
       event_url = EXCLUDED.event_url,
       estado = EXCLUDED.estado
     RETURNING *`,
    [
      evento.nombre,
      evento.fecha,
      evento.lugar,
      evento.ufc_stats_id,
      evento.event_url,
      evento.estado ?? 'completado',
    ]
  );
  return result.rows[0];
}

export async function updateYoutubeVideoId(eventoId, youtubeVideoId) {
  const result = await pool.query(
    `UPDATE eventos SET youtube_video_id = $2 WHERE id = $1 RETURNING *`,
    [eventoId, youtubeVideoId]
  );
  return result.rows[0];
}

export async function existsByUfcStatsId(ufcStatsId) {
  const result = await pool.query(
    'SELECT id FROM eventos WHERE ufc_stats_id = $1',
    [ufcStatsId]
  );
  return result.rows.length > 0;
}

export { parsePagination };
