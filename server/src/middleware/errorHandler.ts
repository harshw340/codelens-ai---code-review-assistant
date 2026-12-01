import type { ErrorRequestHandler } from 'express';
import { ApiError } from '../utils/ApiError.js';

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ApiError) {
    res.status(err.status).json({
      success: false,
      message: err.message,
      ...(err.errors && err.errors.length > 0 ? { errors: err.errors } : {}),
    });
    return;
  }

  // MongoDB / Mongoose duplicate key error -> 409 Conflict
  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: number }).code === 11000
  ) {
    res.status(409).json({
      success: false,
      message: 'Email is already registered',
    });
    return;
  }

  // Mongoose invalid ObjectId CastError -> 404 Not Found
  if (
    typeof err === 'object' &&
    err !== null &&
    'name' in err &&
    (err as { name?: string }).name === 'CastError'
  ) {
    res.status(404).json({
      success: false,
      message: 'Resource not found',
    });
    return;
  }

  // JWT verification errors -> 401 Unauthorized
  if (
    typeof err === 'object' &&
    err !== null &&
    'name' in err &&
    ((err as { name?: string }).name === 'JsonWebTokenError' ||
      (err as { name?: string }).name === 'TokenExpiredError')
  ) {
    res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token',
    });
    return;
  }

  // Malformed JSON request body -> 400 Bad Request
  if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
    res.status(400).json({
      success: false,
      message: 'Invalid JSON request payload',
    });
    return;
  }

  console.error('[Server Error]', err);
  res.status(500).json({
    success: false,
    message: 'An unexpected server error occurred. Please try again.',
  });
};
