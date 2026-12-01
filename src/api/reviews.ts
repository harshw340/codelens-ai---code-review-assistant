import { apiClient } from './axios';
import type {
  DashboardStats,
  PaginatedReviewsResponse,
  Review,
  SupportedLanguage,
} from '../types';

export const reviewsApi = {
  async create(input: {
    projectId: string;
    language: SupportedLanguage;
    code: string;
  }): Promise<Review> {
    const { data } = await apiClient.post<{ review?: Review }>('/reviews', input);
    if (!data?.review?.id) {
      throw new Error('Server did not return the generated review. Please try again.');
    }
    return data.review;
  },

  async list(params?: {
    projectId?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedReviewsResponse> {
    const { data } = await apiClient.get<PaginatedReviewsResponse>('/reviews', {
      params,
    });
    if (!Array.isArray(data?.reviews)) {
      throw new Error('Unexpected response from server while loading review history.');
    }
    return data;
  },

  async getById(id: string): Promise<Review> {
    const { data } = await apiClient.get<{ review?: Review }>(`/reviews/${id}`);
    if (!data?.review?.id) {
      throw new Error('Review report could not be loaded.');
    }
    return data.review;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/reviews/${id}`);
  },

  async dashboardStats(): Promise<DashboardStats> {
    const { data } = await apiClient.get<DashboardStats>('/dashboard/stats');
    if (typeof data?.totalProjects !== 'number') {
      throw new Error('Unexpected response from server while loading dashboard stats.');
    }
    return {
      ...data,
      recentReviews: Array.isArray(data.recentReviews) ? data.recentReviews : [],
    };
  },
};
