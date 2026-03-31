import express from 'express';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import { Session } from './relay/session.js';
import { listProblemSummaries } from './problems/loader.js';

const PORT = parseInt(process.env.PORT || '8080', 10);

const app = express();
app.use(express.json());

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Problem catalog
app.get('/api/problems', (_req, res) => {
  const summaries = listProblemSummaries();
  res.json(summaries);
});

const httpServer = createServer(app);

const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
const sessions = new Map<string, Session>();

wss.on('connection', async (ws) => {
  const session = new Session(ws);
  sessions.set(session.id, session);
  console.log(`[Server] New session: ${session.id} (${sessions.size} active)`);

  await session.initialize();

  ws.on('close', () => {
    sessions.delete(session.id);
    console.log(`[Server] Session closed: ${session.id} (${sessions.size} active)`);
  });
});

httpServer.listen(PORT, () => {
  console.log(`ProofPad server listening on http://localhost:${PORT}`);
  console.log(`WebSocket endpoint: ws://localhost:${PORT}/ws`);
});
