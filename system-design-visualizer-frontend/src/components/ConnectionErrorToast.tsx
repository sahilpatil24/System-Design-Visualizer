// A small self-dismissing toast shown when the user tries to draw an
// invalid connection between two components (see data/connectionRules.ts).
// Deliberately not a blocking alert() — a rejected connection is a common,
// low-stakes mistake while sketching a diagram, so it shouldn't interrupt
// the user with a dialog they have to click through.

import { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface Props {
  message: string | null;
  onDismiss: () => void;
}

const AUTO_DISMISS_MS = 4000;

export default function ConnectionErrorToast({ message, onDismiss }: Props) {
  // Auto-dismiss after a few seconds. Resets the timer whenever the message
  // changes, so back-to-back invalid attempts each get their own full
  // display window instead of the first one cutting the second short.
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onDismiss, AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [message, onDismiss]);

  if (!message) return null;

  return (
    <div
      role="alert"
      style={{
        position: 'absolute',
        top: 16,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 30,
        display: 'flex',
        alignItems: 'flex-start',
        gap: 8,
        maxWidth: 420,
        background: '#FDF3EF',
        border: '1px solid #F0997B',
        borderRadius: 10,
        padding: '10px 12px',
        boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
        fontFamily: 'Inter, -apple-system, sans-serif',
      }}
    >
      <AlertTriangle size={16} color="#993C1D" strokeWidth={2} style={{ flexShrink: 0, marginTop: 1 }} />
      <span style={{ fontSize: 12.5, color: '#712B13', lineHeight: 1.5, flex: 1 }}>{message}</span>
      <button
        onClick={onDismiss}
        aria-label="Dismiss"
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          color: '#993C1D',
          display: 'flex',
          padding: 2,
          flexShrink: 0,
        }}
      >
        <X size={14} />
      </button>
    </div>
  );
}
