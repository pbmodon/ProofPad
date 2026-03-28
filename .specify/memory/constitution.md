<!--
  Sync Impact Report
  - Version change: 0.0.0 → 1.0.0
  - Added principles: Lean-Verified, Visual-First Interaction, Teacher-Empowered Authoring, Test-First, Simplicity
  - Added sections: Technology Constraints, Development Workflow
  - Templates requiring updates:
    - .specify/templates/plan-template.md ✅ no changes needed (generic)
    - .specify/templates/spec-template.md ✅ no changes needed (generic)
    - .specify/templates/tasks-template.md ✅ no changes needed (generic)
  - Follow-up TODOs: none
-->

# ProofPad Constitution

## Core Principles

### I. Lean-Verified (NON-NEGOTIABLE)

All proof checking MUST be performed by the Lean 4 theorem prover. The platform MUST NOT implement its own proof validation logic or shortcuts. Every student submission MUST be verified by a running Lean server process. If the Lean server is unavailable, proof submissions MUST be rejected rather than approximated.

- Lean 4 is the single source of truth for proof correctness
- Tactic application and goal state updates come directly from Lean's LSP responses
- No client-side proof simulation or caching of proof results as "correct"

### II. Visual-First Interaction

Students interact with proofs through a drag-and-drop tactic interface, not a raw text editor. The UI MUST present:

- Available tactics as draggable blocks, filtered by what the teacher has allowed for the problem
- The current proof state (goals and hypotheses) updating live as tactics are added or removed
- Clear feedback when a proof is complete, incomplete, or invalid

The visual layer is a translation layer — it constructs Lean tactic code from the student's block arrangement and sends it to the Lean server. Students MUST NOT need to learn Lean syntax to use the platform.

### III. Teacher-Empowered Authoring

Teachers MUST be able to create and assign proof problems without deep Lean expertise. The platform MUST provide:

- A way to define proof goals (theorem statements)
- A way to restrict which tactics are available per problem
- Assignment management (assign to classes, set due dates)
- Visibility into student progress and completion

Problem authoring may require some Lean knowledge for defining theorem statements, but the platform SHOULD minimize this barrier over time.

### IV. Test-First

All platform code (frontend and backend) MUST follow test-driven development:

- Tests written before implementation
- Tests MUST fail before the corresponding code is written
- Red-Green-Refactor cycle enforced
- Integration tests required for Lean server communication

### V. Simplicity

Start with the minimum viable feature set and expand only when validated by real usage:

- YAGNI: do not build features speculatively
- Prefer fewer, well-tested features over broad but fragile coverage
- Every abstraction MUST justify its existence with a concrete current need
- Complexity MUST be justified in implementation plans

## Technology Constraints

- **Lean 4**: MUST be used for all proof verification, running server-side
- **TypeScript/React**: Primary stack for the web application frontend
- **Server-side Lean**: Lean processes run on a Linux server, communicating via WebSocket + JSON-RPC (LSP protocol)
- **Sandboxing**: Each Lean process MUST be sandboxed to prevent abuse
- The platform MUST handle multiple concurrent Lean sessions (one per active student)

## Development Workflow

- Feature development follows the Spec Kit workflow: specify → clarify → plan → tasks → implement
- All changes go through feature branches
- Constitution compliance is checked during planning phase
- Each user story MUST be independently testable and deliverable

## Governance

This constitution supersedes all other development practices for ProofPad. All implementation plans MUST verify compliance with these principles. Amendments require:

1. Documentation of the proposed change and rationale
2. Impact assessment on existing features
3. Version bump following semantic versioning

**Version**: 1.0.0 | **Ratified**: 2026-03-27 | **Last Amended**: 2026-03-27
