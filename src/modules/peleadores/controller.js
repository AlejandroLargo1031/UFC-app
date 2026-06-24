import * as peleadorService from './service.js';
import { asyncHandler } from '../../middlewares/asyncHandler.js';

export const getPeleadores = asyncHandler(async (req, res) => {
  const peleadores = await peleadorService.getPeleadores(req.query);
  res.json(peleadores);
});

export const getById = asyncHandler(async (req, res) => {
  const peleador = await peleadorService.getPeleadorById(req.params.id);
  if (!peleador) {
    return res.status(404).json({ error: 'NotFound', message: 'Peleador no encontrado' });
  }
  res.json(peleador);
});
