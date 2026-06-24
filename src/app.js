import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import pinoHttp from 'pino-http';
import { auth } from './middlewares/auth.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { notFound } from './middlewares/notFound.js';
import { logger } from './configs/logger.js';
import userRoutes from './user/index.js';
import peleadoresRoutes from './modules/peleadores/index.js';
import eventosRoutes from './modules/eventos/index.js';
import peleasRoutes from './modules/peleas/index.js';
import { healthCheck, getSyncRuns, adminAuth } from './routes/health.js';

const app = express();

const corsOrigin = process.env.CORS_ORIGIN || '*';
const corsOptions =
  corsOrigin === '*'
    ? {}
    : { origin: corsOrigin.split(',').map((o) => o.trim()) };

app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json());
app.use(pinoHttp({ logger }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'TooManyRequests', message: 'Demasiados intentos, intenta más tarde' },
});

app.get('/api/health', healthCheck);
app.get('/api/admin/sync-runs', adminAuth, getSyncRuns);

app.get('/api/perfil', auth, (req, res) => {
  res.json({ message: 'Ruta protegida', userId: req.user.id });
});

app.use('/api/users', authLimiter, userRoutes);
app.use('/api/peleadores', peleadoresRoutes);
app.use('/api/eventos', eventosRoutes);
app.use('/api/peleas', peleasRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
