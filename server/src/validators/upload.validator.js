import { z } from 'zod';

export const uploadBodySchema = z.object({
  toolId: z.string().min(1, 'toolId is required'),
});
