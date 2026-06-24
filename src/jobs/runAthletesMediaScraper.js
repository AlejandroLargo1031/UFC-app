import '../configs/env.js';
import { pool } from '../configs/db.js';
import { syncPeleadoresMedia } from '../modules/peleadores/service.js';

try {
  console.log('Iniciando scrape de imágenes y redes sociales...');
  const result = await syncPeleadoresMedia({ onlyMissing: true });

  console.log('\nResumen:');
  console.log(`  Revisados en BD: ${result.revisados}`);
  console.log(`  Actualizados: ${result.actualizados}`);
  console.log(`  Sin coincidencia: ${result.sinCoincidencia}`);
  console.log(`  Sin cambios: ${result.sinCambios}`);
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
} finally {
  await pool.end();
}
