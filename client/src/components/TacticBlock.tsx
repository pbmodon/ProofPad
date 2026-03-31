import type { TacticDefinition } from '../types.js';

interface TacticBlockProps {
  tactic: TacticDefinition;
  isDragging?: boolean;
  showDescription?: boolean;
}

export function TacticBlock({ tactic, isDragging, showDescription = true }: TacticBlockProps) {
  return (
    <div
      className={`tactic-block ${isDragging ? 'tactic-block--dragging' : ''}`}
      style={{
        padding: '8px 12px',
        margin: '4px',
        borderRadius: '6px',
        backgroundColor: isDragging ? '#e0e7ff' : '#f0f4ff',
        border: '1px solid #c7d2fe',
        cursor: 'grab',
        opacity: isDragging ? 0.5 : 1,
        userSelect: 'none',
      }}
    >
      <div style={{ fontWeight: 600, fontSize: '14px', color: '#312e81' }}>
        {tactic.name}
      </div>
      {showDescription && (
        <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '2px' }}>
          {tactic.description}
        </div>
      )}
    </div>
  );
}

interface AppliedTacticBlockProps {
  tacticId: string;
  displayName?: string;
  argument: string | null;
  isValid: boolean;
  errorMessage: string | null;
  isSelected?: boolean;
  stepIndex: number;
  onClick?: () => void;
  onRemove?: () => void;
}

export function AppliedTacticBlock({
  tacticId,
  displayName,
  argument,
  isValid,
  errorMessage,
  isSelected,
  stepIndex,
  onClick,
  onRemove,
}: AppliedTacticBlockProps) {
  const name = displayName ?? tacticId;
  const displayText = argument ? `${name} ${argument}` : name;

  return (
    <div
      className={`applied-tactic ${isSelected ? 'applied-tactic--selected' : ''}`}
      onClick={onClick}
      style={{
        padding: '8px 12px',
        margin: '4px 0',
        borderRadius: '6px',
        backgroundColor: !isValid ? '#fef2f2' : isSelected ? '#eff6ff' : '#ffffff',
        border: `2px solid ${!isValid ? '#ef4444' : isSelected ? '#3b82f6' : '#e5e7eb'}`,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
      }}
    >
      <span style={{ fontSize: '12px', color: '#9ca3af', minWidth: '20px' }}>
        {stepIndex + 1}.
      </span>
      <span style={{ fontWeight: 600, fontSize: '14px', flex: 1, color: !isValid ? '#dc2626' : '#1f2937' }}>
        {displayText}
      </span>
      {!isValid && errorMessage && (
        <span
          title={errorMessage}
          style={{ fontSize: '12px', color: '#ef4444' }}
        >
          {'\u26a0'}
        </span>
      )}
      {onRemove && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontSize: '16px',
            color: '#9ca3af',
            padding: '0 4px',
          }}
          title="Remove tactic"
        >
          {'\u00d7'}
        </button>
      )}
    </div>
  );
}
