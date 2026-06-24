import './configs/env.js';
import { startCronJobs } from './jobs/cron.js';
import { logger } from './configs/logger.js';

logger.info('Worker iniciado');
startCronJobs();

process.on('SIGTERM', () => {
  logger.info('Worker recibió SIGTERM, cerrando...');
  process.exit(0);
});
