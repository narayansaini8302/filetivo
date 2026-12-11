import { z } from 'zod';
import { sendError } from '../utils/response.js';

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeObject(value) {
  if (Array.isArray(value)) {
    return value.map(sanitizeObject);
  }
  if (value && typeof value === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(value)) {
      if (DANGEROUS_KEYS.has(k) || k.startsWith('$') || k.includes('.')) {
        continue;
      }
      clean[k] = sanitizeObject(v);
    }
    return clean;
  }
  return value;
}

/**
 * Strips prototype-pollution keys and MongoDB $-operator keys from req.body and req.query.
 */
export function sanitizeRequestInputs(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeObject(req.query);
  }
  return next();
}

const uuidSchema = z.string().uuid();

/**
 * Validates that a route parameter (e.g. fileId or jobId) is a strict UUID v4.
 */
export function validateUuidParam(paramName) {
  return (req, res, next) => {
    const val = req.params[paramName];
    if (!uuidSchema.safeParse(val).success) {
      return sendError(res, `Invalid ${paramName} format.`, 400, 'INVALID_ID');
    }
    return next();
  };
}
