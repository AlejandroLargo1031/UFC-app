import * as eventoService from './service.js';
import { asyncHandler } from '../../middlewares/asyncHandler.js';

export const getEventos = asyncHandler(async (req, res) => {
  const eventos = await eventoService.getEventos(req.query);
  res.json(eventos);
});

export const getUpcoming = asyncHandler(async (req, res) => {
  const eventos = await eventoService.getEventosUpcoming();
  res.json(eventos);
});

export const getCompleted = asyncHandler(async (req, res) => {
  const eventos = await eventoService.getEventosCompleted(req.query);
  res.json(eventos);
});

export const getById = asyncHandler(async (req, res) => {
  const evento = await eventoService.getEventoById(req.params.id);
  if (!evento) {
    return res.status(404).json({ error: 'NotFound', message: 'Evento no encontrado' });
  }
  res.json(evento);
});
