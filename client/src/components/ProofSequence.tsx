import { useDroppable } from '@dnd-kit/react';
import { AppliedTacticBlock } from './TacticBlock.js';
import type { TacticStep } from '../types.js';

interface ProofSequenceProps {
  steps: TacticStep[];
  selectedStepIndex: number;
  onStepClick: (index: number) => void;
  onRemoveStep: (index: number) => void;
}

export function ProofSequence({
  steps,
  selectedStepIndex,
  onStepClick,
  onRemoveStep,
}: ProofSequenceProps) {
  const { ref, isDropTarget } = useDroppable({
    id: 'proof-sequence',
  });

  return (
    <div
      className="proof-sequence"
      style={{
        flex: 1,
        padding: '16px',
        minWidth: '300px',
      }}
    >
      <h3 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        Your Proof
      </h3>
      <div
        ref={ref}
        style={{
          minHeight: '200px',
          padding: '8px',
          borderRadius: '8px',
          border: `2px dashed ${isDropTarget ? '#3b82f6' : '#d1d5db'}`,
          backgroundColor: isDropTarget ? '#eff6ff' : '#fafafa',
          transition: 'all 150ms ease',
        }}
      >
        {steps.length === 0 && (
          <div style={{ color: '#9ca3af', fontSize: '14px', textAlign: 'center', padding: '40px 16px' }}>
            Drag tactics here to build your proof
          </div>
        )}
        {steps.map((step, index) => (
          <AppliedTacticBlock
            key={step.id}
            tacticId={step.tacticId}
            argument={step.argument}
            isValid={step.isValid}
            errorMessage={step.errorMessage}
            isSelected={selectedStepIndex === index}
            stepIndex={index}
            onClick={() => onStepClick(index)}
            onRemove={() => onRemoveStep(index)}
          />
        ))}
      </div>
    </div>
  );
}
