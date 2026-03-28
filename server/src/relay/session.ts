import type { WebSocket } from 'ws';
import { LeanProcess } from './lean-process.js';
import { getProofStates, getInitialState } from './message-handler.js';
import { loadProblem } from '../problems/loader.js';
import type {
  ClientMessage,
  ProofProblem,
  ServerMessage,
} from '../types.js';

export class Session {
  private lean: LeanProcess;
  private ws: WebSocket;
  private currentProblem: ProofProblem | null = null;
  private _id: string;

  constructor(ws: WebSocket) {
    this.ws = ws;
    this._id = Math.random().toString(36).substring(2, 10);
    this.lean = new LeanProcess();

    this.lean.on('error', (err) => {
      console.error(`[Session ${this._id}] Lean error:`, err.message);
      this.send({
        type: 'error',
        code: 'LEAN_UNAVAILABLE',
        message: 'Proof verification service encountered an error',
      });
    });

    this.lean.on('exit', (code) => {
      console.log(`[Session ${this._id}] Lean process exited with code ${code}`);
    });

    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString()) as ClientMessage;
        this.handleMessage(message);
      } catch {
        this.send({
          type: 'error',
          code: 'INVALID_MESSAGE',
          message: 'Could not parse message',
        });
      }
    });

    ws.on('close', () => {
      this.destroy();
    });
  }

  get id(): string {
    return this._id;
  }

  async initialize(): Promise<void> {
    try {
      await this.lean.start();
      console.log(`[Session ${this._id}] Lean process ready`);
    } catch (err) {
      console.error(`[Session ${this._id}] Failed to start Lean:`, err);
      this.send({
        type: 'error',
        code: 'LEAN_UNAVAILABLE',
        message: 'Failed to start proof verification service',
      });
    }
  }

  private async handleMessage(message: ClientMessage): Promise<void> {
    switch (message.type) {
      case 'load_problem':
        await this.handleLoadProblem(message.problemId);
        break;
      case 'update_tactics':
        await this.handleUpdateTactics(message.steps);
        break;
      default:
        this.send({
          type: 'error',
          code: 'INVALID_MESSAGE',
          message: `Unknown message type`,
        });
    }
  }

  private async handleLoadProblem(problemId: string): Promise<void> {
    const problem = loadProblem(problemId);
    if (!problem) {
      this.send({
        type: 'error',
        code: 'PROBLEM_NOT_FOUND',
        message: `Problem "${problemId}" not found`,
      });
      return;
    }

    this.currentProblem = problem;

    if (!this.lean.isReady) {
      await this.initialize();
    }

    this.send({ type: 'processing', status: 'checking' });

    try {
      const initialState = await getInitialState(this.lean, problem);

      this.send({
        type: 'problem_loaded',
        problem: {
          id: problem.id,
          title: problem.title,
          description: problem.description,
          allowedTactics: problem.allowedTactics.map(t => ({
            id: t.id,
            name: t.name,
            description: t.description,
            leanSyntax: t.leanSyntax,
            requiresArgument: t.requiresArgument,
            argumentType: t.argumentType,
          })),
        },
        initialState,
      });
    } catch (err) {
      this.send({
        type: 'error',
        code: 'LEAN_UNAVAILABLE',
        message: 'Failed to load problem',
      });
    }
  }

  private async handleUpdateTactics(
    steps: { tacticId: string; argument: string | null }[]
  ): Promise<void> {
    if (!this.currentProblem) {
      this.send({
        type: 'error',
        code: 'INVALID_MESSAGE',
        message: 'No problem loaded. Send load_problem first.',
      });
      return;
    }

    this.send({ type: 'processing', status: 'checking' });

    try {
      const { states, stepResults } = await getProofStates(
        this.lean,
        this.currentProblem,
        steps
      );

      const isComplete = states.length > 0 && states[states.length - 1].isComplete;

      this.send({
        type: 'proof_state',
        states,
        steps: stepResults,
        isComplete,
      });
    } catch (err) {
      this.send({
        type: 'error',
        code: 'LEAN_UNAVAILABLE',
        message: 'Failed to check proof',
      });
    }
  }

  private send(message: ServerMessage): void {
    if (this.ws.readyState === this.ws.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }

  destroy(): void {
    console.log(`[Session ${this._id}] Destroying session`);
    this.lean.kill();
  }
}
