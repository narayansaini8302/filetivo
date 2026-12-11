import { Router } from 'express';
import { createConversionJob, getConversionStatus } from '../controllers/conversion.controller.js';
import { downloadFile } from '../controllers/download.controller.js';
import { validateBody } from '../middleware/validation.middleware.js';
import { createConversionSchema } from '../validators/conversion.validator.js';
import { optionalAuth } from '../middleware/auth.middleware.js';
import { conversionLimiter } from '../middleware/rateLimit.middleware.js';
import { validateUuidParam } from '../middleware/security.middleware.js';

const router = Router();

router.post('/convert', conversionLimiter, optionalAuth, validateBody(createConversionSchema), createConversionJob);
router.get('/jobs/:jobId', validateUuidParam('jobId'), getConversionStatus);
router.get('/download/:fileId', validateUuidParam('fileId'), downloadFile);

export default router;
