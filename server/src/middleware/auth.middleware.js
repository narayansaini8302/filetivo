import jwt from 'jsonwebtoken';
import { env } from '../config/environment.js';
import { sendError } from '../utils/response.js';

export function optionalAuth(req, _res, next) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice(7);
    try {
      req.user = jwt.verify(token, env.JWT_SECRET);
    } catch {
      req.user = null;
    }
  }
  return next();
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return sendError(res, 'Authentication required.', 401, 'UNAUTHORIZED');
  }
  const token = header.slice(7);
  try {
    req.user = jwt.verify(token, env.JWT_SECRET);
    return next();
  } catch {
    return sendError(res, 'Invalid or expired authentication token.', 401, 'INVALID_TOKEN');
  }
}
