# Tasks: Interactive Proof Solver

**Input**: Design documents from `/specs/001-proof-solver-ui/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Included — constitution mandates test-first development (Principle IV).

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: Setup

**Purpose**: Project initialization and monorepo structure

- [x] T001 Initialize client project with Vite + React + TypeScript in client/
- [x] T002 [P] Initialize server project with Express + TypeScript in server/
- [x] T003 [P] Initialize Lean 4 project with lakefile.lean in lean/
- [x] T004 [P] Create shared TypeScript types in client/src/types.ts and server/src/types.ts (ProofProblem, TacticDefinition, ProofState, Goal, Hypothesis, TacticStep, WebSocket message types from contracts/websocket-api.md)
- [x] T005 [P] Create sample problem definition JSON file server/problems/intro-implication.json per contracts/problem-format.md
- [x] T006 [P] Create sample problem definition JSON file server/problems/modus-ponens.json per contracts/problem-format.md
- [x] T007 [P] Configure Vitest for client in client/vitest.config.ts
- [x] T008 [P] Configure Vitest for server in server/vitest.config.ts

**Checkpoint**: All projects scaffolded, types defined, sample problems ready

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**CRITICAL**: No user story work can begin until this phase is complete

- [x] T009 Implement Lean process spawner in server/src/relay/lean-process.ts — spawn `lake serve --` in lean/ directory, manage stdio streams, handle process lifecycle (start, kill, error recovery)
- [x] T010 Implement LSP message handler in server/src/relay/message-handler.ts — send/receive JSON-RPC over Lean process stdio, handle `initialize`, `textDocument/didOpen`, `textDocument/didChange`, `$/lean/rpc/call` for `Lean.Widget.getInteractiveGoals`
- [x] T011 Implement session manager in server/src/relay/session.ts — create/destroy per-student sessions, each session owns one Lean process and one WebSocket connection, handle disconnect cleanup
- [x] T012 Implement problem loader in server/src/problems/loader.ts — read JSON files from server/problems/, validate against schema, return typed ProofProblem objects
- [x] T013 Implement WebSocket server in server/src/index.ts — Express + ws setup, accept connections on /ws, route messages to session manager, handle `load_problem` and `update_tactics` message types per contracts/websocket-api.md
- [x] T014 Implement synthetic Lean document builder in server/src/relay/message-handler.ts — given a ProofProblem and tactic sequence, construct the Lean source (imports + theorem + by block with tactics), track line offsets for proof state queries
- [x] T015 Implement proof state extractor in server/src/relay/message-handler.ts — call `$/lean/rpc/call` with `Lean.Widget.getInteractiveGoals` at each tactic line position, parse InteractiveGoals response into simplified ProofState/Goal/Hypothesis types, detect proof completion (empty goals)
- [ ] T016 Write Lean Runner module in lean/ProofPad/Runner.lean — wrap student proof in tactic restriction check, validate tactic identifiers against allowed list, report errors for forbidden tactics based on difficulty level
- [ ] T017 Write integration test for Lean process lifecycle in server/tests/integration/lean-process.test.ts — spawn Lean, send initialize, verify response, send a simple proof, verify goal state returned, kill process cleanly
- [ ] T018 Write integration test for full proof flow in server/tests/integration/proof-flow.test.ts — load intro-implication problem, send `update_tactics` with ["intro", "exact h"], verify proof state at each step, verify completion detected

**Checkpoint**: Relay server can spawn Lean, send tactics, and return structured proof state. Foundation ready — user story implementation can now begin.

---

## Phase 3: User Story 1 — Solve a Proof with Drag-and-Drop Tactics (Priority: P1)

**Goal**: Students can drag tactic blocks from a palette into a proof area and see the proof state update live, completing a proof when all goals are resolved.

**Independent Test**: Load the "Prove P → P" problem, drag "intro" then "exact h", verify proof state updates at each step and shows completion.

### Tests for User Story 1

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [ ] T019 [P] [US1] Write unit test for useLeanSession hook in client/tests/unit/useLeanSession.test.ts — mock WebSocket, verify connect/disconnect/message handling
- [ ] T020 [P] [US1] Write unit test for useProofState hook in client/tests/unit/useProofState.test.ts — verify tactic add/remove/reorder updates state, sends update_tactics message
- [ ] T021 [P] [US1] Write unit test for ProofStatePanel in client/tests/unit/ProofStatePanel.test.ts — verify renders goals and hypotheses from ProofState data
- [ ] T022 [P] [US1] Write unit test for TacticPalette in client/tests/unit/TacticPalette.test.ts — verify renders allowed tactic blocks with names and descriptions

### Implementation for User Story 1

- [x] T023 [US1] Implement WebSocket client service in client/src/services/lean-client.ts — connect to ws://localhost:8080/ws, send/receive typed messages, reconnection logic, expose event callbacks
- [x] T024 [US1] Implement useLeanSession hook in client/src/hooks/useLeanSession.ts — manage WebSocket connection lifecycle, send load_problem on mount, expose sendTactics function, track connection status
- [x] T025 [US1] Implement useProofState hook in client/src/hooks/useProofState.ts — manage tactic step list (add, remove, reorder), send update_tactics on every change, store proof states array and completion status from server responses, track selected step index for state viewing
- [x] T026 [P] [US1] Implement TacticBlock component in client/src/components/TacticBlock.tsx — draggable block showing tactic name, styled as a card, visual feedback for drag state
- [x] T027 [US1] Implement TacticPalette component in client/src/components/TacticPalette.tsx — render allowed tactics as draggable TacticBlocks using @dnd-kit, source container for drag operations
- [x] T028 [US1] Implement ProofSequence component in client/src/components/ProofSequence.tsx — droppable + sortable list using @dnd-kit, accepts tactics from palette, supports reorder via drag, shows applied tactic blocks in order, supports removing a tactic (delete button or drag out)
- [x] T029 [US1] Implement ProofStatePanel component in client/src/components/ProofStatePanel.tsx — display current goals and hypotheses, show goal target with "⊢" prefix, list hypotheses with "name : type" format, show "Proof Complete" banner when isComplete is true, show "No goals" when goals array is empty and complete
- [x] T030 [US1] Implement ProofWorkspace container in client/src/components/ProofWorkspace.tsx — compose TacticPalette, ProofSequence, and ProofStatePanel side by side, wire up @dnd-kit DragDropProvider, connect useProofState and useLeanSession hooks, handle tactic argument prompts (dropdown of available hypotheses when requiresArgument is true)
- [x] T031 [US1] Implement App.tsx in client/src/App.tsx — load a hardcoded problem ID ("intro-implication"), render ProofWorkspace, show loading state while Lean initializes, show error state if connection fails

**Checkpoint**: At this point, User Story 1 should be fully functional — students can drag-and-drop tactics and see live proof state.

---

## Phase 4: User Story 2 — View Available Tactics with Descriptions (Priority: P2)

**Goal**: Each tactic block shows a name and plain-language description. Only allowed tactics for the current problem are shown.

**Independent Test**: Load a problem with restricted tactics, verify only those tactics appear with descriptions.

### Tests for User Story 2

- [ ] T032 [P] [US2] Write unit test for TacticBlock description display in client/tests/unit/TacticBlock.test.ts — verify tactic name and description are rendered, verify description can be toggled/expanded

### Implementation for User Story 2

- [x] T033 [US2] Enhance TacticBlock component in client/src/components/TacticBlock.tsx — add description text below tactic name, add expand/collapse toggle for long descriptions, style description as muted/secondary text
- [x] T034 [US2] Enhance TacticPalette component in client/src/components/TacticPalette.tsx — filter tactics to only those in problem's allowedTactics, group by category if applicable, add search/filter input for large tactic sets

**Checkpoint**: Tactic blocks now show descriptions. Only allowed tactics visible.

---

## Phase 5: User Story 3 — Undo and Reorder Tactics (Priority: P3)

**Goal**: Students can remove any tactic, reorder by dragging, and see the proof state recalculate. Invalid tactics after a change are visually marked.

**Independent Test**: Build a 3-step proof, remove the middle step, verify state recalculates. Reorder and verify.

### Tests for User Story 3

- [ ] T035 [P] [US3] Write unit test for tactic removal in client/tests/unit/useProofState.test.ts — verify removing a step triggers update_tactics with remaining steps, verify state recalculates
- [ ] T036 [P] [US3] Write unit test for tactic reorder in client/tests/unit/useProofState.test.ts — verify reordering triggers update_tactics with new order
- [ ] T037 [P] [US3] Write unit test for invalid tactic display in client/tests/unit/ProofSequence.test.ts — verify tactics with isValid=false show error styling and errorMessage

### Implementation for User Story 3

- [x] T038 [US3] Enhance ProofSequence component in client/src/components/ProofSequence.tsx — add delete button to each tactic step, wire removal to useProofState.removeTactic(index), add visual error state for invalid tactics (red border, error icon, tooltip with errorMessage)
- [x] T039 [US3] Enhance useProofState hook in client/src/hooks/useProofState.ts — implement removeTactic(index) and reorderTactic(fromIndex, toIndex) methods, update steps array and send update_tactics after each change, map server response step validity (isValid, errorMessage) back to UI state
- [x] T040 [US3] Enhance server proof state response in server/src/relay/message-handler.ts — when Lean returns errors for individual tactic lines, map error diagnostics to the specific step index, populate isValid=false and errorMessage for each failing step

**Checkpoint**: Students can freely remove, reorder, and experiment with tactics.

---

## Phase 6: User Story 4 — View Proof State at Any Step (Priority: P4)

**Goal**: Clicking any tactic step shows the proof state at that point.

**Independent Test**: Build a multi-step proof, click each step, verify displayed state matches.

### Tests for User Story 4

- [ ] T041 [P] [US4] Write unit test for step selection in client/tests/unit/ProofSequence.test.ts — verify clicking a step calls setSelectedStep, verify ProofStatePanel receives the correct state for the selected step

### Implementation for User Story 4

- [x] T042 [US4] Enhance ProofSequence component in client/src/components/ProofSequence.tsx — add click handler to each tactic step, highlight the selected step, show step number indicator
- [x] T043 [US4] Enhance ProofStatePanel component in client/src/components/ProofStatePanel.tsx — display proof state for the selected step (from states array by afterStep index), show "Initial State" when no step is selected, show step label ("After step N: tactic_name")
- [x] T044 [US4] Enhance useProofState hook in client/src/hooks/useProofState.ts — add selectedStepIndex state, expose setSelectedStep method, compute currentDisplayState from states array based on selectedStepIndex, default to latest step

**Checkpoint**: All user stories are independently functional.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [x] T045 [P] Add loading spinner component in client/src/components/ProofWorkspace.tsx — show while waiting for Lean process to initialize and during proof state computation
- [x] T046 [P] Add error boundary and connection-lost handling in client/src/components/ProofWorkspace.tsx — show "Service unavailable" message, disable interactions, preserve current tactic sequence, auto-reconnect
- [x] T047 [P] Add basic styling and layout in client/src/index.css — responsive flexbox layout for palette | proof sequence | proof state panel, tactic block card styles, proof complete celebration style
- [ ] T048 Run quickstart.md validation — follow quickstart.md steps on a clean checkout, verify all steps work end-to-end
- [ ] T049 [P] Write E2E test in client/tests/e2e/proof-solver.spec.ts — Playwright test: load page, drag intro tactic, verify state update, drag exact tactic with argument, verify proof complete

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion — BLOCKS all user stories
- **User Stories (Phase 3-6)**: All depend on Foundational phase completion
  - US1 (Phase 3): Can start after Phase 2
  - US2 (Phase 4): Can start after US1 (extends TacticBlock/TacticPalette)
  - US3 (Phase 5): Can start after US1 (extends ProofSequence/useProofState)
  - US4 (Phase 6): Can start after US1 (extends ProofSequence/ProofStatePanel)
  - US2, US3, US4 can run in parallel after US1 is complete
- **Polish (Phase 7)**: Depends on all user stories being complete

### Within Each User Story

- Tests MUST be written and FAIL before implementation
- Hooks before components
- Components before containers
- Server changes before client changes that depend on them
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks T002-T008 can run in parallel after T001
- Foundational tasks T009, T010 must be sequential (process before messages)
- T011, T012 can run in parallel with T009/T010
- T016 (Lean Runner) can run in parallel with server relay work
- US1 tests (T019-T022) can all run in parallel
- US2, US3, US4 can run in parallel after US1 completes

---

## Parallel Example: User Story 1

```bash
# Launch all tests for US1 together:
Task: "Write unit test for useLeanSession hook in client/tests/unit/useLeanSession.test.ts"
Task: "Write unit test for useProofState hook in client/tests/unit/useProofState.test.ts"
Task: "Write unit test for ProofStatePanel in client/tests/unit/ProofStatePanel.test.ts"
Task: "Write unit test for TacticPalette in client/tests/unit/TacticPalette.test.ts"

# Then implementation sequentially:
Task: "Implement WebSocket client service" (T023)
Task: "Implement useLeanSession hook" (T024)
Task: "Implement useProofState hook" (T025)
# These can be parallel:
Task: "Implement TacticBlock component" (T026)
Task: "Implement TacticPalette component" (T027)
Task: "Implement ProofSequence component" (T028)
Task: "Implement ProofStatePanel component" (T029)
# Then compose:
Task: "Implement ProofWorkspace container" (T030)
Task: "Implement App.tsx" (T031)
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL — relay server + Lean integration)
3. Complete Phase 3: User Story 1 (drag-and-drop proof solving)
4. **STOP and VALIDATE**: Can a student solve "P → P" with drag-and-drop?
5. Deploy/demo if ready

### Incremental Delivery

1. Setup + Foundational → Lean relay works
2. Add US1 → Students can solve proofs with drag-and-drop (MVP!)
3. Add US2 → Tactics have descriptions (educational value)
4. Add US3 → Undo/reorder (experimentation)
5. Add US4 → Step-by-step state viewing (deep understanding)
6. Polish → Loading states, error handling, E2E tests

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Verify tests fail before implementing
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- The Lean Runner (T016) is the most uncertain task — may need iteration based on lean4game's approach
- First Lean process spawn is slow (10-30s) — the loading state in T045 is important for UX
