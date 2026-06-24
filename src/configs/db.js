import './env.js';
import { Pool } from 'pg';
// Conexión a PostgreSQL (Configura tus datos en un archivo .env)
export const pool = new Pool({
    user: process.env.DB_USER ,
    host: process.env.DB_HOST ,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT
});
