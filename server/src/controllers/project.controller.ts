import type { Request, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { ProjectService } from '../services/project.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const ProjectController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as AuthenticatedRequest).userId!;
    const projects = await ProjectService.list(userId);
    res.status(200).json({ projects });
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as AuthenticatedRequest).userId!;
    const project = await ProjectService.create(userId, req.body);
    res.status(201).json({ project });
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as AuthenticatedRequest).userId!;
    const projectId = String(req.params.id);
    const data = await ProjectService.getDetail(projectId, userId);
    res.status(200).json(data);
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as AuthenticatedRequest).userId!;
    const projectId = String(req.params.id);
    const project = await ProjectService.update(projectId, userId, req.body);
    res.status(200).json({ project });
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as AuthenticatedRequest).userId!;
    const projectId = String(req.params.id);
    await ProjectService.delete(projectId, userId);
    res.status(204).send();
  }),
};
