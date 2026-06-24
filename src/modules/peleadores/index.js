import { Router } from 'express';
import { getPeleadores, getById } from './controller.js';

const router = Router();

router.get('/:id', getById);
router.get('/', getPeleadores);

export default router;
