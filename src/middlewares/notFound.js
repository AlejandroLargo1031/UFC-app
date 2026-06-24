export function notFound(req, res, next) {
  res.status(404).json({ error: 'NotFound', message: `Ruta no encontrada: ${req.method} ${req.path}` });
}
