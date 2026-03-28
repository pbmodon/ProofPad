import Lake
open Lake DSL

package proofpad where
  leanOptions := #[
    ⟨`autoImplicit, false⟩
  ]

@[default_target]
lean_lib ProofPad where
  srcDir := "."
