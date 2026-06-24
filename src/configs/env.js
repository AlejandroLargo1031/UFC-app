import dotenv from 'dotenv';

dotenv.config();

const BASE_VARS = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];
const API_VARS = ['PORT', 'JWT_SECRET'];

function getEntryScript() {
  return process.argv[1] || '';
}

function isApiEntry() {
  const entry = getEntryScript();
  return entry.includes('server.js') || entry.includes('nodemon');
}

function validateEnv({ strict = true } = {}) {
  const required = isApiEntry() ? [...BASE_VARS, ...API_VARS] : BASE_VARS;
  const missing = required.filter((key) => !process.env[key]);
  if (strict && missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
  return missing;
}

export function loadEnv({ strict = true } = {}) {
  validateEnv({ strict });

  process.env.NODE_ENV = process.env.NODE_ENV || 'development';
  process.env.DB_PORT = process.env.DB_PORT || '5432';
  process.env.CRON_ENABLED = process.env.CRON_ENABLED ?? 'true';
  process.env.CRON_WEEKLY_SYNC = process.env.CRON_WEEKLY_SYNC || '0 9 * * 1';
  process.env.CRON_TIMEZONE = process.env.CRON_TIMEZONE || 'America/Bogota';
  process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
  process.env.CORS_ORIGIN = process.env.CORS_ORIGIN || '*';
}

loadEnv({ strict: process.env.SKIP_ENV_VALIDATION !== 'true' });
