// This file is our "catalog" of system design building blocks.
// Every draggable component in the sidebar, and every node you place on the
// canvas, is described by one of these objects. If you want to add a new
// component type later (e.g. "Message broker"), you only need to add one
// entry here — the palette and the canvas both read from this list.

import type { LucideIcon } from 'lucide-react';
import {
  Monitor,
  Shuffle,
  Server,
  Database,
  Zap,
  Layers,
  Globe,
  DoorOpen,
} from 'lucide-react';

// TypeScript "type" describing the shape of one catalog entry.
// Think of this as a contract: every component below must have all these fields.
export interface ComponentType {
  type: string; // unique id, e.g. "server" — used internally, never shown to the user
  label: string; // human-readable name shown in the UI, e.g. "Server"
  icon: LucideIcon; // the icon component to render next to the label
  color: string; // hex color used for the icon and node border
  category: 'edge' | 'compute' | 'data'; // rough grouping, used for the palette section headers
  defaultCapacity: number | null; // rough req/s this component can handle, used by the capacity calculator (null = not a throughput bottleneck, e.g. a client)
}

// The actual catalog. Exported so other files can import and reuse it.
export const COMPONENT_TYPES: ComponentType[] = [
  { type: 'client', label: 'Client', icon: Monitor, color: '#5F5E5A', category: 'edge', defaultCapacity: null },
  { type: 'cdn', label: 'CDN', icon: Globe, color: '#0F6E56', category: 'edge', defaultCapacity: 50000 },
  { type: 'gateway', label: 'API gateway', icon: DoorOpen, color: '#185FA5', category: 'edge', defaultCapacity: 15000 },
  { type: 'loadbalancer', label: 'Load balancer', icon: Shuffle, color: '#185FA5', category: 'compute', defaultCapacity: null },
  { type: 'server', label: 'Server', icon: Server, color: '#185FA5', category: 'compute', defaultCapacity: 5000 },
  { type: 'queue', label: 'Queue', icon: Layers, color: '#993C1D', category: 'compute', defaultCapacity: 10000 },
  { type: 'cache', label: 'Cache', icon: Zap, color: '#854F0B', category: 'data', defaultCapacity: 20000 },
  { type: 'database', label: 'Database', icon: Database, color: '#0F6E56', category: 'data', defaultCapacity: 8000 },
];

// Small helper so other files can look up a component's definition by its
// type id without repeating the same `.find(...)` everywhere.
export function getComponentType(type: string): ComponentType | undefined {
  return COMPONENT_TYPES.find((c) => c.type === type);
}
