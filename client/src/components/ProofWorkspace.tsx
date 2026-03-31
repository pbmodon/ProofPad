import { useCallback, useState } from 'react';
import { DragDropProvider } from '@dnd-kit/react';
import { TacticPalette } from './TacticPalette.js';
import { ProofSequence } from './ProofSequence.js';
import { ProofStatePanel } from './ProofStatePanel.js';
import { CompletionBanner } from './CompletionBanner.js';
import { useProofState } from '../hooks/useProofState.js';
import type { TacticDefinition, ProofState, TacticStepResult } from '../types.js';

interface ProofWorkspaceProps {
  allowedTactics: TacticDefinition[];
  initialState: ProofState | null;
  proofStates: ProofState[];
  stepResults: TacticStepResult[];
  isComplete: boolean;
  isProcessing: boolean;
  sendTactics: (steps: { tacticId: string; argument: string | null }[]) => void;
}

export function ProofWorkspace({
  allowedTactics,
  initialState,
  proofStates,
  stepResults,
  isComplete,
  isProcessing,
  sendTactics,
}: ProofWorkspaceProps) {
  const {
    steps,
    selectedStepIndex,
    currentDisplayState,
    addTactic,
    removeTactic,
    reorderTactic: _reorderTactic,
    setSelectedStep,
  } = useProofState(proofStates, stepResults, isComplete, initialState, sendTactics);

  const [argumentPrompt, setArgumentPrompt] = useState<{
    tacticId: string;
    tactic: TacticDefinition;
  } | null>(null);

  const handleDragEnd = useCallback(
    (event: { operation: { source?: { data?: { type?: string; tactic?: TacticDefinition } } | null; target?: { id?: string | number } | null } }) => {
      const { source, target } = event.operation;
      if (!source?.data || !target) return;

      const data = source.data as { type?: string; tactic?: TacticDefinition };
      if (data.type !== 'tactic' || !data.tactic) return;
      if (target.id !== 'proof-sequence') return;

      const tactic = data.tactic;

      if (tactic.requiresArgument) {
        setArgumentPrompt({ tacticId: tactic.id, tactic });
      } else {
        addTactic(tactic.id, null);
      }
    },
    [addTactic]
  );

  const handleArgumentSubmit = useCallback(
    (argument: string) => {
      if (argumentPrompt) {
        addTactic(argumentPrompt.tacticId, argument);
        setArgumentPrompt(null);
      }
    },
    [argumentPrompt, addTactic]
  );

  const handleArgumentCancel = useCallback(() => {
    setArgumentPrompt(null);
  }, []);

  // Get available hypotheses for argument dropdown
  const availableHypotheses = currentDisplayState?.goals?.[0]?.hypotheses ?? [];

  return (
    <DragDropProvider onDragEnd={handleDragEnd}>
      <CompletionBanner isComplete={isComplete} />
      <div
        className="proof-workspace"
        style={{
          display: 'flex',
          height: 'calc(100vh - 120px)',
          overflow: 'hidden',
        }}
      >
        <TacticPalette tactics={allowedTactics} />
        <ProofSequence
          steps={steps}
          allowedTactics={allowedTactics}
          selectedStepIndex={selectedStepIndex}
          initialState={initialState}
          proofStates={proofStates}
          isComplete={isComplete}
          isProcessing={isProcessing}
          onStepClick={setSelectedStep}
          onRemoveStep={removeTactic}
        />
        <ProofStatePanel
          state={currentDisplayState}
          isComplete={isComplete}
          isProcessing={isProcessing}
          selectedStepIndex={selectedStepIndex}
        />
      </div>

      {/* Argument prompt modal */}
      {argumentPrompt && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
          onClick={handleArgumentCancel}
        >
          <div
            style={{
              backgroundColor: '#fff',
              borderRadius: '12px',
              padding: '24px',
              minWidth: '320px',
              boxShadow: '0 4px 24px rgba(0,0,0,0.15)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 12px 0', fontSize: '16px' }}>
              {argumentPrompt.tactic.name}
            </h3>
            <p style={{ margin: '0 0 16px 0', fontSize: '14px', color: '#6b7280' }}>
              {argumentPrompt.tactic.description}
            </p>

            {argumentPrompt.tactic.argumentType === 'hypothesis' && availableHypotheses.length > 0 ? (
              <div>
                <label style={{ fontSize: '14px', color: '#374151', display: 'block', marginBottom: '8px' }}>
                  Select a hypothesis:
                </label>
                {availableHypotheses.map((hyp) => (
                  <button
                    key={hyp.name}
                    onClick={() => handleArgumentSubmit(hyp.name)}
                    style={{
                      display: 'block',
                      width: '100%',
                      padding: '8px 12px',
                      margin: '4px 0',
                      border: '1px solid #e5e7eb',
                      borderRadius: '6px',
                      backgroundColor: '#f9fafb',
                      cursor: 'pointer',
                      textAlign: 'left',
                      fontFamily: 'monospace',
                      fontSize: '14px',
                    }}
                  >
                    <span style={{ color: '#2563eb' }}>{hyp.name}</span>
                    <span style={{ color: '#9ca3af' }}> : </span>
                    <span>{hyp.type}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div>
                <input
                  type="text"
                  placeholder="Enter argument..."
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && e.currentTarget.value) {
                      handleArgumentSubmit(e.currentTarget.value);
                    }
                    if (e.key === 'Escape') {
                      handleArgumentCancel();
                    }
                  }}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    fontSize: '14px',
                    fontFamily: 'monospace',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            )}

            <button
              onClick={handleArgumentCancel}
              style={{
                marginTop: '12px',
                padding: '6px 16px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                backgroundColor: '#fff',
                cursor: 'pointer',
                fontSize: '14px',
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </DragDropProvider>
  );
}
