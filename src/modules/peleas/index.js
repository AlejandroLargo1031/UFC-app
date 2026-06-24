import { Router } from 'express';
import { getPeleas } from './controller.js';

const router = Router();

router.get('/', getPeleas);

export default router;
