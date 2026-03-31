// === Problem Definitions ===

export interface TacticDefinition {
  id: string;
  name: string;
  description: string;
  leanSyntax: string;
  requiresArgument: boolean;
  argumentType: 'hypothesis' | 'expression' | null;
}

export interface ProofProblem {
  id: string;
  title: string;
  description: string;
  leanGoal: string;
  leanImports: string[];
  difficulty: number;
  allowedTactics: TacticDefinition[];
  source?: 'mil' | 'custom';
  chapter?: string;
  topic?: string;
  tags?: string[];
}

export interface ProblemSummary {
  id: string;
  title: string;
  description: string;
  difficulty: number;
  source?: 'mil' | 'custom';
  chapter?: string;
  topic?: string;
  tags?: string[];
}

// === Proof State ===

export interface Hypothesis {
  name: string;
  type: string;
}

export interface Goal {
  id: string;
  hypotheses: Hypothesis[];
  target: string;
}

export interface ProofState {
  afterStep: number;
  goals: Goal[];
  isComplete: boolean;
}

// === Proof Attempt ===

export interface TacticStep {
  tacticId: string;
  argument: string | null;
}

export interface TacticStepResult {
  index: number;
  tacticId: string;
  argument: string | null;
  isValid: boolean;
  errorMessage: string | null;
}

// === WebSocket Messages ===

// Client → Server
export interface LoadProblemMessage {
  type: 'load_problem';
  problemId: string;
}

export interface UpdateTacticsMessage {
  type: 'update_tactics';
  steps: TacticStep[];
}

export type ClientMessage = LoadProblemMessage | UpdateTacticsMessage;

// Server → Client
export interface ProblemLoadedMessage {
  type: 'problem_loaded';
  problem: {
    id: string;
    title: string;
    description: string;
    allowedTactics: TacticDefinition[];
  };
  initialState: ProofState;
}

export interface ProofStateMessage {
  type: 'proof_state';
  states: ProofState[];
  steps: TacticStepResult[];
  isComplete: boolean;
}

export interface ProcessingMessage {
  type: 'processing';
  status: 'checking';
}

export interface ErrorMessage {
  type: 'error';
  code: 'LEAN_UNAVAILABLE' | 'PROBLEM_NOT_FOUND' | 'INVALID_MESSAGE' | 'SESSION_EXPIRED';
  message: string;
}

export type ServerMessage =
  | ProblemLoadedMessage
  | ProofStateMessage
  | ProcessingMessage
  | ErrorMessage;
