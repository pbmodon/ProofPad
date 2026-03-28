# Research: Interactive Proof Solver

**Branch**: `001-proof-solver-ui` | **Date**: 2026-03-27

## R1: How to Get Proof State from Lean 4

**Decision**: Use the Lean 4 LSP/RPC protocol directly via WebSocket, specifically `$/lean/rpc/call` with `Lean.Widget.getInteractiveGoals`.

**Rationale**: The `lean4monaco` npm package tightly couples Monaco editor with the infoview — we don't need a text editor since our UI is drag-and-drop. Instead, we use the underlying LSP protocol directly to send tactic code and receive structured proof state.

**Flow**:
1. Client sends tactic sequence to relay server via WebSocket
2. Relay constructs a synthetic Lean document: imports + Runner wrapper + tactic code
3. Relay sends `textDocument/didOpen` (or `didChange`) to the Lean process
4. Relay waits for processing, then calls `$/lean/rpc/call` → `Lean.Widget.getInteractiveGoals` at each tactic position
5. Relay parses `InteractiveGoals` response (goals, hypotheses, types) and sends simplified JSON to client

**InteractiveGoals structure** (from Lean):
```
InteractiveGoals {
  goals: Array<InteractiveGoal> {
    hyps: Array<InteractiveHypothesisBundle> {
      names: string[]    // hypothesis names
      type: CodeWithInfos // rendered type
    }
    type: CodeWithInfos   // the goal type
  }
}
```

**Alternatives considered**:
- `lean4monaco` full integration: Rejected — requires Monaco editor, which conflicts with visual-first principle
- `$/lean/plainGoal`: Rejected — returns plain text, harder to render structured UI
- Client-side WASM Lean: Rejected — not production-ready for Lean 4

## R2: Drag-and-Drop Library

**Decision**: Use `@dnd-kit/react` (latest beta, actively developed).

**Rationale**: Best ecosystem for our exact pattern — dragging items from a source palette into a sortable list. Excellent accessibility support (keyboard DnD). Modular collision detection. 16.9k GitHub stars, actively maintained.

**Alternatives considered**:
- `@atlaskit/pragmatic-drag-and-drop`: Good but uses native DnD API which has quirks with custom drag previews; smaller community
- `react-beautiful-dnd`: Unmaintained since 2022 — not viable

## R3: Relay Server Architecture

**Decision**: Model after `lean4game`'s relay but simplified. Node.js + Express + ws library. One Lean process per active student session.

**Rationale**: The lean4game relay is battle-tested at scale (NNG4 serves thousands of students). The core pattern — WebSocket bridge with message translation — is exactly what we need. We simplify by:
- No process pooling in v1 (spawn on connect)
- No bubblewrap sandboxing in development (add for production later)
- Simpler message translation (no game-specific metadata, just problem + tactics)

**Key relay responsibilities**:
1. Accept WebSocket connections from clients
2. Spawn a Lean process (`lake serve --`) per session
3. Translate tactic sequences into synthetic Lean documents
4. Relay LSP messages, shifting line numbers for the Runner preamble
5. Extract and simplify proof state from RPC responses
6. Clean up Lean processes on disconnect

**Alternatives considered**:
- Direct browser-to-Lean connection: Rejected — Lean uses stdio, not WebSocket natively
- Shared Lean process for all students: Rejected — Lean LSP is single-file-at-a-time per process

## R4: Tactic Restriction Mechanism

**Decision**: Use a Lean `Runner` command (adapted from lean4game) that checks tactic usage against an allowed list at the Lean level.

**Rationale**: Server-side enforcement is essential (Constitution principle I: Lean-Verified). The client only shows allowed tactics in the palette, but the real enforcement happens in Lean. This prevents any bypass through the developer console or direct WebSocket messages.

**How it works**:
1. Each problem defines `allowedTactics: string[]`
2. The Runner wraps the student's proof and checks each tactic identifier
3. Tactics not in the allowed list produce errors
4. The relay injects the Runner with the problem's tactic list into the synthetic document

**Alternatives considered**:
- Client-only restriction (just hide tactics): Rejected — trivially bypassable, violates Lean-Verified principle
- Custom Lean elaborator: Rejected — over-engineered for v1

## R5: Tactic Arguments

**Decision**: Some tactics need arguments (e.g., `exact h`, `apply theorem_name`, `rw [lemma]`). Handle via a simple input prompt when the tactic is dropped.

**Rationale**: The spec assumes "simple input prompt or dropdown." For v1, when a student drops a tactic that requires arguments, show a text input or dropdown populated with available hypotheses/theorems. The tactic block then displays with its argument (e.g., "exact h").

**Flow**:
1. Student drags "exact" tactic to proof area
2. UI shows a dropdown of available hypotheses from current proof state
3. Student selects "h"
4. Tactic block shows "exact h" and sends to Lean for verification

**Alternatives considered**:
- Pre-configured tactic variants (e.g., separate blocks for "exact h1", "exact h2"): Rejected — doesn't scale, clutters palette
- Free-text input: Rejected — violates visual-first principle (students shouldn't type Lean syntax)
