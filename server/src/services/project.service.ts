import type { SupportedLanguage } from '../config/env.js';
import {
  ProjectRepository,
  ReviewRepository,
  type ProjectRecord,
  type ReviewRecord,
} from '../storage/repository.js';
import { ApiError } from '../utils/ApiError.js';

export const ProjectService = {
  async list(userId: string): Promise<ProjectRecord[]> {
    return ProjectRepository.listByUser(userId);
  },

  async create(
    userId: string,
    input: {
      name: string;
      description?: string;
      defaultLanguage?: SupportedLanguage;
    }
  ): Promise<ProjectRecord> {
    return ProjectRepository.create({
      userId,
      name: input.name,
      description: input.description ?? '',
      defaultLanguage: input.defaultLanguage ?? 'javascript',
    });
  },

  async assertOwnership(projectId: string, userId: string): Promise<ProjectRecord> {
    const project = await ProjectRepository.findByIdAndUser(projectId, userId);
    if (!project) {
      throw new ApiError(404, 'Project not found');
    }
    return project;
  },

  async getDetail(
    projectId: string,
    userId: string
  ): Promise<{ project: ProjectRecord; recentReviews: ReviewRecord[] }> {
    const project = await this.assertOwnership(projectId, userId);
    const { reviews } = await ReviewRepository.listByUser({
      userId,
      projectId,
      page: 1,
      limit: 20,
    });
    return { project, recentReviews: reviews };
  },

  async update(
    projectId: string,
    userId: string,
    updates: {
      name?: string;
      description?: string;
      defaultLanguage?: SupportedLanguage;
    }
  ): Promise<ProjectRecord> {
    const updated = await ProjectRepository.updateByIdAndUser(projectId, userId, updates);
    if (!updated) {
      throw new ApiError(404, 'Project not found');
    }
    return updated;
  },

  async delete(projectId: string, userId: string): Promise<void> {
    const deleted = await ProjectRepository.deleteWithReviews(projectId, userId);
    if (!deleted) {
      throw new ApiError(404, 'Project not found');
    }
  },
};
