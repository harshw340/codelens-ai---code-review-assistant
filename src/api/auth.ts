import { apiClient } from './axios';
import type { User } from '../types';

export interface AuthPayload {
  token: string;
  user: User;
}

export const authApi = {
  async capabilities(): Promise<{ demoEnabled: boolean }> {
    const { data } = await apiClient.get<{ demoEnabled: boolean }>('/auth/capabilities');
    return data;
  },

  async register(input: { name: string; email: string; password: string }): Promise<AuthPayload> {
    const { data } = await apiClient.post<Partial<AuthPayload>>('/auth/register', input);
    if (!data?.token || !data?.user?.id) {
      throw new Error('Unexpected authentication response from server.');
    }
    return data as AuthPayload;
  },

  async login(input: { email: string; password: string }): Promise<AuthPayload> {
    const { data } = await apiClient.post<Partial<AuthPayload>>('/auth/login', input);
    if (!data?.token || !data?.user?.id) {
      throw new Error('Unexpected authentication response from server.');
    }
    return data as AuthPayload;
  },

  async demo(): Promise<AuthPayload> {
    const { data } = await apiClient.post<Partial<AuthPayload>>('/auth/demo');
    if (!data?.token || !data?.user?.id) {
      throw new Error('Unexpected demo workspace response from server.');
    }
    return data as AuthPayload;
  },

  async me(): Promise<{ user: User }> {
    const { data } = await apiClient.get<{ user: User }>('/auth/me');
    return data;
  },
};
