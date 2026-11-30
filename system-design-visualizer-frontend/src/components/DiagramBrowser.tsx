import { useEffect, useState } from 'react';
import { Pencil, Trash2, Check, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { listDiagrams, deleteDiagram, renameDiagram, type DiagramSummary } from '../api/diagrams';

interface Props {
  onSelect: (id: number) => void;
  onClose: () => void;
  onDiagramRenamed?: (id: number, newName: string) => void;
  onDiagramDeleted?: (id: number) => void;
}

export default function DiagramBrowser({ onSelect, onClose, onDiagramRenamed, onDiagramDeleted }: Props) {
  const { token } = useAuth();
  const [diagrams, setDiagrams] = useState<DiagramSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');

  useEffect(() => {
    if (!token) return;
    listDiagrams(token)
      .then(setDiagrams)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load diagrams'))
      .finally(() => setLoading(false));
  }, [token]);

  const startEdit = (d: DiagramSummary) => {
    setEditingId(d.id);
    setEditValue(d.name);
  };

  const saveEdit = async (id: number) => {
    if (!token || !editValue.trim()) return;
    const updated = await renameDiagram(id, editValue.trim(), token);
    setDiagrams((prev) => prev.map((d) => (d.id === id ? { ...d, name: updated.name, updatedAt: updated.updatedAt } : d)));
    onDiagramRenamed?.(id, updated.name);
    setEditingId(null);
  };

  const handleDelete = async (id: number) => {
    if (!token) return;
    if (!confirm("Delete this diagram? This can't be undone.")) return;
    await deleteDiagram(id, token);
    setDiagrams((prev) => prev.filter((d) => d.id !== id));
    onDiagramDeleted?.(id);
  };

  return (
    <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(30,29,26,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 20 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: 12, padding: 20, width: 400, maxWidth: '90%', maxHeight: '70vh', overflowY: 'auto', boxShadow: '0 12px 40px rgba(0,0,0,0.18)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <span style={{ fontSize: 15, fontWeight: 600, color: '#2C2C2A' }}>My diagrams</span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: '#888780' }}>×</button>
        </div>

        {loading && <p style={{ fontSize: 12.5, color: '#888780' }}>Loading…</p>}
        {error && <p style={{ fontSize: 12.5, color: '#993C1D' }}>{error}</p>}
        {!loading && !error && diagrams.length === 0 && (
          <p style={{ fontSize: 12.5, color: '#888780' }}>No saved diagrams yet — click Save on the canvas to create your first one.</p>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {diagrams.map((d) => (
            <div key={d.id} style={{ border: '1px solid #E5E4DE', borderRadius: 8, padding: '8px 10px', background: '#FAFAF8', display: 'flex', alignItems: 'center', gap: 8 }}>
              {editingId === d.id ? (
                <>
                  <input
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    autoFocus
                    style={{ flex: 1, fontSize: 13, padding: '4px 8px', border: '1px solid #D3D1C7', borderRadius: 6, outline: 'none' }}
                  />
                  <button onClick={() => saveEdit(d.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#185FA5', display: 'flex' }}><Check size={15} /></button>
                  <button onClick={() => setEditingId(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#888780', display: 'flex' }}><X size={15} /></button>
                </>
              ) : (
                <>
                  <button onClick={() => onSelect(d.id)} style={{ flex: 1, textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, color: '#2C2C2A' }}>{d.name}{d.shared && <span style={{ marginLeft: 7, fontSize: 10, color: '#185FA5' }}>shared</span>}</div>
                    <div style={{ fontSize: 11, color: '#888780', marginTop: 2 }}>Updated {new Date(d.updatedAt).toLocaleString()}</div>
                  </button>
                  {!d.shared && <button onClick={() => startEdit(d)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#888780', display: 'flex' }}><Pencil size={13} /></button>}
                  {!d.shared && <button onClick={() => handleDelete(d.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#993C1D', display: 'flex' }}><Trash2 size={13} /></button>}
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
