import { useState, useCallback, useEffect, useRef } from 'react';
import type { TacticStep, ProofState } from '../types.js';

let stepIdCounter = 0;
function generateStepId(): string {
  return `step_${++stepIdCounter}`;
}

interface UseProofStateReturn {
  steps: TacticStep[];
  selectedStepIndex: number;
  currentDisplayState: ProofState | null;
  isComplete: boolean;
  addTactic: (tacticId: string, argument: string | null) => void;
  removeTactic: (index: number) => void;
  reorderTactic: (fromIndex: number, toIndex: number) => void;
  setSelectedStep: (index: number) => void;
}

export function useProofState(
  proofStates: ProofState[],
  stepResults: { index: number; isValid: boolean; errorMessage: string | null }[],
  isProofComplete: boolean,
  initialState: ProofState | null,
  sendTactics: (steps: { tacticId: string; argument: string | null }[]) => void
): UseProofStateReturn {
  const [steps, setSteps] = useState<TacticStep[]>([]);
  const [selectedStepIndex, setSelectedStepIndex] = useState<number>(-1);
  const sendTacticsRef = useRef(sendTactics);
  sendTacticsRef.current = sendTactics;

  // Update step validity from server responses
  useEffect(() => {
    if (stepResults.length === 0) return;

    setSteps(prev =>
      prev.map((step, i) => {
        const result = stepResults.find(r => r.index === i);
        if (result) {
          return {
            ...step,
            isValid: result.isValid,
            errorMessage: result.errorMessage,
          };
        }
        return step;
      })
    );
  }, [stepResults]);

  const sendUpdate = useCallback((newSteps: TacticStep[]) => {
    sendTacticsRef.current(
      newSteps.map(s => ({ tacticId: s.tacticId, argument: s.argument }))
    );
  }, []);

  const addTactic = useCallback((tacticId: string, argument: string | null) => {
    setSteps(prev => {
      const newSteps = [
        ...prev,
        {
          id: generateStepId(),
          tacticId,
          argument,
          isValid: true,
          errorMessage: null,
        },
      ];
      sendUpdate(newSteps);
      return newSteps;
    });
  }, [sendUpdate]);

  const removeTactic = useCallback((index: number) => {
    setSteps(prev => {
      const newSteps = prev.filter((_, i) => i !== index);
      sendUpdate(newSteps);
      return newSteps;
    });
  }, [sendUpdate]);

  const reorderTactic = useCallback((fromIndex: number, toIndex: number) => {
    setSteps(prev => {
      const newSteps = [...prev];
      const [moved] = newSteps.splice(fromIndex, 1);
      newSteps.splice(toIndex, 0, moved);
      sendUpdate(newSteps);
      return newSteps;
    });
  }, [sendUpdate]);

  const setSelectedStep = useCallback((index: number) => {
    setSelectedStepIndex(index);
  }, []);

  // Compute the display state based on selected step
  // Default (-1): show latest proof state if tactics exist, otherwise initial state
  let currentDisplayState: ProofState | null = null;
  if (selectedStepIndex === -1) {
    currentDisplayState = proofStates.length > 0
      ? proofStates[proofStates.length - 1]
      : initialState;
  } else if (selectedStepIndex >= 0 && selectedStepIndex < proofStates.length) {
    currentDisplayState = proofStates[selectedStepIndex];
  } else if (proofStates.length > 0) {
    currentDisplayState = proofStates[proofStates.length - 1];
  } else {
    currentDisplayState = initialState;
  }

  return {
    steps,
    selectedStepIndex,
    currentDisplayState,
    isComplete: isProofComplete,
    addTactic,
    removeTactic,
    reorderTactic,
    setSelectedStep,
  };
}
