// This is a "custom node" for react-flow. React-flow lets you swap out the
// plain default boxes it draws for your own component — this is ours.
// Every node on the canvas (Client, Server, Database, etc.) is rendered by
// this single component; which icon/color/label it shows depends on the
// `data` react-flow passes in, which we set when we create the node.

import { Handle, Position, type NodeProps } from 'reactflow';
import { getComponentType } from '../data/componentTypes';

// The shape of the custom data we attach to each node. react-flow's own
// Node<T> type is generic over this — see App.tsx where nodes are created.
export interface DiagramNodeData {
  label: string;
  componentType: string; // matches `type` in componentTypes.ts, e.g. "server"
}

export default function DiagramNode({ data, selected }: NodeProps<DiagramNodeData>) {
  const def = getComponentType(data.componentType);
  if (!def) return null; // safety fallback if componentType is somehow unknown
  const Icon = def.icon;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 7,
        padding: '8px 12px',
        background: '#fff',
        border: `1.5px solid ${selected ? def.color : '#D3D1C7'}`,
        borderRadius: 8,
        boxShadow: selected ? `0 0 0 3px ${def.color}22` : 'none',
        minWidth: 120,
        fontFamily: 'Inter, -apple-system, sans-serif',
      }}
    >
      {/* Handles are the little dots react-flow uses as connection anchors.
          "target" (left) is where incoming arrows attach, "source" (right)
          is where outgoing arrows start. Without these, you can't draw
          edges to/from this node. */}
      <Handle type="target" position={Position.Left} style={{ background: def.color }} />
      <Icon size={16} color={def.color} strokeWidth={2} />
      <span style={{ fontSize: 12.5, color: '#2C2C2A', fontWeight: 500 }}>{data.label}</span>
      <Handle type="source" position={Position.Right} style={{ background: def.color }} />
    </div>
  );
}
