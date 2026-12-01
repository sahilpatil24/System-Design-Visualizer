import { useId } from 'react';
import type { DiagramPreviewEdge, DiagramPreviewNode } from '../api/diagrams';

interface Props {
  nodes?: DiagramPreviewNode[];
  edges?: DiagramPreviewEdge[];
  height?: number;
}

const palette: Record<string, string> = {
  client: '#dbeafe', gateway: '#ede9fe', loadbalancer: '#ede9fe',
  server: '#dcfce7', database: '#fef3c7', cache: '#fee2e2', queue: '#cffafe',
};

export default function DiagramThumbnail({ nodes = [], edges = [], height = 112 }: Props) {
  const markerId = useId().replace(/:/g, '');
  const width = 340;
  const padding = 24;
  const nodeWidth = 68;
  const nodeHeight = 28;
  const points = nodes.map((node) => ({ x: node.x, y: node.y }));
  const minX = Math.min(0, ...points.map((point) => point.x));
  const minY = Math.min(0, ...points.map((point) => point.y));
  const maxX = Math.max(minX + 1, ...points.map((point) => point.x));
  const maxY = Math.max(minY + 1, ...points.map((point) => point.y));
  const scale = Math.min((width - padding * 2 - nodeWidth) / Math.max(1, maxX - minX),
    (height - padding * 2 - nodeHeight) / Math.max(1, maxY - minY), 0.42);
  const positioned = nodes.map((node, index) => ({
    ...node,
    px: padding + (node.x - minX) * scale,
    py: padding + (node.y - minY) * scale,
    fill: palette[node.componentType.toLowerCase()] ?? '#e8edf7',
    index,
  }));
  const byId = new Map(positioned.map((node) => [node.id, node]));

  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Diagram preview"
      style={{ display: 'block', width: '100%', height, background: 'linear-gradient(145deg,#f8fafc,#eef3f9)', borderRadius: 10 }}>
      <defs>
        <marker id={markerId} markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 Z" fill="#8b99ae" />
        </marker>
      </defs>
      {edges.map((edge, index) => {
        const source = byId.get(edge.source);
        const target = byId.get(edge.target);
        if (!source || !target) return null;
        return <line key={`${edge.source}-${edge.target}-${index}`}
          x1={source.px + nodeWidth / 2} y1={source.py + nodeHeight / 2}
          x2={target.px + nodeWidth / 2} y2={target.py + nodeHeight / 2}
          stroke="#8b99ae" strokeWidth="1.5" markerEnd={`url(#${markerId})`} />;
      })}
      {positioned.map((node) => (
        <g key={`${node.id}-${node.index}`}>
          <rect x={node.px} y={node.py} width={nodeWidth} height={nodeHeight} rx="6"
            fill={node.fill} stroke="#cbd5e1" strokeWidth="1" />
          <text x={node.px + nodeWidth / 2} y={node.py + nodeHeight / 2 + 3}
            textAnchor="middle" fontSize="9" fontFamily="Inter, sans-serif" fill="#334155">
            {node.label.length > 11 ? `${node.label.slice(0, 10)}…` : node.label}
          </text>
        </g>
      ))}
      {nodes.length === 0 && <text x={width / 2} y={height / 2 + 4} textAnchor="middle" fontSize="12" fill="#94a3b8">Empty diagram</text>}
    </svg>
  );
}
