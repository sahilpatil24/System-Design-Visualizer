// A small form for typing in a code by hand — the counterpart to
// ShareModal's link, for when someone was just told a code out loud or
// over chat rather than clicking a link.

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { joinByCode } from '../api/diagrams';

interface Props {
  onClose: () => void;
}

export default function JoinByCodeModal({ onClose }: Props) {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleJoin = async () => {
    if (!token || !code.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const { diagramId } = await joinByCode(code.trim().toUpperCase(), token);
      onClose();
      navigate(`/diagram/${diagramId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to join');
      setLoading(false);
    }
  };

  return (
    <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(30,29,26,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 25 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: 12, padding: 20, width: 320, maxWidth: '90%', boxShadow: '0 12px 40px rgba(0,0,0,0.18)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <span style={{ fontSize: 15, fontWeight: 600, color: '#2C2C2A' }}>Join a diagram</span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: '#888780' }}>×</button>
        </div>

        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
          placeholder="Enter team code"
          autoFocus
          style={{ width: '100%', fontFamily: 'ui-monospace, monospace', fontSize: 16, letterSpacing: 2, textAlign: 'center', padding: '10px 0', border: '1px solid #D3D1C7', borderRadius: 8, outline: 'none', boxSizing: 'border-box', textTransform: 'uppercase' }}
        />
        {error && <p style={{ fontSize: 12, color: '#993C1D', marginTop: 8 }}>{error}</p>}

        <button
          onClick={handleJoin}
          disabled={loading || !code.trim()}
          style={{ width: '100%', marginTop: 12, padding: '9px 0', background: '#185FA5', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: loading ? 'default' : 'pointer', opacity: loading ? 0.6 : 1 }}
        >
          {loading ? 'Joining…' : 'Join'}
        </button>
      </div>
    </div>
  );
}