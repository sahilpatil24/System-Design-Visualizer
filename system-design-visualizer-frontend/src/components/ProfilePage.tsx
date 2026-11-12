import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, UserCircle, Pencil, Check, X, Trash2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getProfile, updateUsername, type UserProfile } from '../api/user';
import { listDiagrams, renameDiagram, deleteDiagram, type DiagramSummary } from '../api/diagrams';

export default function ProfilePage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [diagrams, setDiagrams] = useState<DiagramSummary[]>([]);
  const [editing, setEditing] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [editingDiagramId, setEditingDiagramId] = useState<number | null>(null);
  const [editDiagramValue, setEditDiagramValue] = useState('');

  useEffect(() => {
    if (!token) return;
    getProfile(token).then((p) => { setProfile(p); setNewUsername(p.username); });
    listDiagrams(token).then(setDiagrams);
  }, [token]);

  const handleSaveUsername = async () => {
    if (!token || !newUsername.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await updateUsername(newUsername.trim(), token);
      alert('Username updated. Please log in again with your new username.');
      logout();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update username');
      setSaving(false);
    }
  };

  const startEditDiagram = (d: DiagramSummary) => {
    setEditingDiagramId(d.id);
    setEditDiagramValue(d.name);
  };

  const saveEditDiagram = async (id: number) => {
    if (!token || !editDiagramValue.trim()) return;
    const updated = await renameDiagram(id, editDiagramValue.trim(), token);
    setDiagrams((prev) => prev.map((d) => (d.id === id ? { ...d, name: updated.name, updatedAt: updated.updatedAt } : d)));
    setEditingDiagramId(null);
  };

  const handleDeleteDiagram = async (id: number) => {
    if (!token) return;
    if (!confirm("Delete this diagram? This can't be undone.")) return;
    await deleteDiagram(id, token);
    setDiagrams((prev) => prev.filter((d) => d.id !== id));
  };

  if (!profile) {
    return <div style={{ padding: 40, fontFamily: 'Inter, sans-serif', color: '#888780' }}>Loading profile…</div>;
  }

  return (
    <div style={{ minHeight: '100vh', background: '#FAFAF8', fontFamily: 'Inter, -apple-system, sans-serif' }}>
      <div style={{ maxWidth: 640, margin: '0 auto', padding: '32px 20px' }}>
        <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#5F5E5A', textDecoration: 'none', marginBottom: 24 }}>
          <ArrowLeft size={14} /> Back to canvas
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginBottom: 32 }}>
          <div style={{ width: 72, height: 72, borderRadius: '50%', background: '#F1EFE8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <UserCircle size={44} color="#B4B2A9" strokeWidth={1.3} />
          </div>
          <div style={{ flex: 1 }}>
            {!editing ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 20, fontWeight: 600, color: '#2C2C2A' }}>{profile.username}</span>
                <button onClick={() => setEditing(true)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#888780', display: 'flex' }}>
                  <Pencil size={14} />
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <input
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  style={{ fontSize: 16, padding: '6px 10px', border: '1px solid #D3D1C7', borderRadius: 6, outline: 'none' }}
                />
                <button onClick={handleSaveUsername} disabled={saving} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#185FA5', display: 'flex' }}>
                  <Check size={16} />
                </button>
                <button onClick={() => { setEditing(false); setNewUsername(profile.username); setError(null); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#888780', display: 'flex' }}>
                  <X size={16} />
                </button>
              </div>
            )}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
              <p style={{ fontSize: 12.5, color: '#888780', margin: 0 }}>{profile.email}</p>
              <button
                onClick={() => alert("Email verification isn't available yet — coming in a future update.")}
                title="Email verification coming soon"
                style={{
                  display: 'flex', alignItems: 'center', gap: 4, fontSize: 10.5, color: '#5F5E5A',
                  background: '#F1EFE8', border: '1px solid #E5E4DE', borderRadius: 6, padding: '2px 7px', cursor: 'pointer',
                }}
              >
                <ShieldCheck size={11} /> Verify
              </button>
            </div>
            {error && <p style={{ fontSize: 12, color: '#993C1D', margin: '4px 0 0' }}>{error}</p>}
          </div>
        </div>

        <h2 style={{ fontSize: 14, fontWeight: 600, color: '#2C2C2A', marginBottom: 12 }}>Diagrams ({diagrams.length})</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {diagrams.map((d) => (
            <div key={d.id} style={{ padding: '10px 14px', background: '#fff', border: '1px solid #E5E4DE', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
              {editingDiagramId === d.id ? (
                <>
                  <input
                    value={editDiagramValue}
                    onChange={(e) => setEditDiagramValue(e.target.value)}
                    autoFocus
                    style={{ flex: 1, fontSize: 13, padding: '4px 8px', border: '1px solid #D3D1C7', borderRadius: 6, outline: 'none' }}
                  />
                  <button onClick={() => saveEditDiagram(d.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#185FA5', display: 'flex' }}><Check size={15} /></button>
                  <button onClick={() => setEditingDiagramId(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#888780', display: 'flex' }}><X size={15} /></button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => navigate(`/diagram/${d.id}`)}
                    style={{ flex: 1, textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 500, color: '#2C2C2A' }}>{d.name}</div>
                    <div style={{ fontSize: 11, color: '#888780', marginTop: 2 }}>Last edited {new Date(d.updatedAt).toLocaleString()}</div>
                  </button>
                  <button onClick={() => startEditDiagram(d)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#888780', display: 'flex' }}><Pencil size={13} /></button>
                  <button onClick={() => handleDeleteDiagram(d.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#993C1D', display: 'flex' }}><Trash2 size={13} /></button>
                </>
              )}
            </div>
          ))}
          {diagrams.length === 0 && <p style={{ fontSize: 12.5, color: '#888780' }}>No diagrams yet.</p>}
        </div>
      </div>
    </div>
  );
}