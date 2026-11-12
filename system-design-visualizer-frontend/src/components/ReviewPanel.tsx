import { X, Sparkles, AlertTriangle, Gauge, Lightbulb, CheckCircle2 } from 'lucide-react';
import type { ReviewResponse } from '../api/diagrams';

interface Props {
  open: boolean;
  review: ReviewResponse | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
}

// const styleTag = (
//   <style>{`
//     @keyframes shimmer {
//       0% { opacity: 0.4; }
//       50% { opacity: 0.85; }
//       100% { opacity: 0.4; }
//     }
//     @keyframes slideIn {
//       from { opacity: 0; transform: translateY(6px); }
//       to { opacity: 1; transform: translateY(0); }
//     }
//   `}</style>
// );

const styleTag = (
  <style>{`
    @keyframes shimmer {
      0% { opacity: 0.4; }
      50% { opacity: 0.9; }
      100% { opacity: 0.4; }
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(4px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `}</style>
);

export default function ReviewPanel({ open, review, loading, error, onClose }: Props) {
  return (
    <div
      style={{
        position: 'absolute',
        top: 53, // Offset to sit directly below the Toolbar
        right: 0,
        bottom: 0,
        width: 380,
        background: '#FCFCFA',
        borderLeft: '1px solid #E5E4DE',
        boxShadow: open ? '-12px 0 32px rgba(0,0,0,0.06)' : 'none',
        transform: open ? 'translateX(0)' : 'translateX(100%)',
        transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 260ms ease',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 15,
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '14px 18px',
          borderBottom: '1px solid #E5E4DE',
          background: '#FFFFFF',
        }}
      >
        <div
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            background: 'linear-gradient(135deg, #EEF2FF, #E0E7FF)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Sparkles size={15} color="#4F46E5" strokeWidth={2.2} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13.5, fontWeight: 650, color: '#1A1A18', lineHeight: 1.2 }}>
            AI Architecture Review
          </div>
          <div style={{ fontSize: 11, color: '#888780', marginTop: 2 }}>
            Automated feedback on system design
          </div>
        </div>
        <button
          onClick={onClose}
          style={{
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            color: '#888780',
            display: 'flex',
            padding: 6,
            borderRadius: 6,
            transition: 'background 150ms ease',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = '#F1EFE8')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
        >
          <X size={16} />
        </button>
      </div>

      {/* Body */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
        {/* {loading && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '8px 4px' }}>
            {styleTag}
            <div style={{ height: 12, background: '#EAE8E1', borderRadius: 6, width: '75%', animation: 'shimmer 1.4s infinite ease-in-out' }} />
            <div style={{ height: 12, background: '#EAE8E1', borderRadius: 6, width: '55%', animation: 'shimmer 1.4s infinite ease-in-out 0.15s' }} />
            <div style={{ height: 12, background: '#EAE8E1', borderRadius: 6, width: '85%', animation: 'shimmer 1.4s infinite ease-in-out 0.3s' }} />
            <div style={{ height: 12, background: '#EAE8E1', borderRadius: 6, width: '40%', animation: 'shimmer 1.4s infinite ease-in-out 0.45s' }} />
            <p style={{ fontSize: 12, fontWeight: 500, color: '#888780', marginTop: 8 }}>Analyzing architecture pattern & trade-offs…</p>
          </div>
        )} */}
        {/* // in the loading block, add animation to each skeleton bar: */}
        {loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {styleTag}
          <div style={{ height: 10, background: '#EDEBE3', borderRadius: 4, width: '80%', animation: 'shimmer 1.4s ease infinite' }} />
          <div style={{ height: 10, background: '#EDEBE3', borderRadius: 4, width: '60%', animation: 'shimmer 1.4s ease infinite 0.15s' }} />
          <div style={{ height: 10, background: '#EDEBE3', borderRadius: 4, width: '70%', animation: 'shimmer 1.4s ease infinite 0.3s' }} />
          <p style={{ fontSize: 12, color: '#888780', marginTop: 10 }}>Reviewing your diagram…</p>
        </div>
        )}

        {error && (
          <div style={{ padding: '14px 16px', background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: 10 }}>
            <p style={{ fontSize: 12.5, fontWeight: 500, color: '#991B1B', margin: 0 }}>{error}</p>
          </div>
        )}

        {/* {review && !loading && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, animation: 'slideIn 280ms cubic-bezier(0.16, 1, 0.3, 1)' }}>
            {styleTag} */}

            {review && !loading && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18, animation: 'fadeIn 300ms ease' }}>
              {styleTag}
              
            <ReviewCard
              icon={<AlertTriangle size={13} color="#D97706" strokeWidth={2.2} />}
              title="Missing Components"
              count={review.missing.length}
              tint="#FEF3C7"
              borderColor="#FCD34D"
              items={review.missing}
              empty="No missing components detected."
            />

            <ReviewCard
              icon={<Gauge size={13} color="#DC2626" strokeWidth={2.2} />}
              title="Potential Bottlenecks"
              count={review.bottlenecks.length}
              tint="#FEE2E2"
              borderColor="#FCA5A5"
              items={review.bottlenecks}
              empty="No major performance bottlenecks flagged."
            />

            {/* Alternative Approach Card */}
            <div
              style={{
                background: '#FFFFFF',
                border: '1px solid #E5E4DE',
                borderRadius: 12,
                padding: '14px 16px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <div
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 6,
                    background: '#DBEAFE',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Lightbulb size={13} color="#2563EB" strokeWidth={2.2} />
                </div>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#1F2937' }}>Alternative Approach</span>
              </div>
              <p style={{ fontSize: 12.5, color: '#4B5563', lineHeight: 1.55, margin: 0 }}>
                {review.alternative || 'No alternative approach suggested for this layout.'}
              </p>
            </div>
          </div>
        )}

        {!review && !loading && !error && (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: '#888780' }}>
            <Sparkles size={28} color="#C7C5BD" strokeWidth={1.5} style={{ marginBottom: 12 }} />
            <p style={{ fontSize: 13, fontWeight: 500, color: '#4A4945', margin: '0 0 4px 0' }}>No Review Generated Yet</p>
            <p style={{ fontSize: 12, margin: 0, lineHeight: 1.4 }}>Save your diagram and click <strong>Review</strong> in the toolbar to generate feedback.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function ReviewCard({
  icon,
  title,
  count,
  tint,
  borderColor,
  items,
  empty,
}: {
  icon: React.ReactNode;
  title: string;
  count: number;
  tint: string;
  borderColor: string;
  items: string[];
  empty: string;
}) {
  return (
    <div
      style={{
        background: '#FFFFFF',
        border: '1px solid #E5E4DE',
        borderRadius: 12,
        padding: '14px 16px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: 6,
              background: tint,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {icon}
          </div>
          <span style={{ fontSize: 13, fontWeight: 600, color: '#1F2937' }}>{title}</span>
        </div>
        {items.length > 0 && (
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              background: tint,
              color: '#374151',
              padding: '2px 7px',
              borderRadius: 12,
              border: `1px solid ${borderColor}`,
            }}
          >
            {count}
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#059669', fontSize: 12 }}>
          <CheckCircle2 size={13} color="#059669" />
          <span>{empty}</span>
        </div>
      ) : (
        <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {items.map((item, i) => (
            <li key={i} style={{ fontSize: 12.5, color: '#374151', lineHeight: 1.45 }}>
              {item}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}