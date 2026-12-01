import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, ChevronRight, Globe2, LockKeyhole, Pencil, Search, Share2, Sparkles, Trash2, UserRound, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getProfile, getPublicProfile, updateUsername, type PublicUserProfile, type UserProfile } from '../api/user';
import { listDiagrams, renameDiagram, deleteDiagram, type DiagramSummary } from '../api/diagrams';
import DiagramThumbnail from './DiagramThumbnail';

export default function ProfilePage() {
  const { token, username, logout } = useAuth();
  const navigate = useNavigate();
  const { username: profileUsername } = useParams<{ username?: string }>();
  const viewingOwnProfile = !profileUsername || profileUsername.toLowerCase() === username?.toLowerCase();
  const [profile, setProfile] = useState<UserProfile | PublicUserProfile | null>(null);
  const [diagrams, setDiagrams] = useState<DiagramSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const [editing, setEditing] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [saving, setSaving] = useState(false);
  const [editingDiagramId, setEditingDiagramId] = useState<number | null>(null);
  const [editDiagramValue, setEditDiagramValue] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let active = true;
    setLoading(true);
    setError(null);
    const request = viewingOwnProfile
      ? Promise.all([getProfile(token), listDiagrams(token)]).then(([user, saved]) => {
          if (!active) return;
          setProfile(user);
          setNewUsername(user.username);
          setDiagrams(saved);
        })
      : getPublicProfile(profileUsername!, token).then((publicProfile) => {
          if (!active) return;
          setProfile(publicProfile);
          setNewUsername(publicProfile.username);
          setDiagrams(publicProfile.publicDiagrams);
        });
    request
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : 'Could not load this profile'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token, profileUsername, viewingOwnProfile]);

  const filteredDiagrams = useMemo(() => {
    const query = filter.trim().toLowerCase();
    return diagrams.filter((diagram) => !query || diagram.name.toLowerCase().includes(query));
  }, [diagrams, filter]);

  const saveUsername = async () => {
    if (!token || !newUsername.trim()) return;
    setSaving(true);
    setActionError(null);
    try {
      await updateUsername(newUsername.trim(), token);
      alert('Username updated. Please sign in again with your new username.');
      logout();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : 'Could not update your username');
      setSaving(false);
    }
  };

  const saveDiagramName = async (id: number) => {
    if (!token || !editDiagramValue.trim()) return;
    setActionError(null);
    try {
      const updated = await renameDiagram(id, editDiagramValue.trim(), token);
      setDiagrams((current) => current.map((diagram) => diagram.id === id ? { ...diagram, name: updated.name, updatedAt: updated.updatedAt } : diagram));
      setEditingDiagramId(null);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : 'Could not rename the diagram');
    }
  };

  const removeDiagram = async (id: number) => {
    if (!token || !confirm('Delete this diagram permanently?')) return;
    setActionError(null);
    try {
      await deleteDiagram(id, token);
      setDiagrams((current) => current.filter((diagram) => diagram.id !== id));
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : 'Could not delete the diagram');
    }
  };

  if (loading) return <main style={pageStyle}><div style={{ maxWidth: 1160, margin: '0 auto', padding: '52px 24px', color: '#66748a' }}>Loading your workspace…</div></main>;
  if (error || !profile) return <main style={pageStyle}><section style={{ maxWidth: 600, margin: '12vh auto', padding: 28, borderRadius: 18, background: '#fff', border: '1px solid #e3e9f0', fontFamily: 'Inter, sans-serif' }}><div style={{ color: '#ac2d38', fontWeight: 650 }}>Profile unavailable</div><p style={{ color: '#65748a', fontSize: 13 }}>{error ?? 'Your profile could not be loaded.'}</p><Link to="/" style={{ color: '#185fa5', fontSize: 13 }}>Back to canvas</Link></section></main>;

  const ownedCount = diagrams.filter((diagram) => diagram.isOwner).length;
  const sharedCount = diagrams.filter((diagram) => diagram.shared).length;
  const publicCount = viewingOwnProfile ? diagrams.filter((diagram) => diagram.isPublic).length : diagrams.length;
  const displayName = profile.username;
  const profileEmail = 'email' in profile ? profile.email : null;

  return (
    <main style={pageStyle}>
      <div style={{ maxWidth: 1160, margin: '0 auto', padding: '30px 24px 64px', fontFamily: 'Inter, -apple-system, sans-serif' }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 26 }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#52637a', textDecoration: 'none', fontSize: 13, fontWeight: 600 }}><ArrowLeft size={16} /> Canvas</Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#718096', fontSize: 11 }}><span style={{ width: 7, height: 7, borderRadius: 9, background: '#21a179' }} /> {viewingOwnProfile ? 'Account settings' : 'Public profile'}</div>
        </header>

        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,340px),1fr))', gap: 18, marginBottom: 22 }}>
          <div style={{ position: 'relative', overflow: 'hidden', minHeight: 220, padding: 26, borderRadius: 22, color: '#fff', background: 'linear-gradient(125deg,#173a66 0%,#1f65a5 62%,#4088c3 100%)', boxShadow: '0 14px 38px rgba(23,58,102,.16)' }}>
            <div style={{ position: 'absolute', width: 260, height: 260, right: -60, top: -135, border: '1px solid rgba(255,255,255,.13)', borderRadius: '50%', boxShadow: '0 0 0 32px rgba(255,255,255,.04),0 0 0 64px rgba(255,255,255,.03)' }} />
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 18 }}>
              <div style={{ width: 68, height: 68, border: '2px solid rgba(255,255,255,.42)', borderRadius: 22, display: 'grid', placeItems: 'center', background: 'rgba(255,255,255,.18)', fontSize: 28, fontWeight: 700 }}>{Array.from(displayName)[0]?.toUpperCase()}</div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ color: 'rgba(255,255,255,.72)', fontSize: 11, fontWeight: 650, letterSpacing: 1.2, textTransform: 'uppercase' }}>{viewingOwnProfile ? 'Your workspace' : 'Community profile'}</div>
                {!editing ? <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginTop: 5 }}><h1 style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', margin: 0, fontSize: 24, letterSpacing: -.5 }}>{profile.username}</h1>{viewingOwnProfile && <button onClick={() => { setEditing(true); setNewUsername(profile.username); setActionError(null); }} aria-label="Edit username" style={iconButtonStyle}><Pencil size={14} /></button>}</div> :
                  <div style={{ display: 'flex', gap: 6, marginTop: 5 }}><input autoFocus value={newUsername} onChange={(event) => setNewUsername(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void saveUsername(); if (event.key === 'Escape') setEditing(false); }} style={{ width: 220, maxWidth: '65%', padding: '8px 10px', border: '1px solid rgba(255,255,255,.55)', borderRadius: 9, color: '#173a66', outline: 0 }} /><button disabled={saving} onClick={() => void saveUsername()} style={iconButtonStyle} aria-label="Save username"><Check size={15} /></button><button onClick={() => { setEditing(false); setNewUsername(profile.username); }} style={iconButtonStyle} aria-label="Cancel username edit"><X size={15} /></button></div>}
                {profileEmail && <div style={{ marginTop: 6, color: 'rgba(255,255,255,.78)', fontSize: 12 }}>{profileEmail}</div>}
              </div>
            </div>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 27, paddingTop: 15, borderTop: '1px solid rgba(255,255,255,.2)' }}>
              <span style={{ color: 'rgba(255,255,255,.78)', fontSize: 11 }}>Member since {new Date(profile.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</span>
              <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#fff', textDecoration: 'none', fontWeight: 650, fontSize: 11 }}>Open canvas <ChevronRight size={14} /></Link>
            </div>
          </div>

          <div style={{ padding: 22, borderRadius: 22, border: '1px solid #e5eaf0', background: 'rgba(255,255,255,.86)', boxShadow: '0 8px 24px rgba(31,54,84,.04)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#243750', fontWeight: 700, fontSize: 13 }}><Sparkles size={16} color="#4383b4" /> {viewingOwnProfile ? 'Workspace overview' : 'Profile overview'}</div>
            <p style={{ margin: '8px 0 18px', color: '#758298', fontSize: 11, lineHeight: 1.5 }}>{viewingOwnProfile ? 'A quick view of your diagrams and shared work.' : 'Public work shared by this community member.'}</p>
            {viewingOwnProfile ? <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8 }}>
              <Stat value={ownedCount} label="My diagrams" />
              <Stat value={sharedCount} label="Shared" />
              <Stat value={publicCount} label="Public" />
            </div> : <div style={{ maxWidth: 180 }}><Stat value={publicCount} label="Public diagrams" /></div>}
          </div>
        </section>

        {actionError && <div role="alert" style={{ padding: '10px 13px', marginBottom: 16, border: '1px solid #f3ceca', borderRadius: 10, color: '#9d3432', background: '#fff8f7', fontSize: 12 }}>{actionError}</div>}

        <section style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'end', gap: 16, margin: '30px 0 14px' }}>
          <div><div style={{ color: '#8591a2', fontSize: 10, fontWeight: 700, letterSpacing: 1.3, textTransform: 'uppercase' }}>{viewingOwnProfile ? 'Your library' : 'Shared publicly'}</div><h2 style={{ margin: '4px 0 0', color: '#1e3047', fontSize: 21, letterSpacing: -.3 }}>{viewingOwnProfile ? 'Diagrams' : 'Public diagrams'} <span style={{ color: '#8996a8', fontSize: 13, fontWeight: 500 }}>({diagrams.length})</span></h2></div>
          <label style={{ minWidth: 'min(225px,100%)', display: 'flex', alignItems: 'center', gap: 8, padding: '8px 11px', border: '1px solid #dce4ed', borderRadius: 10, background: '#fff', color: '#718096' }}><Search size={15} /><input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Filter your diagrams" style={{ width: '100%', border: 0, outline: 0, fontSize: 12, color: '#243750' }} /></label>
        </section>

        {filteredDiagrams.length === 0 ? <div style={{ padding: '54px 24px', textAlign: 'center', border: '1px dashed #cdd8e5', borderRadius: 18, background: 'rgba(255,255,255,.6)' }}><div style={{ margin: '0 auto 12px', width: 42, height: 42, borderRadius: 14, background: '#eaf3fb', display: 'grid', placeItems: 'center', color: '#3b77a6' }}><UserRound size={19} /></div><div style={{ color: '#293b52', fontWeight: 650, fontSize: 13 }}>{filter ? 'No diagrams match that search' : viewingOwnProfile ? 'Your library is ready' : 'No public diagrams yet'}</div><p style={{ color: '#77869a', fontSize: 12, margin: '6px 0 15px' }}>{filter ? 'Try a different title.' : viewingOwnProfile ? 'Save a canvas to keep it here.' : 'This user has not shared any diagrams publicly.'}</p>{viewingOwnProfile && <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#185fa5', textDecoration: 'none', fontSize: 12, fontWeight: 650 }}>Go to canvas <ChevronRight size={14} /></Link>}</div> :
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,290px),1fr))', gap: 14 }}>
            {filteredDiagrams.map((diagram) => <article key={diagram.id} style={{ overflow: 'hidden', border: '1px solid #e2e8f0', borderRadius: 16, background: '#fff', boxShadow: '0 5px 17px rgba(31,54,84,.035)' }}>
              <button onClick={() => navigate(viewingOwnProfile ? `/diagram/${diagram.id}` : `/public/diagram/${diagram.id}`)} style={{ display: 'block', width: '100%', border: 0, padding: 10, background: 'transparent', textAlign: 'left', cursor: 'pointer' }}><DiagramThumbnail nodes={diagram.previewNodes} edges={diagram.previewEdges} height={116} /></button>
              <div style={{ padding: '2px 14px 13px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  {editingDiagramId === diagram.id ? <><input autoFocus value={editDiagramValue} onChange={(event) => setEditDiagramValue(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void saveDiagramName(diagram.id); }} style={{ minWidth: 0, flex: 1, border: '1px solid #cbd8e6', borderRadius: 7, padding: '5px 7px', fontSize: 12 }} /><button onClick={() => void saveDiagramName(diagram.id)} style={smallIconButton} aria-label="Save name"><Check size={14} /></button><button onClick={() => setEditingDiagramId(null)} style={smallIconButton} aria-label="Cancel rename"><X size={14} /></button></> : <><button onClick={() => navigate(viewingOwnProfile ? `/diagram/${diagram.id}` : `/public/diagram/${diagram.id}`)} style={{ minWidth: 0, flex: 1, border: 0, padding: 0, background: 'transparent', textAlign: 'left', color: '#263850', fontWeight: 700, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', cursor: 'pointer' }}>{diagram.name}</button>{diagram.isPublic ? <span title="Public" style={badgeStyle}><Globe2 size={12} /> Public</span> : diagram.shared ? <span title="Shared with you" style={badgeStyle}><Share2 size={12} /> Shared</span> : <span title="Private" style={badgeStyle}><LockKeyhole size={12} /> Private</span>}</>}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 9, color: '#8793a4', fontSize: 10.5 }}><span>Updated {new Date(diagram.updatedAt).toLocaleDateString()}</span>{diagram.isOwner && <div style={{ display: 'flex', gap: 4 }}><button onClick={() => { setEditingDiagramId(diagram.id); setEditDiagramValue(diagram.name); }} style={smallIconButton} aria-label="Rename diagram"><Pencil size={13} /></button><button onClick={() => void removeDiagram(diagram.id)} style={{ ...smallIconButton, color: '#ad4a4a' }} aria-label="Delete diagram"><Trash2 size={13} /></button></div>}</div>
              </div>
            </article>)}
          </div>}
      </div>
    </main>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return <div style={{ minWidth: 0, padding: '12px 9px', borderRadius: 12, background: '#f5f8fb' }}><div style={{ color: '#20354e', fontSize: 20, fontWeight: 750 }}>{value}</div><div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#7b899c', fontSize: 9.5, marginTop: 4 }}>{label}</div></div>;
}

const pageStyle: React.CSSProperties = { minHeight: '100vh', background: 'radial-gradient(circle at 15% 0%,#e8f1fb 0,transparent 34%),linear-gradient(180deg,#f6f8fb,#f2f5f8)', fontFamily: 'Inter, sans-serif' };
const iconButtonStyle: React.CSSProperties = { display: 'inline-grid', placeItems: 'center', width: 29, height: 29, border: '1px solid rgba(255,255,255,.38)', borderRadius: 9, color: '#fff', background: 'rgba(255,255,255,.12)', cursor: 'pointer' };
const smallIconButton: React.CSSProperties = { display: 'inline-grid', placeItems: 'center', width: 27, height: 26, border: '1px solid #e1e8f0', borderRadius: 7, color: '#68788e', background: '#fff', cursor: 'pointer' };
const badgeStyle: React.CSSProperties = { display: 'inline-flex', flexShrink: 0, alignItems: 'center', gap: 4, padding: '4px 7px', borderRadius: 20, background: '#f2f6fa', color: '#718096', fontSize: 9.5, fontWeight: 650 };
