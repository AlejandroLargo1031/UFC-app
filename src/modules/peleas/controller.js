import * as peleaService from './service.js';
import { asyncHandler } from '../../middlewares/asyncHandler.js';

export const getPeleas = asyncHandler(async (req, res) => {
  const peleas = await peleaService.getPeleas(req.query);
  res.json(peleas);
});
