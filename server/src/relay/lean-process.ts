import { ChildProcess, spawn } from 'child_process';
import { join, resolve } from 'path';
import { EventEmitter } from 'events';

// Use process.cwd() to get correct WSL path (import.meta.dirname gives Windows paths on /mnt/c)
const LEAN_PROJECT_DIR = resolve(join(process.cwd(), '../lean'));

/** Convert an OS path to a proper file:// URI (handles Windows drive letters) */
function pathToFileUri(p: string): string {
  const normalized = p.replace(/\\/g, '/');
  // Windows: C:/... needs file:///C:/...
  if (/^[A-Za-z]:/.test(normalized)) {
    return `file:///${normalized}`;
  }
  // Unix: /foo/bar needs file:///foo/bar
  return `file://${normalized}`;
}

export const LEAN_PROJECT_PATH = LEAN_PROJECT_DIR;
export const LEAN_PROJECT_URI = pathToFileUri(LEAN_PROJECT_DIR);

export interface LeanProcessEvents {
  ready: [];
  message: [data: object];
  error: [error: Error];
  exit: [code: number | null];
}

export class LeanProcess extends EventEmitter<LeanProcessEvents> {
  private process: ChildProcess | null = null;
  private buffer = '';
  private contentLength: number | null = null;
  private _isReady = false;
  private requestId = 0;
  private pendingRequests = new Map<number, {
    resolve: (value: unknown) => void;
    reject: (reason: unknown) => void;
  }>();

  get isReady(): boolean {
    return this._isReady;
  }

  async start(): Promise<void> {
    return new Promise((resolve, reject) => {
      // Use `lake serve` to launch Lean with correct Lake environment (search paths for Mathlib etc.)
      console.log(`[Lean] Spawning lake serve in: ${LEAN_PROJECT_DIR}`);
      this.process = spawn('lake', ['serve'], {
        cwd: LEAN_PROJECT_DIR,
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      this.process.stdout!.on('data', (chunk: Buffer) => {
        this.handleData(chunk.toString());
      });

      this.process.stderr!.on('data', (chunk: Buffer) => {
        const text = chunk.toString().trim();
        if (text) {
          console.log(`[Lean stderr] ${text}`);
        }
      });

      this.process.on('error', (err) => {
        this.emit('error', err);
        reject(err);
      });

      this.process.on('exit', (code) => {
        this._isReady = false;
        this.emit('exit', code);
      });

      // Send initialize request
      this.sendRequest('initialize', {
        processId: process.pid,
        capabilities: {},
        rootUri: LEAN_PROJECT_URI,
        workspaceFolders: [{ uri: LEAN_PROJECT_URI, name: 'proofpad' }],
      }).then(() => {
        // Send initialized notification
        this.sendNotification('initialized', {});
        this._isReady = true;
        this.emit('ready');
        resolve();
      }).catch(reject);
    });
  }

  async sendRequest(method: string, params: object): Promise<unknown> {
    const id = ++this.requestId;
    const message = {
      jsonrpc: '2.0',
      id,
      method,
      params,
    };

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.pendingRequests.delete(id);
        reject(new Error(`Request ${method} timed out after 30s`));
      }, 30000);

      this.pendingRequests.set(id, {
        resolve: (value) => { clearTimeout(timeout); resolve(value); },
        reject: (reason) => { clearTimeout(timeout); reject(reason); },
      });
      this.writeMessage(message);
    });
  }

  sendNotification(method: string, params: object): void {
    const message = {
      jsonrpc: '2.0',
      method,
      params,
    };
    this.writeMessage(message);
  }

  private writeMessage(message: object): void {
    if (!this.process?.stdin?.writable) {
      throw new Error('Lean process stdin not writable');
    }
    const body = JSON.stringify(message);
    const header = `Content-Length: ${Buffer.byteLength(body)}\r\n\r\n`;
    this.process.stdin.write(header + body);
  }

  private handleData(data: string): void {
    this.buffer += data;

    while (true) {
      if (this.contentLength === null) {
        const headerEnd = this.buffer.indexOf('\r\n\r\n');
        if (headerEnd === -1) break;

        const header = this.buffer.substring(0, headerEnd);
        const match = header.match(/Content-Length:\s*(\d+)/i);
        if (!match) {
          this.buffer = this.buffer.substring(headerEnd + 4);
          continue;
        }

        this.contentLength = parseInt(match[1], 10);
        this.buffer = this.buffer.substring(headerEnd + 4);
      }

      if (Buffer.byteLength(this.buffer) < this.contentLength) break;

      const body = this.buffer.substring(0, this.contentLength);
      this.buffer = this.buffer.substring(this.contentLength);
      this.contentLength = null;

      try {
        const message = JSON.parse(body);
        this.handleMessage(message);
      } catch {
        // Ignore malformed messages
      }
    }
  }

  private handleMessage(message: { id?: number; method?: string; result?: unknown; error?: unknown }): void {
    // Response to a request we sent
    if (message.id !== undefined && this.pendingRequests.has(message.id)) {
      const pending = this.pendingRequests.get(message.id)!;
      this.pendingRequests.delete(message.id);
      if (message.error) {
        pending.reject(message.error);
      } else {
        pending.resolve(message.result);
      }
      return;
    }

    // Server-initiated notification or request
    this.emit('message', message);
  }

  kill(): void {
    if (this.process) {
      this.process.kill();
      this.process = null;
      this._isReady = false;
    }
    // Reject all pending requests
    for (const [, pending] of this.pendingRequests) {
      pending.reject(new Error('Lean process killed'));
    }
    this.pendingRequests.clear();
  }
}
