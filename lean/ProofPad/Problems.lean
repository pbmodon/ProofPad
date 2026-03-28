-- ProofPad problem definitions
-- Sample theorems that students will prove

theorem intro_implication : ∀ (P : Prop), P → P := by
  intro P h
  exact h

theorem modus_ponens (P Q : Prop) (h1 : P → Q) (h2 : P) : Q := by
  exact h1 h2
