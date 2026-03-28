# Feature Specification: Interactive Proof Solver

**Feature Branch**: `001-proof-solver-ui`
**Created**: 2026-03-27
**Status**: Draft
**Input**: User description: "Students can solve a pre-configured math proof by dragging and dropping allowed Lean tactics, with live proof state feedback showing goals and hypotheses updating in real time"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Solve a Proof with Drag-and-Drop Tactics (Priority: P1)

A student opens a pre-configured proof problem. They see the current proof state: a goal to prove and any available hypotheses. A palette of allowed tactics is displayed as draggable blocks. The student drags a tactic (e.g., "intro") into the proof area. The proof state immediately updates to show the new goal and any new hypotheses. The student continues adding tactics until the proof is complete. The system displays a clear "Proof Complete" indicator when all goals are resolved.

**Why this priority**: This is the core interaction — without it, there is no product. A student solving a single proof with drag-and-drop tactics and live feedback is the minimum viable experience.

**Independent Test**: Can be fully tested by loading a simple proof problem (e.g., prove P → P), dragging tactics to solve it, and verifying the proof state updates correctly at each step and shows completion.

**Acceptance Scenarios**:

1. **Given** a student has opened a proof problem with the goal "P → P", **When** they drag the "intro" tactic into the proof area, **Then** the proof state updates to show a new hypothesis "h : P" and the remaining goal "P".
2. **Given** a student has applied "intro" and sees hypothesis "h : P" with goal "P", **When** they drag the "exact h" tactic into the proof area, **Then** the system displays "Proof Complete" with no remaining goals.
3. **Given** a student has built a partial proof with multiple tactics, **When** they remove a tactic from the middle of their proof, **Then** all subsequent proof states are recalculated and the display updates accordingly.

---

### User Story 2 - View Available Tactics with Descriptions (Priority: P2)

A student sees a tactic palette showing only the tactics allowed for the current problem. Each tactic block displays the tactic name and a brief plain-language description of what it does (e.g., "intro: Moves a hypothesis from the goal into your assumptions"). Students can read descriptions to decide which tactic to try next.

**Why this priority**: Without tactic descriptions, students are guessing blindly. This makes the tool educational, not just mechanical.

**Independent Test**: Can be tested by loading a problem with a restricted tactic set and verifying that only those tactics appear, each with a name and description.

**Acceptance Scenarios**:

1. **Given** a proof problem that allows only "intro", "apply", and "exact" tactics, **When** the student views the tactic palette, **Then** exactly those three tactics are displayed with their names and descriptions.
2. **Given** a proof problem with restricted tactics, **When** the student looks at the palette, **Then** no tactics outside the allowed set are visible or usable.

---

### User Story 3 - Undo and Reorder Tactics (Priority: P3)

A student can remove any tactic from their proof sequence and reorder tactics by dragging them to a new position. After any change, the proof state recalculates from the beginning of the tactic sequence and updates the display. This lets students experiment freely without fear of getting stuck.

**Why this priority**: Experimentation is essential for learning proofs. Students need to try different approaches, back up, and rearrange without starting over.

**Independent Test**: Can be tested by building a 3-step proof, removing the middle step, verifying the state updates, then reordering and verifying again.

**Acceptance Scenarios**:

1. **Given** a student has applied three tactics in sequence, **When** they remove the second tactic, **Then** the third tactic is re-evaluated against the new proof state after only the first tactic, and the display updates.
2. **Given** a student has applied tactics A then B, **When** they drag tactic B before tactic A, **Then** the proof state recalculates with B applied first, then A, and shows whether this new order is valid.
3. **Given** a student removes a tactic that causes subsequent tactics to become invalid, **When** the proof state updates, **Then** the invalid tactics are visually marked as errors with an explanation of why they no longer apply.

---

### User Story 4 - View Proof State at Any Step (Priority: P4)

A student can click on any tactic in their proof sequence to see the proof state at that specific point — the goals and hypotheses as they were after that tactic was applied. This helps students understand the effect of each individual tactic.

**Why this priority**: Understanding the step-by-step transformation of proof state is the primary learning objective. This makes the invisible visible.

**Independent Test**: Can be tested by building a multi-step proof and clicking each step to verify the displayed state matches expectations.

**Acceptance Scenarios**:

1. **Given** a student has applied five tactics to build a proof, **When** they click on the third tactic in the sequence, **Then** the proof state panel shows goals and hypotheses as they exist after the third tactic.
2. **Given** a student is viewing the state at step 3, **When** they click on step 1, **Then** the displayed state changes to show the state after step 1.

---

### Edge Cases

- What happens when a student drags a tactic that is not applicable to the current proof state? The system MUST show a clear error message explaining why the tactic cannot be applied, and the tactic MUST NOT be added to the proof sequence.
- What happens when the proof verification service is temporarily unavailable? The system MUST display a clear "Service unavailable" message and disable tactic interactions until the service recovers. It MUST NOT lose the student's current proof progress.
- What happens when a student applies a tactic that creates multiple sub-goals? The proof state MUST display all sub-goals clearly, and the student MUST be able to work on each sub-goal.
- What happens when the student's tactic sequence is valid but the proof is not yet complete? The system MUST clearly distinguish between "in progress" and "complete" states.
- What happens if a reorder results in an entirely invalid proof sequence? Each invalid tactic MUST be individually marked, and valid tactics preceding them MUST still show correct state.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST display the current proof state (all goals and hypotheses) and update it within 2 seconds of any tactic change.
- **FR-002**: System MUST present allowed tactics as draggable blocks in a tactic palette.
- **FR-003**: Students MUST be able to add tactics to their proof by dragging from the palette to the proof area.
- **FR-004**: Students MUST be able to remove any tactic from their proof sequence.
- **FR-005**: Students MUST be able to reorder tactics by dragging them to new positions within the proof sequence.
- **FR-006**: System MUST recalculate and display the complete proof state after any tactic addition, removal, or reorder.
- **FR-007**: System MUST display a clear "Proof Complete" indicator when all goals are resolved.
- **FR-008**: System MUST show error feedback when a tactic cannot be applied to the current proof state, with an explanation.
- **FR-009**: System MUST only show tactics that are allowed for the current problem — no access to restricted tactics.
- **FR-010**: Each tactic block MUST display a name and a brief plain-language description.
- **FR-011**: System MUST allow students to click any step in their tactic sequence to view the proof state at that point.
- **FR-012**: System MUST preserve the student's current proof progress if the verification service becomes temporarily unavailable.
- **FR-013**: System MUST clearly display multiple sub-goals when a tactic creates them.
- **FR-014**: System MUST visually distinguish between valid tactics, invalid tactics (errors), and the overall proof status (in progress vs. complete).

### Key Entities

- **Proof Problem**: A mathematical statement to be proven, with a defined goal, an optional set of starting hypotheses, and a list of allowed tactics. Created by a teacher.
- **Tactic**: A proof step that transforms the proof state. Has a name, a description, and may accept arguments. Each problem defines which tactics are available.
- **Proof State**: The current state of a proof attempt at any point — includes a list of remaining goals and available hypotheses. Changes after each tactic application.
- **Proof Attempt**: A student's ordered sequence of applied tactics for a specific proof problem. Tracks the student's progress toward completion.
- **Student**: A user who solves proof problems. Identified by authentication credentials.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Students can complete a simple proof (3-5 tactic steps) in under 5 minutes on their first attempt using the drag-and-drop interface.
- **SC-002**: Proof state updates are visible to the student within 2 seconds of any tactic change (add, remove, reorder).
- **SC-003**: 90% of students can successfully solve a guided introductory proof without external help.
- **SC-004**: Students can undo and redo tactic changes without losing progress or encountering errors.
- **SC-005**: System supports at least 30 concurrent students solving proofs simultaneously without degradation.

## Assumptions

- Students have stable internet connectivity (proof verification requires server communication).
- Mobile support is out of scope for v1 — the drag-and-drop interface targets desktop browsers.
- Authentication and user management are out of scope for this feature — the proof solver works with a pre-configured problem loaded directly.
- Teacher-side problem authoring and assignment management are separate features to be specified later.
- A proof problem with its allowed tactics and goal will be provided as pre-configured data for this feature; the mechanism to create and manage problems is not part of this scope.
- Standard session-based authentication will be used when user management is introduced in a later feature.
- Tactic arguments (e.g., specifying which hypothesis to use with "exact") will be handled through a simple input prompt or dropdown when the tactic is dropped, not through free-text Lean syntax.
