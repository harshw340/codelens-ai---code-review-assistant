import type { Request, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { ReviewService } from '../services/review.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { listReviewsQuerySchema } from '../utils/validators.js';

export const ReviewController = {
  create: asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as AuthenticatedRequest).userId!;
    const review = await ReviewService.createReview(userId, req.body);
    res.status(201).json({ review });
  }),

  list: asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as AuthenticatedRequest).userId!;
    const parsed = listReviewsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new ApiError(
        400,
        'Validation failed',
        parsed.error.issues.map((i) => i.message)
      );
    }

    const result = await ReviewService.listReviews({
      userId,
      projectId: parsed.data.projectId,
      page: parsed.data.page,
      limit: parsed.data.limit,
    });
    res.status(200).json(result);
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as AuthenticatedRequest).userId!;
    const reviewId = String(req.params.id);
    const review = await ReviewService.getReviewById(reviewId, userId);
    res.status(200).json({ review });
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as AuthenticatedRequest).userId!;
    const reviewId = String(req.params.id);
    await ReviewService.deleteReview(reviewId, userId);
    res.status(204).send();
  }),

  dashboardStats: asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as AuthenticatedRequest).userId!;
    const stats = await ReviewService.getDashboardStats(userId);
    res.status(200).json(stats);
  }),
};
