import { useEffect, useMemo, useState } from 'react';
import { Search, X, UserRound, FileText, Globe2, LockKeyhole } from 'lucide-react';
import { listDiagrams, listPublicDiagrams, type DiagramSummary } from '../api/diagrams';
import { searchUsers, type UserSearchResult } from '../api/user';
import DiagramThumbnail from './DiagramThumbnail';

interface Props {
  token: string;
  onClose: () => void;
  onSelectDiagram: (id: number, isPublic: boolean) => void;
  onSelectUser: (username: string) => void;
}

export default function GlobalSearch({ token, onClose, onSelectDiagram, onSelectUser }: Props) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'diagrams' | 'people'>('diagrams');
  const [mine, setMine] = useState<DiagramSummary[]>([]);
  const [publicDiagrams, setPublicDiagrams] = useState<DiagramSummary[]>([]);
  const [people, setPeople] = useState<UserSearchResult[]>([]);
  const [peopleLoading, setPeopleLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listDiagrams(token)
      .then((results) => { if (active) setMine(results); })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : 'Could not load diagrams'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      listPublicDiagrams(query)
        .then((results) => { if (active) setPublicDiagrams(results); })
        .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : 'Could not search public diagrams'); });
    }, 180);
    return () => { active = false; window.clearTimeout(timer); };
  }, [query]);

  useEffect(() => {
    let active = true;
    if (query.trim().length < 2) {
      setPeople([]);
      setPeopleLoading(false);
      return () => { active = false; };
    }
    setPeopleLoading(true);
    const timer = window.setTimeout(() => {
      searchUsers(query.trim(), token)
        .then((results) => { if (active) setPeople(results); })
        .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : 'Could not search users'); })
        .finally(() => { if (active) setPeopleLoading(false); });
    }, 220);
    return () => { active = false; window.clearTimeout(timer); };
  }, [query, token]);

  const diagramResults = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const accessible = mine.filter((diagram) => diagram.name.toLowerCase().includes(normalized)
      || diagram.previewNodes?.some((node) => node.label.toLowerCase().includes(normalized) || node.componentType.toLowerCase().includes(normalized)));
    const ids = new Set(accessible.map((diagram) => diagram.id));
    const publicOnly = publicDiagrams.filter((diagram) => !ids.has(diagram.id));
    return [
      ...accessible.map((diagram) => ({ diagram, isPublic: false })),
      ...publicOnly.map((diagram) => ({ diagram, isPublic: true })),
    ];
  }, [mine, publicDiagrams, query]);

  return (
    <div onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
      style={{ position: 'fixed', inset: 0, zIndex: 50, padding: 24, background: 'rgba(15,23,42,.48)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center' }}>
      <section style={{ width: 720, maxWidth: '100%', marginTop: '8vh', maxHeight: '78vh', overflow: 'hidden', borderRadius: 20, background: '#fff', boxShadow: '0 28px 80px rgba(15,23,42,.28)', display: 'flex', flexDirection: 'column', fontFamily: 'Inter, sans-serif' }}>
        <div style={{ padding: 18, borderBottom: '1px solid #e9edf3' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, border: '1px solid #dbe2ec', borderRadius: 12, padding: '10px 12px' }}>
            <Search size={19} color="#64748b" />
            <input autoFocus value={query} onChange={(event) => { setQuery(event.target.value); setError(null); }} placeholder="Search diagrams and people…"
              onKeyDown={(event) => { if (event.key === 'Escape') onClose(); }}
              style={{ flex: 1, border: 0, outline: 0, fontSize: 15, color: '#172033', background: 'transparent' }} />
            <button onClick={onClose} aria-label="Close search" style={{ border: 0, background: 'transparent', color: '#64748b', cursor: 'pointer', display: 'flex' }}><X size={18} /></button>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
            <SearchTab active={tab === 'diagrams'} onClick={() => setTab('diagrams')} icon={<FileText size={15} />} label="Diagrams" />
            <SearchTab active={tab === 'people'} onClick={() => setTab('people')} icon={<UserRound size={15} />} label="People" />
          </div>
        </div>

        <div style={{ overflow: 'auto', padding: 18 }}>
          {error && <p role="alert" style={{ color: '#b42318', fontSize: 13 }}>{error}</p>}
          {tab === 'diagrams' && (
            loading ? <p style={{ color: '#64748b', fontSize: 13 }}>Loading diagrams…</p> : diagramResults.length === 0 ?
              <EmptyState title="No matching diagrams" detail="Try another title or search for a person." /> :
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))', gap: 12 }}>
                {diagramResults.map(({ diagram, isPublic }) => (
                  <button key={`${isPublic ? 'public' : 'accessible'}-${diagram.id}`} onClick={() => onSelectDiagram(diagram.id, isPublic)}
                    style={{ padding: 10, textAlign: 'left', border: '1px solid #e2e8f0', borderRadius: 14, background: '#fff', cursor: 'pointer', color: '#172033' }}>
                    <DiagramThumbnail nodes={diagram.previewNodes} edges={diagram.previewEdges} height={100} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 10 }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 600, fontSize: 13 }}>{diagram.name}</span>
                      {isPublic || diagram.isPublic ? <Globe2 size={14} color="#16805d" /> : diagram.shared ? <UserRound size={14} color="#536b91" /> : <LockKeyhole size={14} color="#94a3b8" />}
                    </div>
                    <span style={{ display: 'block', color: '#64748b', fontSize: 11, marginTop: 4 }}>{new Date(diagram.updatedAt).toLocaleDateString()}</span>
                  </button>
                ))}
              </div>
          )}
          {tab === 'people' && (query.trim().length < 2 ?
            <EmptyState title="Search for people" detail="Enter at least two letters of a username." /> : people.length === 0 ?
              peopleLoading ? <EmptyState title="Searching users…" detail="Looking for matching usernames." /> : <EmptyState title="No users found" detail="Try a different username." /> :
              <div style={{ display: 'grid', gap: 8 }}>
                {people.map((person) => <button key={person.username} onClick={() => onSelectUser(person.username)} style={{ display: 'flex', width: '100%', alignItems: 'center', gap: 12, padding: 12, border: '1px solid #e2e8f0', borderRadius: 12, background: '#fff', textAlign: 'left', cursor: 'pointer' }} aria-label={`View ${person.username}'s public profile`}>
                  <div style={{ width: 36, height: 36, borderRadius: 12, display: 'grid', placeItems: 'center', color: '#17528c', background: '#eaf3ff', fontWeight: 700 }}>{Array.from(person.username)[0]?.toUpperCase()}</div>
                  <div style={{ flex: 1 }}><div style={{ fontSize: 13, fontWeight: 600, color: '#172033' }}>{person.username}</div><div style={{ fontSize: 11, color: '#64748b' }}>View public profile and diagrams</div></div>
                  <UserRound size={15} color="#8a98aa" />
                </button>)}
              </div>
          )}
        </div>
        <div style={{ padding: '10px 18px', borderTop: '1px solid #e9edf3', color: '#94a3b8', fontSize: 11 }}>Private diagrams and user details are visible only to accounts with access.</div>
      </section>
    </div>
  );
}

function SearchTab({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return <button onClick={onClick} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, border: '1px solid', borderColor: active ? '#c7ddf6' : '#e2e8f0', borderRadius: 20, background: active ? '#eff6ff' : '#fff', color: active ? '#17528c' : '#64748b', padding: '7px 11px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>{icon}{label}</button>;
}

function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <div style={{ textAlign: 'center', padding: '44px 20px' }}><div style={{ color: '#334155', fontWeight: 600, fontSize: 14 }}>{title}</div><div style={{ color: '#64748b', fontSize: 12, marginTop: 6 }}>{detail}</div></div>;
}
