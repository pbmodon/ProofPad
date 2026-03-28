# Problem Definition Format

**Branch**: `001-proof-solver-ui` | **Date**: 2026-03-27

## JSON File Format

Each proof problem is a JSON file in `server/problems/`.

### Schema

```json
{
  "id": "string (unique identifier, matches filename without .json)",
  "title": "string (display name)",
  "description": "string (plain-language problem description)",
  "leanGoal": "string (Lean 4 theorem statement)",
  "leanImports": ["string (Lean modules to import, e.g., 'Mathlib.Tactic.Basic')"],
  "difficulty": "number (0=silent, 1=warning, 2=error for forbidden tactics)",
  "allowedTactics": [
    {
      "id": "string (unique tactic identifier)",
      "name": "string (display name on block)",
      "description": "string (plain-language explanation)",
      "leanSyntax": "string (exact Lean tactic name)",
      "requiresArgument": "boolean",
      "argumentType": "\"hypothesis\" | \"expression\" | null"
    }
  ]
}
```

### Example: Prove P → P

```json
{
  "id": "intro-implication",
  "title": "Prove P implies P",
  "description": "Show that for any proposition P, if P is true, then P is true. This is the simplest possible proof!",
  "leanGoal": "theorem intro_implication : ∀ (P : Prop), P → P",
  "leanImports": [],
  "difficulty": 2,
  "allowedTactics": [
    {
      "id": "intro",
      "name": "intro",
      "description": "Move a hypothesis from the goal into your assumptions. If the goal is 'P → Q', intro gives you 'h : P' and changes the goal to 'Q'.",
      "leanSyntax": "intro",
      "requiresArgument": false,
      "argumentType": null
    },
    {
      "id": "exact",
      "name": "exact",
      "description": "Close a goal by providing exactly the right proof. If the goal is 'P' and you have 'h : P', then 'exact h' finishes the proof.",
      "leanSyntax": "exact",
      "requiresArgument": true,
      "argumentType": "hypothesis"
    }
  ]
}
```

### Example: Modus Ponens

```json
{
  "id": "modus-ponens",
  "title": "Modus Ponens",
  "description": "Given P → Q and P, prove Q. This is one of the most fundamental rules of logic.",
  "leanGoal": "theorem modus_ponens (P Q : Prop) (h1 : P → Q) (h2 : P) : Q",
  "leanImports": [],
  "difficulty": 2,
  "allowedTactics": [
    {
      "id": "exact",
      "name": "exact",
      "description": "Close a goal by providing exactly the right proof term.",
      "leanSyntax": "exact",
      "requiresArgument": true,
      "argumentType": "expression"
    },
    {
      "id": "apply",
      "name": "apply",
      "description": "If the goal is 'Q' and you have 'h : P → Q', apply h changes the goal to 'P'.",
      "leanSyntax": "apply",
      "requiresArgument": true,
      "argumentType": "hypothesis"
    }
  ]
}
```

## Lean Document Synthesis

The relay server constructs a synthetic Lean document from the problem definition and student's tactic sequence:

```lean
-- Line 0: imports
import Mathlib.Tactic.Basic  -- from leanImports

-- Line 1: theorem + by block
{leanGoal} := by
  {tactic_1}
  {tactic_2}
  ...
```

The relay tracks the line offset (number of preamble lines) to correctly map cursor positions when querying proof state at each tactic step.
