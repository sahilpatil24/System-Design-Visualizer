// A simple modal overlay listing the starter templates from templates.ts.
// Clicking a card calls `onSelect` with that template's id — App.tsx does
// the actual work of loading it onto the canvas. This component only
// handles displaying the choices and closing itself.

import { TEMPLATES } from '../data/templates';

interface Props {
  onSelect: (templateId: string) => void;
  onClose: () => void;
}

export default function TemplateGallery({ onSelect, onClose }: Props) {
  return (
    // The dark overlay behind the modal. Clicking it closes the gallery.
    <div
      onClick={onClose}
      style={{
        position: 'absolute',
        inset: 0,
        background: 'rgba(30,29,26,0.35)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 20,
      }}
    >
      {/* stopPropagation so clicking inside the card doesn't trigger onClose */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#fff',
          borderRadius: 12,
          padding: 20,
          width: 460,
          maxWidth: '90%',
          boxShadow: '0 12px 40px rgba(0,0,0,0.18)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <span style={{ fontSize: 15, fontWeight: 600, color: '#2C2C2A' }}>Start from a template</span>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: '#888780' }}
          >
            ×
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              onClick={() => onSelect(t.id)}
              style={{
                textAlign: 'left',
                border: '1px solid #E5E4DE',
                borderRadius: 10,
                padding: 12,
                background: '#FAFAF8',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: 13.5, fontWeight: 600, color: '#2C2C2A', marginBottom: 4 }}>{t.name}</div>
              <div style={{ fontSize: 11.5, color: '#888780', lineHeight: 1.4 }}>{t.description}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
