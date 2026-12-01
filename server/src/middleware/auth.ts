import type { Request } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export interface AuthenticatedRequest extends Request {
  userId?: string;
}

interface JwtPayload {
  sub?: string;
}

export const authMiddleware = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;

  if (!token) {
    throw new ApiError(401, 'Not authenticated');
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    if (!payload.sub || typeof payload.sub !== 'string') {
      throw new ApiError(401, 'Invalid authentication token');
    }
    (req as AuthenticatedRequest).userId = payload.sub;
    next();
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    throw new ApiError(401, 'Invalid or expired authentication token');
  }
});
