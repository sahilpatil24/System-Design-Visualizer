// Shown when the diagram owner clicks "Share". Fetches (or generates, on
// first click — the backend is idempotent, calling this twice never makes
// a second code) the diagram's share code, then offers two ways to hand
// it to someone: the bare code (for "team code" style joining) or a full
// link that pre-fills the code automatically (see JoinPage.tsx).

import { useEffect, useState } from 'react';
import { Copy, Check, Link2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { disableSharing, enableSharing } from '../api/diagrams';

interface Props {
  diagramId: number;
  onClose: () => void;
}

export default function ShareModal({ diagramId, onClose }: Props) {
  const { token } = useAuth();
  const [code, setCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) return;
    enableSharing(diagramId, token)
      .then((res) => setCode(res.shareCode))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to generate a share code'));
  }, [diagramId, token]);

  // The link just points at /join with the code baked into the URL as a
  // query param — JoinPage reads it and auto-joins, so the recipient
  // doesn't have to type anything.
  const link = code ? `${window.location.origin}/join?code=${code}` : '';

  const copy = async (text: string, setFlag: (v: boolean) => void) => {
    await navigator.clipboard.writeText(text);
    setFlag(true);
    setTimeout(() => setFlag(false), 1500);
  };

  const stopSharing = async () => {
    if (!token) return;
    setBusy(true);
    try {
      await disableSharing(diagramId, token);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to stop sharing');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(30,29,26,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 25 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: 12, padding: 20, width: 380, maxWidth: '90%', boxShadow: '0 12px 40px rgba(0,0,0,0.18)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <span style={{ fontSize: 15, fontWeight: 600, color: '#2C2C2A' }}>Share this diagram</span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: '#888780' }}>×</button>
        </div>

        {error && <p style={{ fontSize: 12.5, color: '#993C1D' }}>{error}</p>}

        {!code && !error && <p style={{ fontSize: 12.5, color: '#888780' }}>Generating a code…</p>}

        {code && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <div style={{ fontSize: 11, color: '#888780', marginBottom: 4 }}>Team code</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ flex: 1, fontFamily: 'ui-monospace, monospace', fontSize: 20, letterSpacing: 3, textAlign: 'center', padding: '10px 0', background: '#F1EFE8', borderRadius: 8, color: '#2C2C2A' }}>
                  {code}
                </div>
                <button onClick={() => copy(code, setCopiedCode)} style={{ padding: '0 12px', border: '1px solid #D3D1C7', borderRadius: 8, background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                  {copiedCode ? <Check size={15} color="#185FA5" /> : <Copy size={15} color="#5F5E5A" />}
                </button>
              </div>
            </div>

            <div>
              <div style={{ fontSize: 11, color: '#888780', marginBottom: 4 }}>Or share a direct link</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ flex: 1, fontSize: 11.5, padding: '9px 10px', background: '#F1EFE8', borderRadius: 8, color: '#5F5E5A', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {link}
                </div>
                <button onClick={() => copy(link, setCopiedLink)} style={{ padding: '0 12px', border: '1px solid #D3D1C7', borderRadius: 8, background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                  {copiedLink ? <Check size={15} color="#185FA5" /> : <Link2 size={15} color="#5F5E5A" />}
                </button>
              </div>
            </div>

            <p style={{ fontSize: 11, color: '#B4B2A9', margin: 0 }}>
              Anyone with the code or link can open and edit this diagram once they're logged in.
            </p>
            <button onClick={stopSharing} disabled={busy} style={{ alignSelf: 'flex-start', border: '1px solid #D3D1C7', borderRadius: 7, padding: '7px 10px', background: '#fff', color: '#993C1D', cursor: 'pointer' }}>
              {busy ? 'Stopping…' : 'Stop sharing'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
