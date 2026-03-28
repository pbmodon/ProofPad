# WebSocket API Contract

**Branch**: `001-proof-solver-ui` | **Date**: 2026-03-27

## Connection

**URL**: `ws://localhost:8080/ws`

Client connects via WebSocket. The relay server assigns a session and spawns a Lean process.

## Message Format

All messages are JSON with a `type` field:

```json
{ "type": "<message_type>", ... }
```

## Client → Server Messages

### `load_problem`

Load a proof problem and initialize the Lean session.

```json
{
  "type": "load_problem",
  "problemId": "intro-implication"
}
```

**Response**: `problem_loaded` or `error`

### `update_tactics`

Send the complete tactic sequence. Sent after every add, remove, or reorder.

```json
{
  "type": "update_tactics",
  "steps": [
    { "tacticId": "intro", "argument": null },
    { "tacticId": "exact", "argument": "h" }
  ]
}
```

**Response**: `proof_state` or `error`

## Server → Client Messages

### `problem_loaded`

Sent after a problem is successfully loaded.

```json
{
  "type": "problem_loaded",
  "problem": {
    "id": "intro-implication",
    "title": "Prove P implies P",
    "description": "Show that if P is true, then P is true.",
    "allowedTactics": [
      {
        "id": "intro",
        "name": "intro",
        "description": "Move a hypothesis from the goal into your assumptions",
        "requiresArgument": false,
        "argumentType": null
      },
      {
        "id": "exact",
        "name": "exact",
        "description": "Close a goal by providing exactly the right proof term",
        "requiresArgument": true,
        "argumentType": "hypothesis"
      }
    ]
  },
  "initialState": {
    "afterStep": -1,
    "goals": [
      {
        "id": "goal_0",
        "hypotheses": [],
        "target": "∀ (P : Prop), P → P"
      }
    ],
    "isComplete": false
  }
}
```

### `proof_state`

Sent after each `update_tactics` message. Contains the proof state at every step.

```json
{
  "type": "proof_state",
  "states": [
    {
      "afterStep": 0,
      "goals": [
        {
          "id": "goal_1",
          "hypotheses": [
            { "name": "P", "type": "Prop" },
            { "name": "h", "type": "P" }
          ],
          "target": "P"
        }
      ],
      "isComplete": false
    },
    {
      "afterStep": 1,
      "goals": [],
      "isComplete": true
    }
  ],
  "steps": [
    { "index": 0, "tacticId": "intro", "argument": null, "isValid": true, "errorMessage": null },
    { "index": 1, "tacticId": "exact", "argument": "h", "isValid": true, "errorMessage": null }
  ],
  "isComplete": true
}
```

### `error`

Sent when something goes wrong.

```json
{
  "type": "error",
  "code": "LEAN_UNAVAILABLE",
  "message": "Proof verification service is temporarily unavailable"
}
```

**Error codes**:
- `LEAN_UNAVAILABLE` — Lean process failed to start or crashed
- `PROBLEM_NOT_FOUND` — Requested problem ID does not exist
- `INVALID_MESSAGE` — Malformed client message
- `SESSION_EXPIRED` — Session timed out

### `processing`

Sent while Lean is computing (for UI loading indicators).

```json
{
  "type": "processing",
  "status": "checking"
}
```
