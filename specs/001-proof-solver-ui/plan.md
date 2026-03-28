# Implementation Plan: Interactive Proof Solver

**Branch**: `001-proof-solver-ui` | **Date**: 2026-03-27 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-proof-solver-ui/spec.md`

## Summary

Build a drag-and-drop proof solver where students construct proofs by arranging tactic blocks, with live proof state feedback powered by a Lean 4 server. The frontend is a React/TypeScript app using @dnd-kit for drag-and-drop. A Node.js relay server bridges WebSocket connections to Lean 4 processes, translating tactic sequences into Lean code and returning structured proof state (goals + hypotheses) via the Lean LSP/RPC protocol.

## Technical Context

**Language/Version**: TypeScript 5.5+, Lean 4 (latest stable via elan)
**Primary Dependencies**: React 18, @dnd-kit/react, Express, ws (WebSocket), vscode-ws-jsonrpc
**Storage**: JSON files for problem definitions (v1); no database needed yet
**Testing**: Vitest (frontend + backend unit/integration), Playwright (E2E)
**Target Platform**: Desktop web browsers (Chrome, Firefox, Safari), Linux server for Lean processes
**Project Type**: Web application (React frontend + Node.js relay server + Lean 4 server)
**Performance Goals**: Proof state updates visible within 2 seconds of tactic change
**Constraints**: Each Lean process uses ~1-2GB RAM; must sandbox Lean processes in production
**Scale/Scope**: 30 concurrent students (v1), single proof problem loaded at a time

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Lean-Verified | PASS | All proof checking via Lean 4 server process; no client-side validation |
| II. Visual-First Interaction | PASS | @dnd-kit drag-and-drop tactic blocks; proof state panel; no raw Lean syntax |
| III. Teacher-Empowered Authoring | N/A | Out of scope for this feature (per spec assumptions) |
| IV. Test-First | PASS | Vitest + Playwright; TDD workflow planned |
| V. Simplicity | PASS | Minimal viable stack; JSON files for problems; no DB; no auth |

## Project Structure

### Documentation (this feature)

```text
specs/001-proof-solver-ui/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   ├── websocket-api.md
│   └── problem-format.md
└── tasks.md             # Phase 2 output (/speckit.tasks)
```

### Source Code (repository root)

```text
server/
├── src/
│   ├── index.ts              # Express + WebSocket server entry
│   ├── relay/
│   │   ├── lean-process.ts   # Spawn/manage Lean processes
│   │   ├── message-handler.ts # LSP message translation
│   │   └── session.ts        # Per-student session management
│   ├── problems/
│   │   └── loader.ts         # Load problem definitions from JSON
│   └── types.ts              # Shared types
├── problems/                  # Problem JSON files
│   └── intro-implication.json # Sample: prove P → P
└── tests/
    ├── unit/
    └── integration/

client/
├── src/
│   ├── App.tsx
│   ├── components/
│   │   ├── ProofWorkspace.tsx    # Main container
│   │   ├── TacticPalette.tsx     # Draggable tactic source
│   │   ├── TacticBlock.tsx       # Individual tactic block
│   │   ├── ProofSequence.tsx     # Droppable/sortable tactic list
│   │   ├── ProofStatePanel.tsx   # Goals + hypotheses display
│   │   └── CompletionBanner.tsx  # "Proof Complete" indicator
│   ├── hooks/
│   │   ├── useLeanSession.ts    # WebSocket connection to relay
│   │   └── useProofState.ts     # Manage tactic sequence + state
│   ├── services/
│   │   └── lean-client.ts       # WebSocket client for relay
│   └── types.ts                 # Shared frontend types
└── tests/
    ├── unit/
    └── e2e/

lean/
├── ProofPad/
│   ├── Runner.lean              # Tactic restriction + proof wrapper
│   └── Problems.lean            # Problem definitions in Lean
├── lakefile.lean
└── lean-toolchain
```

**Structure Decision**: Web application with three components — React client, Node.js relay server, and Lean 4 project. The Lean project provides the Runner wrapper for tactic restriction and proof checking. The relay bridges WebSocket to Lean stdio. The client handles all UI interaction.

## Complexity Tracking

No constitution violations. Stack is minimal for the requirements.
