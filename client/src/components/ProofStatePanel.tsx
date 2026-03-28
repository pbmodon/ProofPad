import type { ProofState } from '../types.js';

interface ProofStatePanelProps {
  state: ProofState | null;
  isComplete: boolean;
  isProcessing: boolean;
  selectedStepIndex: number;
}

export function ProofStatePanel({
  state,
  isComplete,
  isProcessing,
  selectedStepIndex,
}: ProofStatePanelProps) {
  return (
    <div
      className="proof-state-panel"
      style={{
        padding: '16px',
        borderLeft: '1px solid #e5e7eb',
        minWidth: '280px',
        maxWidth: '360px',
        overflowY: 'auto',
      }}
    >
      <h3 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        Proof State
        {selectedStepIndex >= 0 && (
          <span style={{ fontWeight: 400, textTransform: 'none' }}>
            {' '}(after step {selectedStepIndex + 1})
          </span>
        )}
      </h3>

      {isProcessing && (
        <div style={{ color: '#6b7280', fontSize: '14px', padding: '8px 0' }}>
          Checking...
        </div>
      )}

      {isComplete && (
        <div
          className="completion-banner"
          style={{
            padding: '12px 16px',
            marginBottom: '12px',
            borderRadius: '8px',
            backgroundColor: '#ecfdf5',
            border: '1px solid #6ee7b7',
            color: '#065f46',
            fontWeight: 600,
            fontSize: '16px',
            textAlign: 'center',
          }}
        >
          Proof Complete!
        </div>
      )}

      {state && !isComplete && state.goals.length > 0 && (
        <div>
          {state.goals.map((goal) => (
            <div
              key={goal.id}
              style={{
                marginBottom: '16px',
                padding: '12px',
                borderRadius: '8px',
                backgroundColor: '#ffffff',
                border: '1px solid #e5e7eb',
              }}
            >
              {goal.hypotheses.length > 0 && (
                <div style={{ marginBottom: '8px' }}>
                  {goal.hypotheses.map((hyp, i) => (
                    <div
                      key={i}
                      style={{ fontSize: '14px', fontFamily: 'monospace', color: '#4b5563', padding: '2px 0' }}
                    >
                      <span style={{ color: '#2563eb' }}>{hyp.name}</span>
                      <span style={{ color: '#9ca3af' }}> : </span>
                      <span>{hyp.type}</span>
                    </div>
                  ))}
                </div>
              )}
              <div
                style={{
                  borderTop: goal.hypotheses.length > 0 ? '1px solid #e5e7eb' : 'none',
                  paddingTop: goal.hypotheses.length > 0 ? '8px' : '0',
                  fontSize: '14px',
                  fontFamily: 'monospace',
                }}
              >
                <span style={{ color: '#9ca3af' }}>{'\u22a2'} </span>
                <span style={{ fontWeight: 600 }}>{goal.target}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {state && !isComplete && state.goals.length === 0 && !isProcessing && (
        <div style={{ color: '#9ca3af', fontSize: '14px' }}>
          No goals
        </div>
      )}

      {!state && !isProcessing && (
        <div style={{ color: '#9ca3af', fontSize: '14px' }}>
          Load a problem to see the proof state
        </div>
      )}
    </div>
  );
}
