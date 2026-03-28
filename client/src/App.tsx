import { useEffect } from 'react';
import { useLeanSession } from './hooks/useLeanSession.js';
import { ProofWorkspace } from './components/ProofWorkspace.js';

const PROBLEM_ID = 'intro-implication';

function App() {
  const {
    status,
    problemTitle,
    problemDescription,
    allowedTactics,
    initialState,
    proofStates,
    stepResults,
    isComplete,
    isProcessing,
    error,
    loadProblem,
    sendTactics,
  } = useLeanSession();

  useEffect(() => {
    if (status === 'connected') {
      loadProblem(PROBLEM_ID);
    }
  }, [status, loadProblem]);

  return (
    <div style={{ fontFamily: 'system-ui, -apple-system, sans-serif', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header style={{ padding: '12px 24px', borderBottom: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', gap: '16px' }}>
        <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700 }}>ProofPad</h1>
        {problemTitle && (
          <div style={{ flex: 1 }}>
            <span style={{ fontSize: '16px', fontWeight: 500 }}>{problemTitle}</span>
            {problemDescription && (
              <span style={{ fontSize: '14px', color: '#6b7280', marginLeft: '12px' }}>
                {problemDescription}
              </span>
            )}
          </div>
        )}
        <div style={{ fontSize: '12px', color: status === 'connected' ? '#10b981' : '#ef4444' }}>
          {status === 'connected' ? 'Connected' : status === 'connecting' ? 'Connecting...' : 'Disconnected'}
        </div>
      </header>

      {/* Error banner */}
      {error && (
        <div style={{ padding: '8px 24px', backgroundColor: '#fef2f2', color: '#dc2626', fontSize: '14px' }}>
          {error}
        </div>
      )}

      {/* Loading state */}
      {status === 'connecting' && (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ textAlign: 'center', color: '#6b7280' }}>
            <div style={{ fontSize: '18px', marginBottom: '8px' }}>Connecting to proof server...</div>
            <div style={{ fontSize: '14px' }}>This may take a moment while the Lean environment initializes.</div>
          </div>
        </div>
      )}

      {/* Main workspace */}
      {status === 'connected' && initialState && (
        <ProofWorkspace
          allowedTactics={allowedTactics}
          initialState={initialState}
          proofStates={proofStates}
          stepResults={stepResults}
          isComplete={isComplete}
          isProcessing={isProcessing}
          sendTactics={sendTactics}
        />
      )}

      {/* Waiting for problem to load */}
      {status === 'connected' && !initialState && !error && (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ color: '#6b7280', fontSize: '16px' }}>Loading problem...</div>
        </div>
      )}
    </div>
  );
}

export default App;
