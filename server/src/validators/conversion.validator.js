import { z } from 'zod';

export const createConversionSchema = z.object({
  toolId: z.string().min(1, 'toolId is required'),
  fileIds: z.array(z.string().uuid('Invalid fileId format')).min(1, 'At least one fileId is required').max(20),
  options: z.record(z.any()).optional().default({}),
});
