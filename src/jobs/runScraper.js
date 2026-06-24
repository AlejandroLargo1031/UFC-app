import '../configs/env.js';
import { pool } from '../configs/db.js';
import { scrapeAllFighters } from '../scrapers/ufcStats.scraper.js';
import { syncPeleadores } from '../modules/peleadores/service.js';

try {
  console.log('Iniciando scrape de peleadores...');
  const fighters = await scrapeAllFighters();
  console.log(`Total scrapeados: ${fighters.length}`);

  const guardados = await syncPeleadores(fighters);
  console.log(`Guardados en BD: ${guardados}`);
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
} finally {
  await pool.end();
}
