import { useEffect, useState } from 'react';
import { History, RotateCcw, X } from 'lucide-react';
import { getDiagramVersions, restoreDiagramVersion, type DiagramPayload, type DiagramVersion } from '../api/diagrams';

interface Props {
  diagramId: number;
  token: string;
  onClose: () => void;
  onRestore: (diagram: DiagramPayload) => void;
}

export default function VersionsModal({ diagramId, token, onClose, onRestore }: Props) {
  const [versions, setVersions] = useState<DiagramVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [restoring, setRestoring] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getDiagramVersions(diagramId, token)
      .then(setVersions)
      .catch((reason) => setError(reason instanceof Error ? reason.message : 'Could not load version history'))
      .finally(() => setLoading(false));
  }, [diagramId, token]);

  const restore = async (version: number) => {
    setRestoring(version);
    setError(null);
    try {
      const updated = await restoreDiagramVersion(diagramId, version, token);
      onRestore(updated);
      const refreshed = await getDiagramVersions(diagramId, token);
      setVersions(refreshed);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not restore that version');
    } finally {
      setRestoring(null);
    }
  };

  return (
    <div onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }} style={{ position: 'fixed', inset: 0, zIndex: 45, background: 'rgba(15,23,42,.45)', display: 'grid', placeItems: 'center', padding: 20 }}>
      <section style={{ width: 540, maxWidth: '100%', maxHeight: '80vh', overflow: 'hidden', background: '#fff', borderRadius: 18, boxShadow: '0 24px 72px rgba(15,23,42,.24)', fontFamily: 'Inter, sans-serif' }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '17px 20px', borderBottom: '1px solid #e8edf3' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, color: '#182b45', fontWeight: 700 }}><History size={18} /> Version history</div>
          <button onClick={onClose} aria-label="Close version history" style={{ border: 0, background: 'transparent', color: '#64748b', cursor: 'pointer' }}><X size={18} /></button>
        </header>
        <div style={{ padding: 18, overflowY: 'auto', maxHeight: 'calc(80vh - 60px)' }}>
          {error && <p role="alert" style={{ color: '#b42318', fontSize: 12 }}>{error}</p>}
          {loading ? <p style={{ color: '#64748b', fontSize: 13 }}>Loading saved versions…</p> : versions.length === 1 ?
            <div style={{ textAlign: 'center', padding: '38px 10px', color: '#64748b' }}><div style={{ color: '#24344b', fontWeight: 600, fontSize: 14 }}>No earlier versions yet</div><div style={{ fontSize: 12, marginTop: 6 }}>Save future edits to build a version history.</div></div> :
            <div style={{ display: 'grid', gap: 9 }}>
              {versions.map((version) => (
                <div key={version.version} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 13, border: '1px solid #e1e8f0', borderRadius: 13, background: version.current ? '#f3f8ff' : '#fff' }}>
                  <div style={{ width: 35, height: 35, display: 'grid', placeItems: 'center', borderRadius: 11, background: version.current ? '#dcecff' : '#f1f5f9', color: '#375a83', fontWeight: 700, fontSize: 11 }}>v{version.version}</div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, fontWeight: 650, color: '#1e293b' }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{version.name}</span>
                      {version.current && <span style={{ flexShrink: 0, borderRadius: 20, padding: '2px 7px', background: '#dcecff', color: '#17528c', fontSize: 10 }}>Current</span>}
                    </div>
                    <div style={{ color: '#64748b', fontSize: 11, marginTop: 3 }}>{new Date(version.savedAt).toLocaleString()}</div>
                  </div>
                  {!version.current && <button disabled={restoring !== null} onClick={() => void restore(version.version)} style={{ flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 6, border: '1px solid #d5e1ef', borderRadius: 8, background: '#fff', color: '#17528c', padding: '7px 9px', fontSize: 11, fontWeight: 600, cursor: 'pointer', opacity: restoring === version.version ? 0.6 : 1 }}><RotateCcw size={13} />{restoring === version.version ? 'Restoring…' : 'Restore'}</button>}
                </div>
              ))}
            </div>
          }
        </div>
      </section>
    </div>
  );
}
