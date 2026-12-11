import { Router } from 'express';
import { getTool, listTools } from '../controllers/tools.controller.js';

const router = Router();

router.get('/', listTools);
router.get('/:toolId', getTool);

export default router;
