// This file holds a few "starter diagrams" — pre-built layouts for classic
// system design problems. When the user picks one from the Template Gallery,
// we load these nodes/edges straight onto the canvas instead of making them
// start from a blank page.

// A lightweight description of one node in a template. We keep this simpler
// than react-flow's own Node type and convert it in App.tsx — that way this
// file stays easy to read and edit even if you don't know react-flow yet.
export interface TemplateNode {
  id: string;
  type: string; // must match a `type` from componentTypes.ts
  label: string;
  x: number;
  y: number;
}

export interface TemplateEdge {
  source: string; // id of the TemplateNode this edge starts at
  target: string; // id of the TemplateNode this edge ends at
  label?: string; // optional text shown on the connecting line, e.g. "writes"
}

export interface Template {
  id: string;
  name: string;
  description: string;
  nodes: TemplateNode[];
  edges: TemplateEdge[];
}

export const TEMPLATES: Template[] = [
  {
    id: 'url-shortener',
    name: 'URL shortener',
    description: 'The classic system design starter — a good first template.',
    nodes: [
      { id: 't1', type: 'client', label: 'Client', x: 40, y: 150 },
      { id: 't2', type: 'loadbalancer', label: 'Load balancer', x: 260, y: 150 },
      { id: 't3', type: 'server', label: 'App server', x: 480, y: 60 },
      { id: 't4', type: 'cache', label: 'Cache', x: 480, y: 240 },
      { id: 't5', type: 'database', label: 'Database', x: 700, y: 150 },
    ],
    edges: [
      { source: 't1', target: 't2' },
      { source: 't2', target: 't3' },
      { source: 't3', target: 't4', label: 'check cache' },
      { source: 't3', target: 't5', label: 'read / write' },
    ],
  },
  {
    id: 'chat-app',
    name: 'Chat application',
    description: 'Real-time messaging with a queue decoupling delivery.',
    nodes: [
      { id: 'c1', type: 'client', label: 'Client', x: 40, y: 150 },
      { id: 'c2', type: 'gateway', label: 'API gateway', x: 260, y: 150 },
      { id: 'c3', type: 'server', label: 'Chat server', x: 480, y: 150 },
      { id: 'c4', type: 'queue', label: 'Message queue', x: 700, y: 60 },
      { id: 'c5', type: 'database', label: 'Message store', x: 700, y: 240 },
    ],
    edges: [
      { source: 'c1', target: 'c2' },
      { source: 'c2', target: 'c3' },
      { source: 'c3', target: 'c4', label: 'publish' },
      { source: 'c3', target: 'c5', label: 'persist' },
    ],
  },
  {
    id: 'rate-limiter',
    name: 'Rate limiter',
    description: 'Where a rate limiter sits in a typical request path.',
    nodes: [
      { id: 'r1', type: 'client', label: 'Client', x: 40, y: 150 },
      { id: 'r2', type: 'gateway', label: 'API gateway', x: 260, y: 150 },
      { id: 'r3', type: 'cache', label: 'Rate limit store', x: 260, y: 320 },
      { id: 'r4', type: 'server', label: 'App server', x: 480, y: 150 },
    ],
    edges: [
      { source: 'r1', target: 'r2' },
      { source: 'r2', target: 'r3', label: 'check / increment' },
      { source: 'r2', target: 'r4', label: 'if allowed' },
    ],
  },
];
