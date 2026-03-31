import { useCallback, useEffect, useRef, useState } from 'react';
import { useLeanSession } from './hooks/useLeanSession.js';
import { ProofWorkspace } from './components/ProofWorkspace.js';
import { ProblemCatalog } from './components/ProblemCatalog.js';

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

  const [showCatalog, setShowCatalog] = useState(true);
  const pendingProblemRef = useRef<string | null>(null);

  // When connection becomes ready, load any pending problem
  useEffect(() => {
    if (status === 'connected' && pendingProblemRef.current) {
      loadProblem(pendingProblemRef.current);
      pendingProblemRef.current = null;
    }
  }, [status, loadProblem]);

  const handleSelectProblem = useCallback((id: string) => {
    setShowCatalog(false);
    if (status === 'connected') {
      loadProblem(id);
    } else {
      // Queue it — will be sent once connected
      pendingProblemRef.current = id;
    }
  }, [status, loadProblem]);

  const handleBackToCatalog = useCallback(() => {
    setShowCatalog(true);
    pendingProblemRef.current = null;
  }, []);

  return (
    <div style={{ fontFamily: 'system-ui, -apple-system, sans-serif', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header style={{ padding: '12px 24px', borderBottom: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', gap: '16px' }}>
        <h1
          style={{ margin: 0, fontSize: '20px', fontWeight: 700, cursor: 'pointer' }}
          onClick={handleBackToCatalog}
        >
          ProofPad
        </h1>

        {!showCatalog && problemTitle && (
          <>
            <button
              onClick={handleBackToCatalog}
              style={{
                padding: '4px 12px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                backgroundColor: '#fff',
                cursor: 'pointer',
                fontSize: '13px',
                color: '#4f46e5',
              }}
            >
              Catalog
            </button>
            <div style={{ flex: 1 }}>
              <span style={{ fontSize: '16px', fontWeight: 500 }}>{problemTitle}</span>
              {problemDescription && (
                <span style={{ fontSize: '14px', color: '#6b7280', marginLeft: '12px' }}>
                  {problemDescription}
                </span>
              )}
            </div>
          </>
        )}

        {(showCatalog || (!showCatalog && !problemTitle)) && (
          <div style={{ flex: 1 }}>
            {showCatalog && (
              <>
                <span style={{ fontSize: '16px', fontWeight: 500, color: '#374151' }}>Problem Catalog</span>
                <span style={{ fontSize: '14px', color: '#6b7280', marginLeft: '12px' }}>
                  Mathematics in Lean exercises
                </span>
              </>
            )}
          </div>
        )}

        <div style={{
          fontSize: '12px',
          padding: '3px 10px',
          borderRadius: '10px',
          backgroundColor: status === 'connected' ? '#ecfdf5' : status === 'connecting' ? '#fefce8' : '#fef2f2',
          color: status === 'connected' ? '#065f46' : status === 'connecting' ? '#92400e' : '#991b1b',
        }}>
          {status === 'connected' ? 'Connected' : status === 'connecting' ? 'Connecting...' : 'Reconnecting...'}
        </div>
      </header>

      {/* Error banner */}
      {error && (
        <div style={{ padding: '8px 24px', backgroundColor: '#fef2f2', color: '#dc2626', fontSize: '14px' }}>
          {error}
        </div>
      )}

      {/* Catalog view */}
      {showCatalog && (
        <ProblemCatalog onSelectProblem={handleSelectProblem} />
      )}

      {/* Main workspace — show when we have initial state */}
      {!showCatalog && initialState && (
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

      {/* Loading state — connecting or waiting for problem */}
      {!showCatalog && !initialState && (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{
              width: '40px',
              height: '40px',
              border: '3px solid #e5e7eb',
              borderTop: '3px solid #4f46e5',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 16px auto',
            }} />
            <div style={{ fontSize: '16px', color: '#374151', marginBottom: '6px' }}>
              {status !== 'connected'
                ? 'Connecting to proof server...'
                : 'Loading problem...'}
            </div>
            <div style={{ fontSize: '13px', color: '#9ca3af', maxWidth: '360px' }}>
              {status !== 'connected'
                ? 'Waiting for the server to start. Make sure you ran bash dev.sh.'
                : 'Lean is initializing the proof environment. This may take a moment for Mathlib imports.'}
            </div>
            <button
              onClick={handleBackToCatalog}
              style={{
                marginTop: '16px',
                padding: '6px 16px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                backgroundColor: '#fff',
                cursor: 'pointer',
                fontSize: '13px',
                color: '#6b7280',
              }}
            >
              Back to catalog
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
