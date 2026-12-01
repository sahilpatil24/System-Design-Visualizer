import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ReactFlow, { Background, Controls, MiniMap, ReactFlowProvider } from 'reactflow';
import 'reactflow/dist/style.css';
import { ArrowLeft, Globe2 } from 'lucide-react';
import { getPublicDiagram, type DiagramPayload } from '../api/diagrams';
import DiagramNode from './DiagramNode';

const nodeTypes = { diagramNode: DiagramNode };

export default function PublicDiagramPage() {
  const { id: rawId } = useParams<{ id: string }>();
  const id = Number(rawId);
  const [diagram, setDiagram] = useState<DiagramPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!Number.isFinite(id)) {
      setError('That public diagram link is invalid.');
      return;
    }
    getPublicDiagram(id).then(setDiagram).catch((reason) => setError(reason instanceof Error ? reason.message : 'Could not load this public diagram'));
  }, [id]);

  if (error) return <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#f4f7fb', fontFamily: 'Inter, sans-serif' }}><section style={{ maxWidth: 420, textAlign: 'center', background: '#fff', padding: 32, borderRadius: 18, border: '1px solid #e3eaf2' }}><Globe2 size={24} color="#397baf" /><h1 style={{ color: '#1d2e44', fontSize: 18 }}>Diagram unavailable</h1><p style={{ color: '#64748b', fontSize: 13 }}>{error}</p><Link to="/" style={{ color: '#17528c', fontSize: 13 }}>Open the visualizer</Link></section></main>;
  if (!diagram) return <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: '#64748b', background: '#f4f7fb', fontFamily: 'Inter, sans-serif' }}>Loading public diagram…</main>;

  return (
    <ReactFlowProvider>
      <main style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: '#f7f9fc', fontFamily: 'Inter, sans-serif' }}>
        <header style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 20px', borderBottom: '1px solid #e2e8f0', background: '#fff' }}>
          <Link to="/" aria-label="Open visualizer" style={{ display: 'flex', color: '#64748b' }}><ArrowLeft size={18} /></Link>
          <div style={{ minWidth: 0, flex: 1 }}><div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 15, fontWeight: 700, color: '#192c45' }}>{diagram.name}</div><div style={{ color: '#64748b', fontSize: 11, marginTop: 2 }}>Public read-only diagram</div></div>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 10px', borderRadius: 20, color: '#14764f', background: '#ecfdf3', fontSize: 11, fontWeight: 650 }}><Globe2 size={13} /> Public</span>
        </header>
        <div style={{ flex: 1 }}>
          <ReactFlow nodes={diagram.nodes} edges={diagram.edges} nodeTypes={nodeTypes} fitView
            nodesDraggable={false} nodesConnectable={false} elementsSelectable={false} deleteKeyCode={null}>
            <Background gap={18} color="#d2dae5" />
            <Controls />
            <MiniMap pannable zoomable style={{ background: '#edf2f8' }} />
          </ReactFlow>
        </div>
      </main>
    </ReactFlowProvider>
  );
}
