import { useDraggable } from '@dnd-kit/react';
import { TacticBlock } from './TacticBlock.js';
import type { TacticDefinition } from '../types.js';

interface DraggableTacticProps {
  tactic: TacticDefinition;
}

function DraggableTactic({ tactic }: DraggableTacticProps) {
  const { ref, isDragging } = useDraggable({
    id: `palette-${tactic.id}`,
    data: { type: 'tactic', tactic },
  });

  return (
    <div ref={ref}>
      <TacticBlock tactic={tactic} isDragging={isDragging} />
    </div>
  );
}

interface TacticPaletteProps {
  tactics: TacticDefinition[];
}

export function TacticPalette({ tactics }: TacticPaletteProps) {
  return (
    <div
      className="tactic-palette"
      style={{
        padding: '16px',
        borderRight: '1px solid #e5e7eb',
        minWidth: '220px',
        maxWidth: '280px',
        overflowY: 'auto',
      }}
    >
      <h3 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        Available Tactics
      </h3>
      {tactics.map(tactic => (
        <DraggableTactic key={tactic.id} tactic={tactic} />
      ))}
      {tactics.length === 0 && (
        <div style={{ color: '#9ca3af', fontSize: '14px' }}>
          No tactics available
        </div>
      )}
    </div>
  );
}
