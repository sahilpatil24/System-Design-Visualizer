// Talks to the /api/diagrams endpoints. This replaces
// src/hooks/useDiagramStorage.ts, which only knew how to save/load a
// single diagram to localStorage — the backend supports many named,
// per-user diagrams, so this file's shape is a bit richer.

import { apiFetch } from './client';
import type { Node, Edge } from 'reactflow';
import type { DiagramNodeData } from '../components/DiagramNode';
import type ReviewResponse from '../components/ReviewPanel';

export interface DiagramSummary {
  id: number;
  name: string;
  updatedAt: string;
  shared?: boolean;
}

export interface DiagramPayload {
  id: number;
  name: string;
  nodes: Node<DiagramNodeData>[];
  edges: Edge[];
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface ReviewResponse {
  missing: string[];
  bottlenecks: string[];
  alternative: string;
}

//real time collaboration
export interface ShareResponse {
  shareCode: string;
}

export function enableSharing(id: number, token: string): Promise<ShareResponse> {
  return apiFetch<ShareResponse>(`/api/diagrams/${id}/share`, { method: 'POST' }, token);
}

export function disableSharing(id: number, token: string): Promise<void> {
  return apiFetch<void>(`/api/diagrams/${id}/share`, { method: 'DELETE' }, token);
}

export function joinByCode(code: string, token: string): Promise<{ diagramId: number }> {
  return apiFetch<{ diagramId: number }>('/api/diagrams/join', {
    method: 'POST',
    body: JSON.stringify({ code }),
  }, token);
}


export function reviewDiagram(id: number, token: string): Promise<ReviewResponse> {
  return apiFetch<ReviewResponse>(`/api/diagrams/${id}/review`, { method: 'POST' }, token);
}

export function listDiagrams(token: string): Promise<DiagramSummary[]> {
  return apiFetch<DiagramSummary[]>('/api/diagrams', { method: 'GET' }, token);
}

export function getDiagram(id: number, token: string): Promise<DiagramPayload> {
  return apiFetch<DiagramPayload>(`/api/diagrams/${id}`, { method: 'GET' }, token);
}

export function renameDiagram(id: number, name: string, token: string): Promise<DiagramSummary> {
  return apiFetch<DiagramSummary>(`/api/diagrams/${id}/name`, {
    method: 'PATCH',
    body: JSON.stringify({ name }),
  }, token);
}

export function createDiagram(
  name: string,
  nodes: Node<DiagramNodeData>[],
  edges: Edge[],
  token: string
): Promise<DiagramPayload> {
  return apiFetch<DiagramPayload>(
    '/api/diagrams',
    { method: 'POST', body: JSON.stringify({ name, nodes, edges }) },
    token
  );
}

export function updateDiagram(
  id: number,
  name: string,
  nodes: Node<DiagramNodeData>[],
  edges: Edge[],
  token: string,
  baseVersion?: number
): Promise<DiagramPayload> {
  return apiFetch<DiagramPayload>(
    `/api/diagrams/${id}`,
    { method: 'PUT', body: JSON.stringify({ name, nodes, edges, baseVersion }) },
    token
  );
}

export function deleteDiagram(id: number, token: string): Promise<void> {
  return apiFetch<void>(`/api/diagrams/${id}`, { method: 'DELETE' }, token);
}
