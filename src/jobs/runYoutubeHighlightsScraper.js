import '../configs/env.js';
import { pool } from '../configs/db.js';
import { syncYoutubeHighlightsForRecentEvents } from '../modules/eventos/service.js';
import { withSyncRun } from '../modules/syncRuns/model.js';
import { logger } from '../configs/logger.js';

try {
  logger.info('Iniciando extracción de highlights de YouTube (@UFC)...');
  const result = await withSyncRun('youtube', () => syncYoutubeHighlightsForRecentEvents(10));

  logger.info({
    carteleras: result.detalles.length,
    videosRevisados: result.videosRevisados,
    actualizados: result.actualizados,
    sinVideo: result.sinVideo,
    sinCambios: result.sinCambios,
  }, 'Highlights de YouTube completados');
} catch (error) {
  logger.error({ err: error.message }, 'Error en scrape de YouTube');
  process.exit(1);
} finally {
  await pool.end();
}
