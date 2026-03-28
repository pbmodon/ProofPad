# Data Model: Interactive Proof Solver

**Branch**: `001-proof-solver-ui` | **Date**: 2026-03-27

## Entities

### ProofProblem

Represents a mathematical proof problem that a student can attempt.

| Field | Type | Description |
|-------|------|-------------|
| id | string | Unique identifier (e.g., "intro-implication") |
| title | string | Display name (e.g., "Prove P implies P") |
| description | string | Plain-language explanation of the problem |
| leanGoal | string | The Lean 4 theorem statement (e.g., "∀ (P : Prop), P → P") |
| allowedTactics | TacticDefinition[] | Tactics available for this problem |
| difficulty | number | Difficulty level (affects restriction enforcement) |

### TacticDefinition

Represents a tactic that can be used in proofs.

| Field | Type | Description |
|-------|------|-------------|
| id | string | Unique identifier (e.g., "intro", "exact", "apply") |
| name | string | Display name shown on the tactic block |
| description | string | Plain-language description of what the tactic does |
| leanSyntax | string | The Lean tactic name as used in code |
| requiresArgument | boolean | Whether the tactic needs an argument when applied |
| argumentType | "hypothesis" \| "expression" \| null | What kind of argument is needed |

### ProofAttempt

Represents a student's current proof-in-progress.

| Field | Type | Description |
|-------|------|-------------|
| problemId | string | Which problem is being attempted |
| steps | TacticStep[] | Ordered list of applied tactics |
| status | "in_progress" \| "complete" \| "error" | Current proof status |

### TacticStep

Represents a single applied tactic in a proof attempt.

| Field | Type | Description |
|-------|------|-------------|
| id | string | Unique ID for this step instance (for DnD tracking) |
| tacticId | string | References TacticDefinition.id |
| argument | string \| null | Argument provided by student (e.g., hypothesis name) |
| isValid | boolean | Whether this step is valid in the current sequence |
| errorMessage | string \| null | Why this step is invalid (if applicable) |

### ProofState

Represents the proof state at a given point in the tactic sequence.

| Field | Type | Description |
|-------|------|-------------|
| afterStep | number | Index in the tactic sequence (-1 for initial state) |
| goals | Goal[] | Remaining goals to prove |
| isComplete | boolean | Whether all goals are resolved |

### Goal

Represents a single proof goal.

| Field | Type | Description |
|-------|------|-------------|
| id | string | Goal identifier |
| hypotheses | Hypothesis[] | Available hypotheses |
| target | string | What needs to be proved (rendered as readable string) |

### Hypothesis

Represents a hypothesis available in the proof context.

| Field | Type | Description |
|-------|------|-------------|
| name | string | Hypothesis name (e.g., "h", "h1") |
| type | string | The type/statement of the hypothesis (rendered as readable string) |

## Relationships

```
ProofProblem 1──* TacticDefinition    (problem defines allowed tactics)
ProofProblem 1──* ProofAttempt        (students attempt problems)
ProofAttempt 1──* TacticStep          (attempt is a sequence of steps)
TacticStep   *──1 TacticDefinition    (each step uses a tactic)
ProofAttempt 1──* ProofState          (state computed at each step)
ProofState   1──* Goal                (state contains goals)
Goal         1──* Hypothesis          (goals have hypotheses)
```

## State Transitions

### ProofAttempt.status

```
[initial] ──(load problem)──> in_progress
in_progress ──(all goals resolved)──> complete
in_progress ──(lean returns error)──> error
complete ──(remove/reorder tactic)──> in_progress
error ──(fix invalid step)──> in_progress
```

## Storage (v1)

Problems are stored as JSON files on the server filesystem:
```
server/problems/
├── intro-implication.json
├── modus-ponens.json
└── ...
```

Proof attempts are ephemeral (in-memory only for v1). No persistence of student work across sessions.
