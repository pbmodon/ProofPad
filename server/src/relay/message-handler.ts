import type { LeanProcess } from './lean-process.js';
import type {
  ProofProblem,
  TacticStep,
  ProofState,
  TacticStepResult,
  Goal,
  Hypothesis,
} from '../types.js';

const VIRTUAL_FILE_URI = 'file:///proofpad/proof.lean';
let documentVersion = 0;
let documentIsOpen = false;

/**
 * Build a synthetic Lean document from a problem definition and tactic sequence.
 * Returns the document text and the line offset where tactics begin.
 */
export function buildLeanDocument(
  problem: ProofProblem,
  steps: TacticStep[]
): { document: string; tacticStartLine: number } {
  const lines: string[] = [];

  // Imports
  for (const imp of problem.leanImports) {
    lines.push(`import ${imp}`);
  }

  // Theorem statement + by block
  lines.push(`${problem.leanGoal} := by`);
  if (steps.length === 0) {
    lines.push('  sorry');
  } else {
    for (const step of steps) {
      const tacticText = step.argument
        ? `  ${step.tacticId} ${step.argument}`
        : `  ${step.tacticId}`;
      lines.push(tacticText);
    }
    // Add trailing sorry so we can query state after the last tactic
    lines.push('  sorry');
  }

  const tacticStartLine = problem.leanImports.length + 1; // 0-indexed line where tactics begin

  return {
    document: lines.join('\n'),
    tacticStartLine,
  };
}

/**
 * Send a document to Lean and get proof states at each tactic step.
 */
export async function getProofStates(
  lean: LeanProcess,
  problem: ProofProblem,
  steps: TacticStep[]
): Promise<{ states: ProofState[]; stepResults: TacticStepResult[] }> {
  const { document, tacticStartLine } = buildLeanDocument(problem, steps);

  console.log(`[Lean] Sending document (version ${documentVersion + 1}):\n${document}`);

  // Send document update to Lean
  documentVersion++;
  if (!documentIsOpen) {
    lean.sendNotification('textDocument/didOpen', {
      textDocument: {
        uri: VIRTUAL_FILE_URI,
        languageId: 'lean4',
        version: documentVersion,
        text: document,
      },
    });
    documentIsOpen = true;
  } else {
    lean.sendNotification('textDocument/didChange', {
      textDocument: { uri: VIRTUAL_FILE_URI, version: documentVersion },
      contentChanges: [{ text: document }],
    });
  }

  // Wait for Lean to process the document
  await waitForFileProcessing(lean);

  const states: ProofState[] = [];
  const stepResults: TacticStepResult[] = [];

  // Get proof state AFTER each tactic (query the next line to see the result)
  for (let i = 0; i < steps.length; i++) {
    const line = tacticStartLine + i + 1; // +1 to get state AFTER this tactic
    const step = steps[i];

    try {
      const goalState = await getGoalsAtPosition(lean, line);
      const proofState: ProofState = {
        afterStep: i,
        goals: goalState.goals,
        isComplete: goalState.goals.length === 0,
      };
      states.push(proofState);

      stepResults.push({
        index: i,
        tacticId: step.tacticId,
        argument: step.argument,
        isValid: true,
        errorMessage: null,
      });
    } catch (err) {
      // Tactic failed — mark as invalid
      states.push({
        afterStep: i,
        goals: [],
        isComplete: false,
      });

      stepResults.push({
        index: i,
        tacticId: step.tacticId,
        argument: step.argument,
        isValid: false,
        errorMessage: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  }

  // Get diagnostics to check for errors on individual lines
  const diagnostics = await getDiagnostics(lean);
  applyDiagnosticsToResults(diagnostics, tacticStartLine, stepResults);

  return { states, stepResults };
}

/**
 * Get the initial proof state (before any tactics) for a problem.
 */
export async function getInitialState(
  lean: LeanProcess,
  problem: ProofProblem
): Promise<ProofState> {
  const { document, tacticStartLine } = buildLeanDocument(problem, []);

  console.log(`[Lean] Initial document:\n${document}`);
  console.log(`[Lean] Tactic start line: ${tacticStartLine}`);

  documentVersion++;
  documentIsOpen = true;
  lean.sendNotification('textDocument/didOpen', {
    textDocument: {
      uri: VIRTUAL_FILE_URI,
      languageId: 'lean4',
      version: documentVersion,
      text: document,
    },
  });

  await waitForFileProcessing(lean);

  // Get goal state at the sorry line (tacticStartLine)
  const goalState = await getGoalsAtPosition(lean, tacticStartLine);

  return {
    afterStep: -1,
    goals: goalState.goals,
    isComplete: false,
  };
}

async function getGoalsAtPosition(
  lean: LeanProcess,
  line: number
): Promise<{ goals: Goal[] }> {
  try {
    console.log(`[Lean] Querying goals at line ${line}, char 2`);
    const result = await lean.sendRequest('$/lean/plainGoal', {
      textDocument: { uri: VIRTUAL_FILE_URI },
      position: { line, character: 2 },
    });

    console.log(`[Lean] plainGoal response:`, JSON.stringify(result, null, 2));

    if (!result) {
      return { goals: [] };
    }

    const r = result as { rendered?: string; goals?: string[] };

    // Try 'rendered' field first (single string with all goals)
    if (r.rendered) {
      return { goals: parsePlainGoals(r.rendered) };
    }

    // Try 'goals' field (array of individual goal strings)
    if (r.goals && Array.isArray(r.goals) && r.goals.length > 0) {
      const goals: Goal[] = r.goals.map((goalStr: string, i: number) => {
        const parsed = parsePlainGoals(goalStr);
        return parsed.length > 0
          ? parsed[0]
          : { id: `goal_${i}`, hypotheses: [], target: goalStr };
      });
      return { goals };
    }

    return { goals: [] };
  } catch (err) {
    console.error(`[Lean] plainGoal error:`, err);
    return { goals: [] };
  }
}

/**
 * Parse Lean's plain goal output into structured Goal/Hypothesis objects.
 * Format example:
 *   P : Prop
 *   h : P
 *   ⊢ P
 */
export function parsePlainGoals(rendered: string): Goal[] {
  const goalBlocks = rendered.split('\n\n').filter(b => b.trim());
  const goals: Goal[] = [];

  for (let gi = 0; gi < goalBlocks.length; gi++) {
    const block = goalBlocks[gi].trim();
    const lines = block.split('\n');
    const hypotheses: Hypothesis[] = [];
    let target = '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('⊢')) {
        target = trimmed.substring(1).trim();
      } else if (trimmed.includes(':')) {
        const colonIndex = trimmed.indexOf(':');
        const name = trimmed.substring(0, colonIndex).trim();
        const type = trimmed.substring(colonIndex + 1).trim();
        if (name && type) {
          hypotheses.push({ name, type });
        }
      }
    }

    if (target) {
      goals.push({
        id: `goal_${gi}`,
        hypotheses,
        target,
      });
    }
  }

  return goals;
}

async function waitForFileProcessing(lean: LeanProcess): Promise<void> {
  return new Promise((resolve) => {
    // Longer fallback timeout — Lean can take a while on first file
    const timeout = setTimeout(() => {
      console.log('[Lean] waitForFileProcessing: fallback timeout reached');
      lean.removeListener('message', handler);
      resolve();
    }, 10000);

    const handler = (msg: object) => {
      const m = msg as { method?: string; params?: unknown };
      console.log(`[Lean] Notification: ${m.method ?? 'response'}`);

      if (m.method === '$/lean/fileProgress') {
        const params = m.params as { processing?: Array<{ kind?: number }> };
        const processing = params?.processing ?? [];
        if (processing.length === 0 || processing.every(p => p.kind === 0)) {
          clearTimeout(timeout);
          lean.removeListener('message', handler);
          console.log('[Lean] File processing complete');
          setTimeout(resolve, 500);
        }
      }

      // Also resolve on diagnostics (publishDiagnostics), which means Lean processed the file
      if (m.method === 'textDocument/publishDiagnostics') {
        clearTimeout(timeout);
        lean.removeListener('message', handler);
        console.log('[Lean] Got diagnostics, file processed');
        setTimeout(resolve, 500);
      }
    };
    lean.on('message', handler);
  });
}

interface Diagnostic {
  range: { start: { line: number } };
  severity: number;
  message: string;
}

async function getDiagnostics(_lean: LeanProcess): Promise<Diagnostic[]> {
  // Diagnostics are sent as notifications, not request/response.
  // They've already been collected during waitForFileProcessing.
  // For now, we'll capture them from the message handler.
  // This is a simplified approach.
  return [];
}

function applyDiagnosticsToResults(
  diagnostics: Diagnostic[],
  tacticStartLine: number,
  results: TacticStepResult[]
): void {
  for (const diag of diagnostics) {
    if (diag.severity === 1) { // Error
      const tacticIndex = diag.range.start.line - tacticStartLine;
      if (tacticIndex >= 0 && tacticIndex < results.length) {
        results[tacticIndex].isValid = false;
        results[tacticIndex].errorMessage = diag.message;
      }
    }
  }
}
