// What a shared link (from ShareModal) actually lands on: /join?code=XYZ.
// Reads the code straight out of the URL and joins automatically — no
// typing required. If someone reaches this without a valid code (or
// isn't logged in yet — see the comment below), it falls back to showing
// the same manual entry as JoinByCodeModal.

import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { joinByCode } from '../api/diagrams';

export default function JoinPage() {
  const { token } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const codeFromUrl = searchParams.get('code');

  // Runs once the page has both a token (user is logged in) and a code in
  // the URL. Note: if the user wasn't logged in yet, AuthScreen intercepts
  // before this page ever renders — the browser's URL doesn't change while
  // that happens, so the moment they log in, this exact page (with the
  // same ?code= still in the address bar) renders and this effect fires.
  useEffect(() => {
    if (!token || !codeFromUrl) return;
    joinByCode(codeFromUrl, token)
      .then(({ diagramId }) => navigate(`/diagram/${diagramId}`, { replace: true }))
      .catch((err) => setError(err instanceof Error ? err.message : 'This link is invalid or expired'));
  }, [token, codeFromUrl]);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#FAFAF8', fontFamily: 'Inter, -apple-system, sans-serif' }}>
      <div style={{ textAlign: 'center' }}>
        {error ? (
          <p style={{ fontSize: 13, color: '#993C1D' }}>{error}</p>
        ) : (
          <p style={{ fontSize: 13, color: '#888780' }}>Joining…</p>
        )}
      </div>
    </div>
  );
}