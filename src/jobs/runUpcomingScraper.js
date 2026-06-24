import '../configs/env.js';
import { pool } from '../configs/db.js';
import { syncUpcomingEventsFromWeb } from '../modules/eventos/service.js';

try {
  console.log('Iniciando scrape de eventos próximos...');
  const { eventosGuardados, peleasGuardadas } = await syncUpcomingEventsFromWeb();
  console.log(`Finalizado: ${eventosGuardados} eventos, ${peleasGuardadas} peleas guardadas`);
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
} finally {
  await pool.end();
}
