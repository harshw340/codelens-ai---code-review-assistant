import { apiClient } from './axios';
import type { Project, Review, SupportedLanguage } from '../types';

export const projectsApi = {
  async list(): Promise<Project[]> {
    const { data } = await apiClient.get<{ projects?: Project[] }>('/projects');
    if (!Array.isArray(data?.projects)) {
      throw new Error('Unexpected response from server while loading projects.');
    }
    return data.projects;
  },

  async create(input: {
    name: string;
    description?: string;
    defaultLanguage: SupportedLanguage;
  }): Promise<Project> {
    const { data } = await apiClient.post<{ project?: Project }>('/projects', input);
    if (!data?.project?.id) {
      throw new Error('Server did not return the created project. Please try again.');
    }
    return data.project;
  },

  async getById(id: string): Promise<{ project: Project; recentReviews: Review[] }> {
    const { data } = await apiClient.get<{ project?: Project; recentReviews?: Review[] }>(
      `/projects/${id}`
    );
    if (!data?.project?.id) {
      throw new Error('Project details could not be loaded.');
    }
    return {
      project: data.project,
      recentReviews: Array.isArray(data.recentReviews) ? data.recentReviews : [],
    };
  },

  async update(
    id: string,
    input: {
      name?: string;
      description?: string;
      defaultLanguage?: SupportedLanguage;
    }
  ): Promise<Project> {
    const { data } = await apiClient.put<{ project?: Project }>(`/projects/${id}`, input);
    if (!data?.project?.id) {
      throw new Error('Server did not return the updated project.');
    }
    return data.project;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/projects/${id}`);
  },
};
