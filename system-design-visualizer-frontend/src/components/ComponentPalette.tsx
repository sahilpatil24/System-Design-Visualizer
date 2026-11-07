// The left sidebar. Lists every component type from componentTypes.ts,
// grouped by category, and makes each one draggable onto the canvas.
//
// How the drag works: when you start dragging a palette item, we stash the
// component's `type` string (e.g. "server") inside the browser's native
// drag event using `dataTransfer`. When you drop it on the canvas, App.tsx
// reads that string back out and creates a new node of that type. This is
// the standard pattern react-flow's own docs recommend for drag-and-drop.

import { COMPONENT_TYPES } from '../data/componentTypes';

const CATEGORY_LABELS: Record<string, string> = {
  edge: 'Edge',
  compute: 'Compute',
  data: 'Data',
};

export default function ComponentPalette() {
  // Group the flat COMPONENT_TYPES list into { edge: [...], compute: [...], data: [...] }
  // so we can render one section per category.
  const grouped = COMPONENT_TYPES.reduce<Record<string, typeof COMPONENT_TYPES>>((acc, c) => {
    (acc[c.category] ??= []).push(c);
    return acc;
  }, {});

  const onDragStart = (event: React.DragEvent, type: string) => {
    event.dataTransfer.setData('application/reactflow', type);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div
      style={{
        width: 170,
        borderRight: '1px solid #E5E4DE',
        background: '#F1EFE8',
        padding: '14px 10px',
        overflowY: 'auto',
      }}
    >
      {Object.entries(grouped).map(([category, items]) => (
        <div key={category} style={{ marginBottom: 14 }}>
          <div
            style={{
              fontSize: 11,
              color: '#888780',
              fontWeight: 500,
              letterSpacing: 0.3,
              marginBottom: 6,
              textTransform: 'uppercase',
            }}
          >
            {CATEGORY_LABELS[category]}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {items.map((c) => {
              const Icon = c.icon;
              return (
                <div
                  key={c.type}
                  draggable
                  onDragStart={(e) => onDragStart(e, c.type)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '7px 8px',
                    background: '#fff',
                    border: '1px solid #D3D1C7',
                    borderRadius: 8,
                    fontSize: 12.5,
                    color: '#2C2C2A',
                    cursor: 'grab',
                  }}
                >
                  <Icon size={15} color={c.color} strokeWidth={2} />
                  {c.label}
                </div>
              );
            })}
          </div>
        </div>
      ))}
      <p style={{ fontSize: 11, color: '#B4B2A9', marginTop: 8, lineHeight: 1.4 }}>
        Drag a component onto the canvas to add it.
      </p>
    </div>
  );
}
