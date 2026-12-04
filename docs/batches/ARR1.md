# ARR1: Build circuit from function as a logic array

Requested 2026-12-03 (top priority bug). Owned paths: `tools/shared/src/logic`, `tools/logic`.

## Status

In review on `arr1` (52b54da), not merged. No new on-screen strings.

## What changed

- `tools/shared/src/logic/array.js` (new): lays out each output's minimal two-level form as a logic array.
  - Input ports on top, rails in variable order, 4 steps apart (more under long names). A variable used both ways gets its complemented rail 4 to the right, branching at a dot 2 below the port; one used only complemented has its inverter in line under the port. Inverters point down at the top of their rails.
  - One row per term, top to bottom in minimal-term order, with a gate of as many inputs as literals (pack `symbols-v0.5.2`, 2 to 8 inputs). A single-literal term runs its rail straight into the gathering gate.
  - Term outputs run right, then down into one wide gate rotated to point down, top row into the rightmost input so nothing crosses; F sits below it. A single term goes straight right to F.
  - AND-OR; OR-AND is the dual; NAND only uses wide NANDs, tied-input NANDs as inverters.
  - Each rail ends at its last tap. Every tap carries a junction and a solder mark, so the editor draws a dot at every tap and nowhere else.
  - Several outputs share the rails and are stacked below each other.
- `tools/shared/src/logic/build.js`: `buildCircuit` uses the array instead of the 2-input tree and `svlayout`; new `termsOf`.

## Limits

- No chaining is needed up to 8 literals per term or 8 terms (the pack has 2 to 8 inputs).
- 9 to 64 terms: gathered in groups of up to 8, then one more gate (NAND only puts a tied NAND after each group). 5-variable parity (16 terms) builds as two 8-input ORs into a 2-input OR.
- More than 64 terms, or a term of more than 8 literals, is refused with a message.

## Checks

- `tools/shared/test/logic/array.test.js` (new): pin table against the pack's JSON; hand-checked positions, nets and wires for F = A·B̄·C̄ + B·C; for 1 to 5 variables (single literal, single term, single-literal terms, a don't care, parity, fixed random tables) in all three styles and a two-output case, the Analyzer reads the circuit back as the function, and the editor's nets equal the circuit's, lint is clean, every wire is on the grid and orthogonal, no two nets touch, and dots are exactly at the taps.
- INT1's `function.test.js` passes unchanged. All unit suites pass (shared 181, figure-editor 84, schematic-editor 434, timing 130, simulator 60, number-systems 52, truth-table 24, analyze 32, kmap 18, solver 19).
- Privacy scan clean, `sri.js --check` clean, one full render.
- Browser: F = AB'C' + A'BD + CD' typed in the Workbench, built in all three styles, light and dark at 1280 px; "Circuit matches the function" each time, no page errors. Run from a scratch script; a permanent scenario in `tools/figure-editor/test/browser/scenarios.js` is outside ARR1's paths (for the Steward: the existing `fnbuild` scenario still covers build and read-back).

## Decision for Blake

Over 8 terms: gather in groups of up to 8 and then one more gate (current), or refuse and ask for a smaller function?
