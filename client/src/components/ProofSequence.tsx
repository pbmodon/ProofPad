import { useDroppable } from '@dnd-kit/react';
import { AppliedTacticBlock } from './TacticBlock.js';
import type { TacticStep, TacticDefinition, ProofState, Goal } from '../types.js';

interface ProofSequenceProps {
  steps: TacticStep[];
  allowedTactics: TacticDefinition[];
  selectedStepIndex: number;
  initialState: ProofState | null;
  proofStates: ProofState[];
  isComplete: boolean;
  isProcessing: boolean;
  onStepClick: (index: number) => void;
  onRemoveStep: (index: number) => void;
}

function GoalDisplay({ goal, solved }: { goal: Goal; solved?: boolean }) {
  return (
    <div style={{
      padding: '6px 10px',
      opacity: solved ? 0.6 : 1,
    }}>
      {goal.hypotheses.length > 0 && (
        <div style={{ marginBottom: '4px' }}>
          {goal.hypotheses.map((hyp, hi) => (
            <div key={hi} style={{
              fontSize: '12px',
              fontFamily: 'monospace',
              color: '#475569',
              padding: '1px 0',
              lineHeight: 1.5,
              textDecoration: solved ? 'line-through' : 'none',
            }}>
              <span style={{ color: '#2563eb' }}>{hyp.name}</span>
              <span style={{ color: '#94a3b8' }}> : </span>
              <span>{hyp.type}</span>
            </div>
          ))}
        </div>
      )}
      <div style={{
        borderTop: goal.hypotheses.length > 0 ? '1px solid #e2e8f0' : 'none',
        paddingTop: goal.hypotheses.length > 0 ? '4px' : '0',
        fontSize: '12px',
        fontFamily: 'monospace',
        lineHeight: 1.5,
        textDecoration: solved ? 'line-through' : 'none',
      }}>
        <span style={{ color: '#94a3b8' }}>{'\u22a2'} </span>
        <span style={{ fontWeight: 600, color: solved ? '#6b7280' : '#1e293b' }}>{goal.target}</span>
      </div>
    </div>
  );
}

interface InlineProofStateProps {
  state: ProofState;
  previousState?: ProofState | null;
  label?: string;
}

function InlineProofState({ state, previousState, label }: InlineProofStateProps) {
  // Tactic completed the proof — show what was solved
  if (state.isComplete && previousState && previousState.goals.length > 0) {
    return (
      <div style={{
        margin: '2px 0 6px 28px',
        borderRadius: '6px',
        backgroundColor: '#ecfdf5',
        border: '1px solid #6ee7b7',
        overflow: 'hidden',
      }}>
        <div style={{
          padding: '4px 10px',
          fontSize: '11px',
          fontWeight: 600,
          color: '#065f46',
          backgroundColor: '#d1fae5',
          borderBottom: '1px solid #6ee7b7',
        }}>
          Goal solved
        </div>
        {previousState.goals.map((goal, gi) => (
          <GoalDisplay key={gi} goal={goal} solved />
        ))}
      </div>
    );
  }

  // Completed but no previous state to show
  if (state.isComplete) {
    return (
      <div style={{
        padding: '8px 12px',
        margin: '2px 0 6px 28px',
        borderRadius: '6px',
        backgroundColor: '#ecfdf5',
        border: '1px solid #6ee7b7',
        fontSize: '13px',
        fontWeight: 600,
        color: '#065f46',
      }}>
        No remaining goals
      </div>
    );
  }

  // No goals but not marked complete (still loading or error)
  if (state.goals.length === 0) {
    return (
      <div style={{
        margin: '2px 0 6px 28px',
        padding: '8px 12px',
        borderRadius: '6px',
        backgroundColor: '#fefce8',
        border: '1px solid #fde68a',
        fontSize: '12px',
        color: '#92400e',
        fontStyle: 'italic',
      }}>
        {label ? 'Waiting for proof state...' : 'No remaining goals from this step'}
      </div>
    );
  }

  // Normal state with remaining goals
  return (
    <div style={{
      margin: '2px 0 6px 28px',
      borderRadius: '6px',
      backgroundColor: '#f8fafc',
      border: '1px solid #e2e8f0',
      overflow: 'hidden',
    }}>
      {label && (
        <div style={{
          padding: '4px 10px',
          fontSize: '11px',
          fontWeight: 600,
          color: '#94a3b8',
          textTransform: 'uppercase',
          letterSpacing: '0.04em',
          backgroundColor: '#f1f5f9',
          borderBottom: '1px solid #e2e8f0',
        }}>
          {label}
        </div>
      )}
      {state.goals.map((goal, gi) => (
        <div key={goal.id} style={{
          borderBottom: gi < state.goals.length - 1 ? '1px solid #e2e8f0' : 'none',
        }}>
          <GoalDisplay goal={goal} />
        </div>
      ))}
    </div>
  );
}

export function ProofSequence({
  steps,
  allowedTactics,
  selectedStepIndex,
  initialState,
  proofStates,
  isComplete,
  isProcessing,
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
        minWidth: '360px',
        overflowY: 'auto',
      }}
    >
      <h3 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        Your Proof
      </h3>

      {/* Initial state — always show what we're starting with */}
      {initialState && (
        <InlineProofState state={initialState} label="Initial Goal" />
      )}

      <div
        ref={ref}
        style={{
          minHeight: '120px',
          padding: '8px',
          borderRadius: '8px',
          border: `2px dashed ${isDropTarget ? '#3b82f6' : '#d1d5db'}`,
          backgroundColor: isDropTarget ? '#eff6ff' : '#fafafa',
          transition: 'all 150ms ease',
        }}
      >
        {steps.length === 0 && (
          <div style={{ color: '#9ca3af', fontSize: '14px', textAlign: 'center', padding: '32px 16px' }}>
            Drag tactics here to build your proof
          </div>
        )}
        {steps.map((step, index) => {
          const stateAfterStep = proofStates[index] ?? null;
          const stateBefore = index === 0 ? initialState : (proofStates[index - 1] ?? null);
          const tacticDef = allowedTactics.find(t => t.id === step.tacticId);
          return (
            <div key={step.id}>
              <AppliedTacticBlock
                tacticId={step.tacticId}
                displayName={tacticDef?.name}
                argument={step.argument}
                isValid={step.isValid}
                errorMessage={step.errorMessage}
                isSelected={selectedStepIndex === index}
                stepIndex={index}
                onClick={() => onStepClick(index)}
                onRemove={() => onRemoveStep(index)}
              />
              {/* Show proof state after this step, with previous state for context */}
              {stateAfterStep && (
                <InlineProofState state={stateAfterStep} previousState={stateBefore} />
              )}
              {/* Show processing indicator on the last step if checking */}
              {isProcessing && index === steps.length - 1 && !stateAfterStep && (
                <div style={{
                  margin: '2px 0 6px 28px',
                  fontSize: '12px',
                  color: '#94a3b8',
                  fontStyle: 'italic',
                }}>
                  Checking...
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Final completion banner */}
      {isComplete && (
        <div style={{
          marginTop: '12px',
          padding: '12px 16px',
          borderRadius: '8px',
          backgroundColor: '#ecfdf5',
          border: '1px solid #6ee7b7',
          color: '#065f46',
          fontWeight: 600,
          fontSize: '15px',
          textAlign: 'center',
        }}>
          Proof Complete!
        </div>
      )}
    </div>
  );
}
