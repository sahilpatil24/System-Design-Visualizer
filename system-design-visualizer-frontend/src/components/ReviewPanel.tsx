import { useEffect, useState } from 'react';
import { AlertTriangle, BookOpen, CheckCircle2, Gauge, Lightbulb, LoaderCircle, RefreshCw, Sparkles, X } from 'lucide-react';
import { getKnowledgeCard, type KnowledgeCard, type ReviewFinding, type ReviewResponse } from '../api/diagrams';

interface Props {
  open: boolean;
  review: ReviewResponse | null;
  loading: boolean;
  error: string | null;
  token: string | null;
  onRunReview: () => void;
  onForceReview: () => void;
  onClose: () => void;
}

export default function ReviewPanel({ open, review, loading, error, token, onRunReview, onForceReview, onClose }: Props) {
  const [expandedCard, setExpandedCard] = useState<string | null>(null);
  const [card, setCard] = useState<KnowledgeCard | null>(null);
  const [cardLoading, setCardLoading] = useState(false);
  const [cardError, setCardError] = useState<string | null>(null);

  useEffect(() => {
    setExpandedCard(null);
    setCard(null);
    setCardError(null);
  }, [review?.contentKey]);

  const openCard = async (cardId: string) => {
    if (expandedCard === cardId) {
      setExpandedCard(null);
      setCard(null);
      return;
    }
    if (!token) return;
    setExpandedCard(cardId);
    setCard(null);
    setCardError(null);
    setCardLoading(true);
    try {
      setCard(await getKnowledgeCard(cardId, token));
    } catch (reason) {
      setCardError(reason instanceof Error ? reason.message : 'Could not load this reference card.');
    } finally {
      setCardLoading(false);
    }
  };

  return (
    <div style={{
      position: 'absolute', top: 53, right: 0, bottom: 0, width: 410, maxWidth: '100%',
      background: '#FCFCFA', borderLeft: '1px solid #E5E4DE', boxShadow: open ? '-12px 0 32px rgba(0,0,0,0.06)' : 'none',
      transform: open ? 'translateX(0)' : 'translateX(100%)',
      transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 260ms ease',
      display: 'flex', flexDirection: 'column', zIndex: 15,
      fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 18px', borderBottom: '1px solid #E5E4DE', background: '#fff' }}>
        <div style={{ width: 28, height: 28, borderRadius: 8, background: 'linear-gradient(135deg, #EEF2FF, #E0E7FF)', display: 'grid', placeItems: 'center' }}>
          <Sparkles size={15} color="#4F46E5" strokeWidth={2.2} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13.5, fontWeight: 650, color: '#1A1A18', lineHeight: 1.2 }}>AI Architecture Review</div>
          <div style={{ fontSize: 11, color: '#888780', marginTop: 2 }}>Evidence-backed feedback for this saved diagram</div>
        </div>
        <button onClick={onClose} aria-label="Close review" style={{ background: 'transparent', border: 0, cursor: 'pointer', color: '#888780', display: 'flex', padding: 6 }}><X size={16} /></button>
      </header>

      <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
        {loading && <div style={{ display: 'flex', alignItems: 'center', gap: 9, color: '#64748b', fontSize: 12.5, padding: '18px 6px' }}><LoaderCircle size={16} className="review-spin" /> Loading review…</div>}
        {error && <div role="alert" style={{ padding: '12px 14px', background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: 10, marginBottom: 12 }}><p style={{ fontSize: 12.5, color: '#991B1B', margin: 0 }}>{error}</p></div>}

        {!loading && !review && !error && (
          <div style={{ textAlign: 'center', padding: '48px 18px', color: '#888780' }}>
            <Sparkles size={28} color="#C7C5BD" strokeWidth={1.5} style={{ marginBottom: 12 }} />
            <p style={{ fontSize: 14, fontWeight: 650, color: '#4A4945', margin: '0 0 6px' }}>No review saved for this version</p>
            <p style={{ fontSize: 12, margin: '0 auto 18px', lineHeight: 1.5, maxWidth: 290 }}>Run a review to check the graph and retrieve relevant system-design guidance.</p>
            <ActionButton icon={<Sparkles size={14} />} label="Run review" onClick={onRunReview} primary />
          </div>
        )}

        {!loading && review && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ padding: '12px 14px', background: '#F0F7FF', border: '1px solid #D8E8F8', borderRadius: 11 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
                <span style={{ fontSize: 12, fontWeight: 650, color: '#17528c' }}>Up to date for this version</span>
                {review.reviewedAt && <time style={{ fontSize: 10.5, color: '#64748b' }}>{new Date(review.reviewedAt).toLocaleString()}</time>}
              </div>
              {review.summary && <p style={{ fontSize: 12, color: '#42556c', lineHeight: 1.5, margin: '7px 0 0' }}>{review.summary}</p>}
              {review.deterministicOnly && <p style={{ fontSize: 11, color: '#6b5a25', lineHeight: 1.45, margin: '8px 0 0', paddingTop: 8, borderTop: '1px solid #d9e6f2' }}>This review uses deterministic graph checks only. AI explanations or retrieved references were unavailable.</p>}
            </div>

            {review.findings?.length ? review.findings.map((finding, index) => (
              <FindingCard key={`${finding.ruleId}-${finding.nodeIds.join('-')}-${index}`} finding={finding} onOpenCard={openCard} />
            )) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 15px', background: '#fff', border: '1px solid #E5E4DE', borderRadius: 11, color: '#087443', fontSize: 12.5 }}>
                <CheckCircle2 size={16} /> No findings were returned for this diagram.
              </div>
            )}

            {review.strengths?.length > 0 && <SimpleList title="Strengths" icon={<CheckCircle2 size={14} color="#059669" />} items={review.strengths} />}
            {review.alternative && <div style={cardStyle}>
              <CardHeading icon={<Lightbulb size={14} color="#2563EB" />} title="Alternative approach" />
              <p style={bodyStyle}>{review.alternative}</p>
            </div>}
            {!review.findings?.length && !review.alternative && (review.missing?.length > 0 || review.bottlenecks?.length > 0) && (
              <>
                {review.missing?.length > 0 && <SimpleList title="Missing components" icon={<AlertTriangle size={14} color="#D97706" />} items={review.missing} />}
                {review.bottlenecks?.length > 0 && <SimpleList title="Potential bottlenecks" icon={<Gauge size={14} color="#DC2626" />} items={review.bottlenecks} />}
              </>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 4 }}>
              <ActionButton icon={<RefreshCw size={13} />} label="Re-run anyway" onClick={onForceReview} />
            </div>
          </div>
        )}

        {expandedCard && <div aria-live="polite" style={{ position: 'sticky', bottom: 0, marginTop: 12, padding: 14, background: '#fff', border: '1px solid #cbd8e8', borderRadius: 12, boxShadow: '0 8px 28px rgba(15,23,42,.12)' }}>
          {cardLoading ? <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#64748b', fontSize: 12 }}><LoaderCircle size={14} /> Loading reference…</div>
            : cardError ? <p role="alert" style={{ color: '#b42318', fontSize: 12, margin: 0 }}>{cardError}</p>
              : card && <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: '#17528c', fontSize: 12, fontWeight: 650 }}><BookOpen size={14} />{card.title}</div>
                <div style={{ color: '#7b8797', fontSize: 10, marginTop: 4, textTransform: 'capitalize' }}>{card.topic}</div>
                <p style={{ color: '#475569', fontSize: 11.5, lineHeight: 1.55, whiteSpace: 'pre-wrap', margin: '8px 0 0' }}>{card.body}</p>
              </>}
        </div>}
      </div>
      <style>{`.review-spin{animation:review-spin 1s linear infinite}@keyframes review-spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}

function FindingCard({ finding, onOpenCard }: { finding: ReviewFinding; onOpenCard: (cardId: string) => void }) {
  const tone = finding.severity === 'high' ? { text: '#9F1239', bg: '#FFF1F2', border: '#FECDD3' }
    : finding.severity === 'medium' ? { text: '#92400E', bg: '#FFFBEB', border: '#FDE68A' }
      : { text: '#475569', bg: '#F1F5F9', border: '#E2E8F0' };
  return <article style={cardStyle}>
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
      <h3 style={{ color: '#1F2937', fontSize: 13, lineHeight: 1.4, margin: 0 }}>{finding.title}</h3>
      <span style={{ flexShrink: 0, fontSize: 9.5, fontWeight: 700, textTransform: 'uppercase', color: tone.text, background: tone.bg, border: `1px solid ${tone.border}`, padding: '3px 6px', borderRadius: 20 }}>{finding.severity}</span>
    </div>
    <div style={{ fontSize: 10, color: '#728096', marginTop: 6 }}>{finding.source === 'deterministic' ? 'Deterministic check' : 'Reference-backed finding'}{finding.nodeIds.length ? ` · components ${finding.nodeIds.join(', ')}` : ''}</div>
    <p style={bodyStyle}><strong>Evidence:</strong> {finding.evidence}</p>
    <p style={{ ...bodyStyle, marginTop: 6 }}><strong>Recommendation:</strong> {finding.recommendation}</p>
    {finding.citations?.length > 0 && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
      {finding.citations.map((citation) => <button key={citation.cardId} onClick={() => onOpenCard(citation.cardId)} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, border: '1px solid #C9D9EC', borderRadius: 20, background: '#F5F9FF', color: '#17528c', padding: '5px 8px', fontSize: 10.5, cursor: 'pointer' }}><BookOpen size={11} />{citation.title}</button>)}
    </div>}
  </article>;
}

function SimpleList({ title, icon, items }: { title: string; icon: React.ReactNode; items: string[] }) {
  return <div style={cardStyle}>
    <CardHeading icon={icon} title={title} />
    <ul style={{ margin: '10px 0 0', paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6 }}>
      {items.map((item, index) => <li key={`${item}-${index}`} style={{ fontSize: 12, color: '#4B5563', lineHeight: 1.45 }}>{item}</li>)}
    </ul>
  </div>;
}

function CardHeading({ icon, title }: { icon: React.ReactNode; title: string }) {
  return <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#1F2937', fontSize: 12.5, fontWeight: 650 }}>{icon}{title}</div>;
}

function ActionButton({ icon, label, onClick, primary = false }: { icon: React.ReactNode; label: string; onClick: () => void; primary?: boolean }) {
  return <button onClick={onClick} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, border: primary ? '1px solid #174f84' : '1px solid #D6DFEA', borderRadius: 8, padding: '8px 11px', background: primary ? '#17528c' : '#fff', color: primary ? '#fff' : '#35516f', fontSize: 11.5, fontWeight: 650, cursor: 'pointer' }}>{icon}{label}</button>;
}

const cardStyle: React.CSSProperties = { background: '#fff', border: '1px solid #E5E4DE', borderRadius: 12, padding: '13px 14px', boxShadow: '0 1px 3px rgba(0,0,0,.02)' };
const bodyStyle: React.CSSProperties = { fontSize: 11.8, color: '#4B5563', lineHeight: 1.55, margin: '10px 0 0' };
