import { useEffect, useRef, useState, useCallback } from 'react';
import { LeanClient, type ConnectionStatus } from '../services/lean-client.js';
import type {
  ServerMessage,
  TacticDefinition,
  ProofState,
  TacticStepResult,
} from '../types.js';

interface LeanSessionState {
  status: ConnectionStatus;
  problemTitle: string;
  problemDescription: string;
  allowedTactics: TacticDefinition[];
  initialState: ProofState | null;
  proofStates: ProofState[];
  stepResults: TacticStepResult[];
  isComplete: boolean;
  isProcessing: boolean;
  error: string | null;
}

interface UseLeanSessionReturn extends LeanSessionState {
  loadProblem: (problemId: string) => void;
  sendTactics: (steps: { tacticId: string; argument: string | null }[]) => void;
}

export function useLeanSession(wsUrl?: string): UseLeanSessionReturn {
  const clientRef = useRef<LeanClient | null>(null);
  const [state, setState] = useState<LeanSessionState>({
    status: 'disconnected',
    problemTitle: '',
    problemDescription: '',
    allowedTactics: [],
    initialState: null,
    proofStates: [],
    stepResults: [],
    isComplete: false,
    isProcessing: false,
    error: null,
  });

  useEffect(() => {
    const client = new LeanClient(wsUrl);
    clientRef.current = client;

    const unsubStatus = client.onStatus((status) => {
      setState(prev => ({ ...prev, status, error: null }));
    });

    const unsubMessage = client.onMessage((message: ServerMessage) => {
      switch (message.type) {
        case 'problem_loaded':
          setState(prev => ({
            ...prev,
            problemTitle: message.problem.title,
            problemDescription: message.problem.description,
            allowedTactics: message.problem.allowedTactics,
            initialState: message.initialState,
            proofStates: [],
            stepResults: [],
            isComplete: false,
            isProcessing: false,
            error: null,
          }));
          break;

        case 'proof_state':
          setState(prev => ({
            ...prev,
            proofStates: message.states,
            stepResults: message.steps,
            isComplete: message.isComplete,
            isProcessing: false,
            error: null,
          }));
          break;

        case 'processing':
          setState(prev => ({ ...prev, isProcessing: true }));
          break;

        case 'error':
          setState(prev => ({
            ...prev,
            isProcessing: false,
            error: message.message,
          }));
          break;
      }
    });

    client.connect();

    return () => {
      unsubStatus();
      unsubMessage();
      client.disconnect();
      clientRef.current = null;
    };
  }, [wsUrl]);

  const loadProblem = useCallback((problemId: string) => {
    clientRef.current?.send({ type: 'load_problem', problemId });
  }, []);

  const sendTactics = useCallback(
    (steps: { tacticId: string; argument: string | null }[]) => {
      clientRef.current?.send({ type: 'update_tactics', steps });
    },
    []
  );

  return {
    ...state,
    loadProblem,
    sendTactics,
  };
}
