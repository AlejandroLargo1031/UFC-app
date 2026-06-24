import '../configs/env.js';
import { pool } from '../configs/db.js';
import { syncNewEventsFromWeb } from '../modules/eventos/service.js';

try {
  console.log('Iniciando scrape incremental de eventos y peleas...');
  const { eventosGuardados, peleasGuardadas } = await syncNewEventsFromWeb();
  console.log(`Finalizado: ${eventosGuardados} eventos nuevos, ${peleasGuardadas} peleas guardadas`);
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
} finally {
  await pool.end();
}
