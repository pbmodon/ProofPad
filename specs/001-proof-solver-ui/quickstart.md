# Quickstart: Interactive Proof Solver

**Branch**: `001-proof-solver-ui` | **Date**: 2026-03-27

## Prerequisites

- **Node.js** 20+ and npm
- **elan** (Lean version manager) — installs Lean 4 toolchain
- **Git**
- **Linux or WSL** for running Lean server processes (Lean 4 is Linux/macOS native)

### Install elan (if not already installed)

```bash
curl https://raw.githubusercontent.com/leanprover/elan/master/elan-init.sh -sSf | sh
```

## Setup

### 1. Clone and install dependencies

```bash
git clone <repo-url> proofpad
cd proofpad
```

### 2. Set up the Lean project

```bash
cd lean
lake build
cd ..
```

This downloads the Lean toolchain (specified in `lean-toolchain`) and builds the Runner.

### 3. Set up the server

```bash
cd server
npm install
cd ..
```

### 4. Set up the client

```bash
cd client
npm install
cd ..
```

## Running locally

### Start the relay server

```bash
cd server
npm run dev
```

Server starts on `http://localhost:8080`. WebSocket endpoint at `ws://localhost:8080/ws`.

### Start the client (separate terminal)

```bash
cd client
npm run dev
```

Client starts on `http://localhost:5173` (Vite default).

### Open in browser

Navigate to `http://localhost:5173`. A sample problem ("Prove P implies P") loads automatically.

## Verify it works

1. You should see the proof state panel showing the initial goal: `∀ (P : Prop), P → P`
2. The tactic palette should show "intro" and "exact" blocks
3. Drag "intro" into the proof area — the goal should update to show hypothesis `h : P` and goal `P`
4. Drag "exact" and select hypothesis "h" — you should see "Proof Complete"

## Running tests

```bash
# Server tests
cd server && npm test

# Client tests
cd client && npm test

# E2E tests (requires both server and client running)
cd client && npm run test:e2e
```

## Project structure

```
proofpad/
├── client/          # React frontend (Vite + TypeScript)
├── server/          # Node.js relay server (Express + WebSocket)
│   └── problems/    # Problem definition JSON files
└── lean/            # Lean 4 project (Runner + problem definitions)
```

## Common issues

- **Lean process fails to start**: Ensure `elan` is installed and `lake build` completed successfully in the `lean/` directory
- **WebSocket connection refused**: Make sure the server is running on port 8080
- **Slow first load**: The first Lean process spawn takes 10-30 seconds as it loads the environment. Subsequent operations are faster within the same session.
