# BUG5: Function Lab: unify Truth Table, Circuit Analyzer and K-map; algebraic steps, wrapping, solver variable and substeps.

Status: approved 2026-12-14. Role: builder-logic.

## Decisions
- Combined tool name: Function Lab.

## Request (Blake, 2026-12-14)
- There are a couple issues within the family of "function tools"
  - Boolean Solver
    - MAke sure you are showing the funciton variable in the steps like F=ABC+AB
      - IF no function variable is provided, use F
        - Otherwise, use the provided variable. 
    - I'd like to minimize the steps taken without skipping anything.
      - If expanding an expression will minimize steps, do that. 
      - If the same operation is performed multiple times in a row on different paris of variables, give substeps that are minimized by default. There should be an option when exporting to show substeps or not. 
      - Suggest any other ways that we could make this a more practical learning tool.
- One page, one input: "I still want to be able to embed each sub-module on its own later. Remember, we want everything as modular as possible."
