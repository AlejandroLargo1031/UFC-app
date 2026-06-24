export function adminAuth(req, res, next) {
  const token = process.env.ADMIN_TOKEN;
  if (!token) {
    return res.status(503).json({ error: 'NotConfigured', message: 'ADMIN_TOKEN no configurado' });
  }

  const header = req.headers.authorization;
  const provided = header?.startsWith('Bearer ') ? header.slice(7) : req.headers['x-admin-token'];

  if (provided !== token) {
    return res.status(401).json({ error: 'Unauthorized', message: 'Token de admin inválido' });
  }

  next();
}
