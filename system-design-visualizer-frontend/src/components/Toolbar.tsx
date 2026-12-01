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
  Share2, Users, Search, Undo2, Redo2, History, Globe2, LockKeyhole, Link2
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
  onSearch: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onShowVersions: () => void;
  hasSavedDiagram: boolean;
  isOwner: boolean;
  isPublic: boolean;
  onToggleVisibility: () => void;
  onCopyPublicLink: () => void;
  participants: string[];
}

export default function Toolbar({
  diagramName, onDiagramNameChange, onNew, onOpenTemplates, onOpenDiagrams,
  onSave, onExportPng, onExportSvg, onReview, saveStatus, username, onLogout, onShare, onJoin,
  onSearch, onUndo, onRedo, canUndo, canRedo, onShowVersions, hasSavedDiagram,
  isOwner, isPublic, onToggleVisibility, onCopyPublicLink, participants,
}: Props) {
  const [exportOpen, setExportOpen] = useState(false);
  const [nameFocused, setNameFocused] = useState(false);
  const [nameHovered, setNameHovered] = useState(false);


  return (
    <div
      style={{
        display: 'flex', alignItems: 'center', gap: 7, padding: '9px 12px', flexWrap: 'wrap',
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
      <ToolbarButton icon={<Search size={14} />} label="Search" onClick={onSearch} title="Search diagrams and users" />

      <div style={{ display: 'flex', gap: 3, padding: 2, border: '1px solid #E5E4DE', borderRadius: 8 }}>
        <ToolbarButton icon={<Undo2 size={14} />} label="" onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl+Z)" />
        <ToolbarButton icon={<Redo2 size={14} />} label="" onClick={onRedo} disabled={!canRedo} title="Redo (Ctrl+Shift+Z)" />
      </div>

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
      {isOwner && hasSavedDiagram && <ToolbarButton icon={isPublic ? <Globe2 size={14} /> : <LockKeyhole size={14} />} label={isPublic ? 'Public' : 'Private'} onClick={onToggleVisibility} title="Change diagram visibility" />}
      {isOwner && isPublic && hasSavedDiagram && <ToolbarButton icon={<Link2 size={14} />} label="Copy link" onClick={onCopyPublicLink} title="Copy the read-only public link" />}
      {hasSavedDiagram && <ToolbarButton icon={<History size={14} />} label="History" onClick={onShowVersions} />}

      <span style={{ fontSize: 10.5, color: '#B4B2A9', width: 84 }}>{saveStatus}</span>

      {participants.length > 0 && <PresenceBar participants={participants} />}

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

function PresenceBar({ participants }: { participants: string[] }) {
  const shown = participants.slice(0, 3);
  return (
    <div title={`Online: ${participants.join(', ')}`} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '3px 7px 3px 4px', border: '1px solid #d9eee4', borderRadius: 18, background: '#f2fbf6' }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#16a06a', boxShadow: '0 0 0 3px #d8f3e5' }} />
      <div style={{ display: 'flex', paddingLeft: 2 }}>{shown.map((person, index) => <span key={person} title={person} style={{ width: 22, height: 22, marginLeft: index ? -5 : 0, border: '2px solid white', borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 9, fontWeight: 700, color: '#155e45', background: ['#c9f1de', '#dbeafe', '#ede9fe'][index] }}>{Array.from(person)[0]?.toUpperCase()}</span>)}</div>
      <span style={{ fontSize: 10, color: '#247354', fontWeight: 600 }}>{participants.length} online</span>
    </div>
  );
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
  icon, label, onClick, variant = 'ghost', trailing, title, disabled = false,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  variant?: 'ghost' | 'primary' | 'ai';
  trailing?: React.ReactNode;
  title?: string;
  disabled?: boolean;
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
      disabled={disabled}
      onMouseEnter={() => { if (!disabled) setHover(true); }}
      onMouseLeave={() => setHover(false)}
      title={title}
      style={{ ...base, ...variants[variant], opacity: disabled ? 0.4 : 1, cursor: disabled ? 'not-allowed' : 'pointer' }}
    >
      {icon}
      {label}
      {trailing}
    </button>
  );
}
