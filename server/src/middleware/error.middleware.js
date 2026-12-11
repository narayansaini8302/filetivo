import { logger } from '../utils/logger.js';
import { sendError } from '../utils/response.js';

export class AppError extends Error {
  constructor(message, statusCode = 400, code = 'BAD_REQUEST') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function notFoundHandler(req, res) {
  return sendError(res, `Route ${req.originalUrl} not found`, 404, 'NOT_FOUND');
}

export function errorHandler(err, req, res, _next) {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return sendError(res, 'File exceeds maximum allowed upload size.', 413, 'FILE_TOO_LARGE');
  }
  if (err.code === 'LIMIT_FILE_COUNT') {
    return sendError(res, 'Too many files uploaded at once.', 400, 'TOO_MANY_FILES');
  }
  if (err instanceof AppError) {
    return sendError(res, err.message, err.statusCode, err.code);
  }

  logger.error('Unhandled server error', {
    message: err.message,
    path: req.originalUrl,
    method: req.method,
  });

  return sendError(
    res,
    process.env.NODE_ENV === 'production' ? 'An unexpected error occurred.' : err.message,
    err.statusCode || 500,
    'INTERNAL_ERROR'
  );
}
