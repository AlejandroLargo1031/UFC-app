import '../configs/env.js';
import { pool } from '../configs/db.js';
import { runWeeklySyncFromWeb } from '../modules/eventos/service.js';
import { withSyncRun } from '../modules/syncRuns/model.js';
import { logger } from '../configs/logger.js';

try {
  logger.info('Iniciando sincronización semanal manual...');
  const result = await withSyncRun('weekly-manual', () => runWeeklySyncFromWeb());
  const { upcoming, completed, stats, youtube } = result;

  logger.info({
    upcomingEventos: upcoming.eventosGuardados,
    upcomingPeleas: upcoming.peleasGuardadas,
    completedEventos: completed.eventosGuardados,
    completedPeleas: completed.peleasGuardadas,
    statsActualizados: stats.actualizados,
    statsSinCambios: stats.sinCambios,
    youtubeActualizados: youtube?.actualizados ?? 0,
    youtubeSinVideo: youtube?.sinVideo ?? 0,
  }, 'Sincronización semanal completada');
} catch (error) {
  logger.error({ err: error.message }, 'Error en sincronización semanal');
  process.exit(1);
} finally {
  await pool.end();
}
