import { apiFetch } from './client';

export interface UserProfile {
  username: string;
  email: string;
  createdAt: string;
}

export function getProfile(token: string): Promise<UserProfile> {
  return apiFetch<UserProfile>('/api/users/me', { method: 'GET' }, token);
}

export function updateUsername(username: string, token: string): Promise<UserProfile> {
  return apiFetch<UserProfile>('/api/users/me/username', {
    method: 'PATCH',
    body: JSON.stringify({ username }),
  }, token);
}