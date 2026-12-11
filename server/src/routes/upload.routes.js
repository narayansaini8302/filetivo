import { Router } from 'express';
import { handleUpload } from '../controllers/upload.controller.js';
import { uploadMiddleware } from '../middleware/upload.middleware.js';
import { conversionLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

router.post('/', conversionLimiter, uploadMiddleware.array('files', 20), handleUpload);

export default router;
