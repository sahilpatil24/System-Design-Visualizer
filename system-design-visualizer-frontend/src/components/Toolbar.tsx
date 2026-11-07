// The bar across the top of the app. Same "dumb" pattern as before — just
// renders buttons and calls props — but now with hover states, a combined
// Export dropdown instead of two separate buttons, and visual weight on
// the two actions that matter most (Save, Review).

import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Save, LayoutTemplate, FolderOpen, LogOut, FilePlus,
  Download, ChevronDown, Sparkles,
  // add to the lucide-react import:
  Share2, Users 
} from 'lucide-react';

interface Props {
  diagramName: string;
  onDiagramNameChange: (name: string) => void;
  onNew: () => void;
  onOpenTemplates: () => void;
  onOpenDiagrams: () => void;
  onSave: () => void;
  onExportPng: () => void;
  onExportSvg: () => void;
  onReview: () => void;
  saveStatus: string;
  username: string | null;
  onLogout: () => void;
  // add to Props interface: -- real time collaboration
  onShare: () => void;
  onJoin: () => void;
}

export default function Toolbar({
  diagramName, onDiagramNameChange, onNew, onOpenTemplates, onOpenDiagrams,
  onSave, onExportPng, onExportSvg, onReview, saveStatus, username, onLogout, onShare, onJoin,
}: Props) {
  const [exportOpen, setExportOpen] = useState(false);
  const [nameFocused, setNameFocused] = useState(false);
  const [nameHovered, setNameHovered] = useState(false);


  return (
    <div
      style={{
        display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px',
        borderBottom: '1px solid #E5E4DE', background: '#FCFCFA',
        fontFamily: 'Inter, -apple-system, sans-serif',
      }}
    >
      <input
        value={diagramName}
        onChange={(e) => onDiagramNameChange(e.target.value)}
        onFocus={() => setNameFocused(true)}
        onBlur={() => setNameFocused(false)}
        onMouseEnter={() => setNameHovered(true)}
        onMouseLeave={() => setNameHovered(false)}
        placeholder="Untitled diagram"
        style={{
          fontSize: 14, fontWeight: 600, background: 'transparent',
          outline: 'none', color: '#242422', width: 190, padding: '5px 9px',
          borderRadius: 7,
          border: `2px solid ${nameFocused ? '#185FA5' : nameHovered ? '#D3D1C7' : '#E5E4DE'}`,
          boxShadow: nameFocused ? '0 0 0 5px rgba(24,95,165,0.12)' : 'none',
          transition: 'border-color 150ms ease, box-shadow 150ms ease',
        }}
      />

      <div style={{ flex: 1 }} />

      <ToolbarButton icon={<FilePlus size={14} />} label="New" onClick={onNew} />
      <ToolbarButton icon={<LayoutTemplate size={14} />} label="Templates" onClick={onOpenTemplates} />
      <ToolbarButton icon={<FolderOpen size={14} />} label="My diagrams" onClick={onOpenDiagrams} />

      <Divider />

      <div style={{ position: 'relative' }}>
        <ToolbarButton
          icon={<Download size={14} />}
          label="Export"
          trailing={<ChevronDown size={12} style={{ transform: exportOpen ? 'rotate(180deg)' : 'none', transition: 'transform 150ms' }} />}
          onClick={() => setExportOpen((v) => !v)}
        />
        {exportOpen && (
          <>
            <div onClick={() => setExportOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 20 }} />
            <div
              style={{
                position: 'absolute', top: '110%', right: 0, background: '#fff',
                border: '1px solid #E5E4DE', borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                overflow: 'hidden', zIndex: 21, minWidth: 140,
              }}
            >
              <DropdownItem label="Export as PNG" onClick={() => { onExportPng(); setExportOpen(false); }} />
              <DropdownItem label="Export as SVG" onClick={() => { onExportSvg(); setExportOpen(false); }} />
            </div>
          </>
        )}
      </div>

      <ToolbarButton
        icon={<Sparkles size={14} />}
        label="Review"
        variant="ai"
        onClick={onReview}
      />

      <ToolbarButton
        icon={<Save size={14} />}
        label="Save"
        variant="primary"
        onClick={onSave}
      />

      {/* // add buttons, near the Review button: */}
      <ToolbarButton icon={<Share2 size={14} />} label="Share" onClick={onShare} />
      <ToolbarButton icon={<Users size={14} />} label="Join" onClick={onJoin} />

      <span style={{ fontSize: 10.5, color: '#B4B2A9', width: 84 }}>{saveStatus}</span>

      <Divider />

      {/* <span style={{ fontSize: 12, color: '#5F5E5A', fontWeight: 500 }}>{username}</span> */}
      <Link to="/profile" style={{ fontSize: 12, color: '#5F5E5A', fontWeight: 500, textDecoration: 'none' }}>
        {username}
      </Link>
      <ToolbarButton icon={<LogOut size={14} />} label="" onClick={onLogout} title="Log out" />
    </div>
  );
}

function Divider() {
  return <div style={{ width: 1, height: 22, background: '#E5E4DE', margin: '0 4px' }} />;
}

function DropdownItem({ label, onClick }: { label: string; onClick: () => void }) {
  const [hover, setHover] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'block', width: '100%', textAlign: 'left', padding: '9px 12px',
        border: 'none', background: hover ? '#F1EFE8' : '#fff', cursor: 'pointer',
        fontSize: 12.5, color: '#2C2C2A',
      }}
    >
      {label}
    </button>
  );
}

function ToolbarButton({
  icon, label, onClick, variant = 'ghost', trailing, title,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  variant?: 'ghost' | 'primary' | 'ai';
  trailing?: React.ReactNode;
  title?: string;
}) {
  const [hover, setHover] = useState(false);

  const base: React.CSSProperties = {
    display: 'flex', alignItems: 'center', gap: 6, padding: '7px 12px',
    borderRadius: 8, fontSize: 12.5, fontWeight: 500, cursor: 'pointer',
    border: '1px solid transparent', transition: 'all 150ms ease',
  };

  const variants: Record<string, React.CSSProperties> = {
    ghost: {
      background: hover ? '#F1EFE8' : 'transparent',
      color: '#2C2C2A',
      border: `1px solid ${hover ? '#D3D1C7' : '#E5E4DE'}`,
    },
    primary: {
      background: hover ? '#0C447C' : '#185FA5',
      color: '#fff',
      boxShadow: hover ? '0 2px 8px rgba(24,95,165,0.35)' : '0 1px 3px rgba(24,95,165,0.25)',
    },
    ai: {
      background: hover
        ? 'linear-gradient(135deg, #6D4FC9, #185FA5)'
        : 'linear-gradient(135deg, #7C5CE0, #2874BE)',
      color: '#fff',
      boxShadow: hover ? '0 2px 10px rgba(109,79,201,0.4)' : '0 1px 4px rgba(109,79,201,0.25)',
    },
  };

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      title={title}
      style={{ ...base, ...variants[variant] }}
    >
      {icon}
      {label}
      {trailing}
    </button>
  );
}