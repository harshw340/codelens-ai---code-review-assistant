import type { SupportedLanguage } from '../config/env.js';
import { ReviewRepository, type ReviewRecord } from '../storage/repository.js';
import { ApiError } from '../utils/ApiError.js';
import { GeminiService } from './gemini.service.js';
import { ProjectService } from './project.service.js';

export const ReviewService = {
  async createReview(
    userId: string,
    input: {
      projectId: string;
      language: SupportedLanguage;
      code: string;
    }
  ): Promise<ReviewRecord> {
    const project = await ProjectService.assertOwnership(input.projectId, userId);

    const { result, model } = await GeminiService.reviewCode(input.code, input.language);

    const saved = await ReviewRepository.create({
      userId,
      projectId: project.id,
      projectName: project.name,
      language: input.language,
      originalCode: input.code,
      score: result.score,
      explanation: result.explanation,
      readabilityIssues: result.readabilityIssues,
      performanceSuggestions: result.performanceSuggestions,
      bestPractices: result.bestPractices,
      optimizedCode: result.optimizedCode,
      model,
    });

    return saved;
  },

  async listReviews(params: {
    userId: string;
    projectId?: string;
    page: number;
    limit: number;
  }): Promise<{ reviews: ReviewRecord[]; total: number; page: number; totalPages: number }> {
    if (params.projectId) {
      await ProjectService.assertOwnership(params.projectId, params.userId);
    }
    return ReviewRepository.listByUser(params);
  },

  async getReviewById(reviewId: string, userId: string): Promise<ReviewRecord> {
    const review = await ReviewRepository.findByIdAndUser(reviewId, userId);
    if (!review) {
      throw new ApiError(404, 'Review not found');
    }
    return review;
  },

  async deleteReview(reviewId: string, userId: string): Promise<void> {
    const deleted = await ReviewRepository.deleteByIdAndUser(reviewId, userId);
    if (!deleted) {
      throw new ApiError(404, 'Review not found');
    }
  },

  async getDashboardStats(userId: string) {
    return ReviewRepository.getDashboardStats(userId);
  },
};
