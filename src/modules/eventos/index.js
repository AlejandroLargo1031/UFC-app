import { Router } from 'express';
import { getEventos, getUpcoming, getCompleted, getById } from './controller.js';

const router = Router();

router.get('/upcoming', getUpcoming);
router.get('/completed', getCompleted);
router.get('/:id', getById);
router.get('/', getEventos);

export default router;
