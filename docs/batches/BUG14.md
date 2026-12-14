# BUG14: Boolean Solver: full-width SOP, substeps option into export menu, "Your turn" as a mode, header and intro text cleanup, hide the internal check (error instead).

Status: queued 2026-12-14, not dispatched. Role: builder-logic.

## Request (Blake, 2026-12-14)
- In the Boolean Solver, 
  - the SOP form is in a narrow column, while the rest fill the window. 
    - I like the filled window. 
  - Move the "include substeps" option into the export menu. That doesn't need to be on the main bar at all times.
  - "Your turn" should be more like a mode switch. It could also be in the menus.
- Boolean Solver 
  - doesn't need "Work a Boolean expression step by step, with the law named on each line, or prove two expressions equal." above the worked problem. 
  - Make "Minimal product of sums (POS): 26 steps. Inputs: A, B, C, D." (or whatever it is for other forms) a header or get rid of it. 
  - Boolean Solver doesn't need "Algebra from canonical sum of minterms to the minimal form" below. This tool is what provides that to other tools. 
  - Don't display "Every line equals the original expression on all 16 rows of its truth table (checked in code before it is shown)." below. That's an internal check. Just don't display the work if it doesn't and throw an error.
