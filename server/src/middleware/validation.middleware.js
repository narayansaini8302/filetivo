import { sendError } from '../utils/response.js';

export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return sendError(
        res,
        result.error.errors.map((e) => `${e.path.join('.') || 'body'}: ${e.message}`).join('; '),
        400,
        'VALIDATION_ERROR'
      );
    }
    req.validatedBody = result.data;
    return next();
  };
}
