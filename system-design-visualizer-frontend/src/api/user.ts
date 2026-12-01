import { apiFetch } from './client';
import type { DiagramSummary } from './diagrams';

export interface UserProfile {
  username: string;
  email: string;
  createdAt: string;
}

export interface UserSearchResult {
  username: string;
}

export interface PublicUserProfile {
  username: string;
  createdAt: string;
  publicDiagrams: DiagramSummary[];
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

export function searchUsers(query: string, token: string): Promise<UserSearchResult[]> {
  return apiFetch<UserSearchResult[]>(`/api/users/search?q=${encodeURIComponent(query)}`, { method: 'GET' }, token);
}

export function getPublicProfile(username: string, token: string): Promise<PublicUserProfile> {
  return apiFetch<PublicUserProfile>(`/api/users/${encodeURIComponent(username)}`, { method: 'GET' }, token);
}
