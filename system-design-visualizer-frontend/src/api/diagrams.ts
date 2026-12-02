// Talks to the /api/diagrams endpoints. This replaces
// src/hooks/useDiagramStorage.ts, which only knew how to save/load a
// single diagram to localStorage — the backend supports many named,
// per-user diagrams, so this file's shape is a bit richer.

import { apiFetch } from './client';
import type { Node, Edge } from 'reactflow';
import type { DiagramNodeData } from '../components/DiagramNode';

export interface DiagramSummary {
  id: number;
  name: string;
  updatedAt: string;
  shared?: boolean;
  isPublic?: boolean;
  isOwner?: boolean;
  previewNodes?: DiagramPreviewNode[];
  previewEdges?: DiagramPreviewEdge[];
}

export interface DiagramPreviewNode {
  id: string;
  label: string;
  componentType: string;
  x: number;
  y: number;
}

export interface DiagramPreviewEdge {
  source: string;
  target: string;
  label: string;
}

export interface DiagramPayload {
  id: number;
  name: string;
  nodes: Node<DiagramNodeData>[];
  edges: Edge[];
  createdAt: string;
  updatedAt: string;
  version: number;
  isPublic: boolean;
  isOwner: boolean;
}

export interface DiagramVersion {
  version: number;
  savedAt: string;
  name: string;
  nodes: Node<DiagramNodeData>[];
  edges: Edge[];
  current: boolean;
}

export interface ReviewResponse {
  missing: string[];
  bottlenecks: string[];
  alternative: string;
  cached: boolean;
  reviewedAt: string;
  contentKey: string;
  findings: ReviewFinding[];
  strengths: string[];
  summary: string;
  deterministicOnly: boolean;
}

export interface ReviewCitation {
  cardId: string;
  title: string;
}

export interface ReviewFinding {
  ruleId: string;
  severity: 'high' | 'medium' | 'low';
  title: string;
  nodeIds: string[];
  evidence: string;
  recommendation: string;
  source: 'deterministic' | 'retrieved';
  citations: ReviewCitation[];
}

export interface KnowledgeCard {
  cardId: string;
  title: string;
  topic: string;
  body: string;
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

export function setDiagramVisibility(id: number, isPublic: boolean, token: string): Promise<DiagramPayload> {
  return apiFetch<DiagramPayload>(`/api/diagrams/${id}/visibility`, {
    method: 'PATCH',
    body: JSON.stringify({ isPublic }),
  }, token);
}

export function listPublicDiagrams(query: string): Promise<DiagramSummary[]> {
  return apiFetch<DiagramSummary[]>(`/api/public/diagrams?q=${encodeURIComponent(query)}`);
}

export function getPublicDiagram(id: number): Promise<DiagramPayload> {
  return apiFetch<DiagramPayload>(`/api/public/diagrams/${id}`);
}

export function getDiagramVersions(id: number, token: string): Promise<DiagramVersion[]> {
  return apiFetch<DiagramVersion[]>(`/api/diagrams/${id}/versions`, { method: 'GET' }, token);
}

export function restoreDiagramVersion(id: number, version: number, token: string): Promise<DiagramPayload> {
  return apiFetch<DiagramPayload>(`/api/diagrams/${id}/versions/${version}/restore`, { method: 'POST' }, token);
}

export function joinByCode(code: string, token: string): Promise<{ diagramId: number }> {
  return apiFetch<{ diagramId: number }>('/api/diagrams/join', {
    method: 'POST',
    body: JSON.stringify({ code }),
  }, token);
}


export async function getDiagramReview(id: number, token: string): Promise<ReviewResponse | null> {
  const result = await apiFetch<ReviewResponse | undefined>(`/api/diagrams/${id}/review`, { method: 'GET' }, token);
  return result ?? null;
}

export function reviewDiagram(id: number, token: string, force = false): Promise<ReviewResponse> {
  return apiFetch<ReviewResponse>(`/api/diagrams/${id}/review${force ? '?force=true' : ''}`, { method: 'POST' }, token);
}

export function getKnowledgeCard(cardId: string, token: string): Promise<KnowledgeCard> {
  return apiFetch<KnowledgeCard>(`/api/knowledge/cards/${encodeURIComponent(cardId)}`, { method: 'GET' }, token);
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
