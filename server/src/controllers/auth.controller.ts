import type { Request, Response } from 'express';
import { hasMongoUri } from '../config/env.js';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { AuthService } from '../services/auth.service.js';
import { getOrCreateDemoSession } from '../storage/seedDemo.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const AuthController = {
  register: asyncHandler(async (req: Request, res: Response) => {
    const { token, user } = await AuthService.register(req.body);
    res.status(201).json({ token, user });
  }),

  login: asyncHandler(async (req: Request, res: Response) => {
    const { token, user } = await AuthService.login(req.body);
    res.status(200).json({ token, user });
  }),

  me: asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as AuthenticatedRequest).userId!;
    const user = await AuthService.getCurrentUser(userId);
    res.status(200).json({ user });
  }),

  demo: asyncHandler(async (_req: Request, res: Response) => {
    const { token, user } = await getOrCreateDemoSession();
    res.status(200).json({ token, user });
  }),

  capabilities: asyncHandler(async (_req: Request, res: Response) => {
    res.status(200).json({
      demoEnabled: !hasMongoUri(),
    });
  }),
};
