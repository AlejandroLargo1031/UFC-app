import cron from 'node-cron';
import { runWeeklySyncFromWeb } from '../modules/eventos/service.js';
import { withSyncRun } from '../modules/syncRuns/model.js';
import { logger } from '../configs/logger.js';

const CRON_ENABLED = process.env.CRON_ENABLED !== 'false';
const CRON_WEEKLY_SYNC = process.env.CRON_WEEKLY_SYNC || '0 9 * * 1';
const CRON_TIMEZONE = process.env.CRON_TIMEZONE || 'America/Bogota';

let running = false;

async function executeWeeklySync() {
  if (running) {
    logger.warn('[cron] Sincronización semanal ya en curso, omitiendo ejecución.');
    return;
  }

  running = true;
  const startedAt = new Date().toISOString();
  logger.info({ startedAt }, '[cron] Iniciando sincronización semanal');

  try {
    const result = await withSyncRun('weekly', () => runWeeklySyncFromWeb());
    const { upcoming, completed, stats, youtube } = result;
    logger.info(
      {
        upcomingEventos: upcoming.eventosGuardados,
        upcomingPeleas: upcoming.peleasGuardadas,
        completedEventos: completed.eventosGuardados,
        completedPeleas: completed.peleasGuardadas,
        statsActualizados: stats.actualizados,
        statsSinCambios: stats.sinCambios,
        youtubeActualizados: youtube?.actualizados ?? 0,
        youtubeSinVideo: youtube?.sinVideo ?? 0,
      },
      '[cron] Sincronización semanal finalizada'
    );
  } catch (error) {
    logger.error({ err: error.message }, '[cron] Error en sincronización semanal');
  } finally {
    running = false;
  }
}

export function startCronJobs() {
  if (!CRON_ENABLED) {
    logger.info('[cron] Jobs deshabilitados (CRON_ENABLED=false)');
    return;
  }

  if (!cron.validate(CRON_WEEKLY_SYNC)) {
    logger.error({ expression: CRON_WEEKLY_SYNC }, '[cron] Expresión inválida');
    return;
  }

  cron.schedule(CRON_WEEKLY_SYNC, executeWeeklySync, { timezone: CRON_TIMEZONE });
  logger.info(
    { expression: CRON_WEEKLY_SYNC, timezone: CRON_TIMEZONE },
    '[cron] Sincronización semanal programada'
  );
}
