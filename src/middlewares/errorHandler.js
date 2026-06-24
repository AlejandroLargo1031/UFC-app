import { logger } from '../configs/logger.js';

export function errorHandler(err, req, res, _next) {
  const status = err.status || err.statusCode || 500;
  const isProduction = process.env.NODE_ENV === 'production';

  if (status >= 500) {
    logger.error({ err: err.message, stack: err.stack, path: req.path }, 'Unhandled error');
  }

  res.status(status).json({
    error: err.name || 'Error',
    message: isProduction && status >= 500 ? 'Error interno del servidor' : err.message,
    ...(isProduction ? {} : { stack: err.stack }),
  });
}
