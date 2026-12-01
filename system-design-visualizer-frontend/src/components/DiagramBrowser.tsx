import { useEffect, useMemo, useState } from 'react';
import { Pencil, Trash2, Check, X, Search, Globe2, LockKeyhole, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { listDiagrams, deleteDiagram, renameDiagram, type DiagramSummary } from '../api/diagrams';
import DiagramThumbnail from './DiagramThumbnail';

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
  const [query, setQuery] = useState('');

  const filteredDiagrams = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return diagrams.filter((diagram) => diagram.name.toLowerCase().includes(normalized));
  }, [diagrams, query]);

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
    try {
      const updated = await renameDiagram(id, editValue.trim(), token);
      setDiagrams((prev) => prev.map((d) => (d.id === id ? { ...d, ...updated } : d)));
      onDiagramRenamed?.(id, updated.name);
      setEditingId(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not rename the diagram');
    }
  };

  const handleDelete = async (id: number) => {
    if (!token) return;
    if (!confirm("Delete this diagram? This can't be undone.")) return;
    try {
      await deleteDiagram(id, token);
      setDiagrams((prev) => prev.filter((d) => d.id !== id));
      onDiagramDeleted?.(id);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not delete the diagram');
    }
  };

  return (
    <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(30,29,26,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 20 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: 16, padding: 20, width: 760, maxWidth: '94%', maxHeight: '82vh', overflowY: 'auto', boxShadow: '0 18px 54px rgba(0,0,0,0.2)', fontFamily: 'Inter, sans-serif' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <span style={{ fontSize: 16, fontWeight: 700, color: '#21344d' }}>My diagrams</span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: '#888780' }}>×</button>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 11px', marginBottom: 13, border: '1px solid #e1e7ee', borderRadius: 9, color: '#8391a4' }}><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filter diagrams by name" style={{ width: '100%', border: 0, outline: 0, fontSize: 12.5 }} /></label>

        {loading && <p style={{ fontSize: 12.5, color: '#888780' }}>Loading…</p>}
        {error && <p style={{ fontSize: 12.5, color: '#993C1D' }}>{error}</p>}
        {!loading && !error && diagrams.length === 0 && (
          <p style={{ fontSize: 12.5, color: '#888780' }}>No saved diagrams yet — click Save on the canvas to create your first one.</p>
        )}
        {!loading && !error && diagrams.length > 0 && filteredDiagrams.length === 0 && <p style={{ fontSize: 12.5, color: '#888780' }}>No diagrams match “{query}”.</p>}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {filteredDiagrams.map((d) => (
            <div key={d.id} style={{ border: '1px solid #e3e9f0', borderRadius: 12, padding: 9, background: '#fff', display: 'flex', alignItems: 'center', gap: 12 }}>
              <button onClick={() => onSelect(d.id)} aria-label={`Open ${d.name}`} style={{ flexShrink: 0, width: 160, border: 0, padding: 0, background: 'transparent', cursor: 'pointer' }}><DiagramThumbnail nodes={d.previewNodes} edges={d.previewEdges} height={76} /></button>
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, color: '#263850' }}>{d.name}{d.isPublic ? <Globe2 size={12} color="#18805b" /> : d.shared ? <Users size={12} color="#4d7297" /> : <LockKeyhole size={11} color="#94a3b8" />}</div>
                    <div style={{ fontSize: 11, color: '#8793a4', marginTop: 4 }}>Updated {new Date(d.updatedAt).toLocaleString()}</div>
                  </button>
                  {d.isOwner && <button onClick={() => startEdit(d)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#738197', display: 'flex' }}><Pencil size={13} /></button>}
                  {d.isOwner && <button onClick={() => handleDelete(d.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#993C1D', display: 'flex' }}><Trash2 size={13} /></button>}
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
