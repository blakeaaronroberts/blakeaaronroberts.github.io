# INT2: manual truth-table entry in the Workbench, the integration matrix and fixes

Requested by Blake on 2026-12-03 (top priority): "I need to be able to enter a truth table and generate the rest of the
artifacts on the Workbench. Right now I can't manually enter one. I need full compatibility and cross-pollination
within the entire suite."

Branch `int2` (worktree `site-int2`), rebased on INT1's `bc617d5`. Builder: builder-logic. Not merged.

## Status

In review on `int2` (9de9da4), not merged. The P0 works: on an empty Workbench, a truth table entered by hand builds the
circuit, and every view follows (Function views, K-map, Algebra, SystemVerilog, Analyzer read-back).

## Commits

| SHA | What |
|---|---|
| 79c6a06 | `tools/shared/src/logic/table.js`: `addInput`, `removeInput` (both keep the rows), `fromPasted` (CSV, tab, Markdown or spaced; rows in any order; X, x, - are don't cares), `starterFunctions`; 5 tests. |
| d7227b4 | Truth table "Enter rows": Add input, Remove last input, Paste a table, typed 0/1/X on a cell (focus moves to the next row). A new input count in the Inputs field keeps the rows instead of clearing them. |
| e99955a | `idOfShown`: a display name (Cin) maps back to the table's id (C). A table copied from the Workbench now pastes back, and the Inputs field accepts the shown names. Before this, both failed with "Cin is not an input name". 2 tests. |
| 1b0c63c | `tools/figure-editor/src/function.js` (the `change` handler only, as INT1 agreed): when a function is written on an empty circuit, the circuit is built from it. The circuit keeps following later writes while it is still the circuit built there. After a hand edit, a write only sets the function, and the status bar shows where the two differ. A constant output is written but not built, with a status message. |
| 9de9da4 | Browser scenario `ttentry` in `tools/figure-editor/test/browser/scenarios.js`, which is outside my owned paths (see Notes for the Steward): two pressed cells build XOR; a typed X; Add input; a pasted full adder builds and reads back; the SV module has the ports; light and dark at 1280 and 375 px. |

## Integration matrix (Workbench and standalone)

Read from the code and tried live on the rendered site, on `int2` at 9de9da4.

- **W**: works.
- **B**: broken.
- **M**: missing.
- **n/a**: not relevant.

Sequential circuits are left to WB1, the FSM work.

| Source → Target | Schematic | SystemVerilog | Truth table | K-map | Expression and minimal forms (B1 steps) | Analyzer | Timing / simulator |
|---|---|---|---|---|---|---|---|
| Schematic (Workbench) | n/a | W | W | W | W | W | W (Simulator reloads after each edit) |
| SystemVerilog import (Workbench) | W | n/a | W | W | W | W | W |
| Truth table, hand entry (Workbench) | **W (fixed: auto-build; Build button)** | **W (fixed: through the built circuit)** | n/a | W | W | **W (fixed)** | W (through the circuit) |
| K-map cells (Workbench) | **W (fixed: auto-build)** | **W (fixed)** | W | n/a | W | W | W |
| Expression, truth table "From expressions" (Workbench) | **W (fixed: auto-build)** | **W (fixed)** | W | W | W | W | W |
| Algebra / solver as a source (Workbench) | M | M | M | M | n/a | M | M |
| Timing section's own truth-table pane | B | M | B | M | M | W (Check against circuit) | n/a |
| Simulator scenario (Workbench) | n/a | M | n/a | n/a | n/a | n/a | M (scenario and trace changes go unheard by the host) |
| Standalone truth table, K-map, solver, analyzer | M (no Open in Workbench) | M | W (function files) | W (function files) | W (function files) | W (circuit file in) | M |
| Number systems | n/a | n/a | n/a | n/a | n/a | n/a | n/a |

Counts, out of 52 cells that are not n/a:

- **Now, with INT1 and INT2:** 36 W, 2 B, 14 M.
- **At a6d4388:** 17 W, 21 B, 14 M.
  - On an empty canvas, all 19 cells from the truth-table, K-map and expression sources were B.
  - INT1 restored the views. INT2 added the entry and the automatic build.

Causes of what remains:

1. **The solver as a source.** The Workbench mounts Algebra with only `solver.goal`, `solver.turn` and `solver.export`. It has no expression input and emits no change. Expressions can be entered through the truth table instead. The fix is in function.js's mount options (`solver.input`), plus the solver emitting `change`.
2. **The timing pane's truth table** (R1 LaTeX table, Generate, Autofill, Check) is a parallel path in the schematic-editor `app.js`. It never reads or writes `groups.function`. "B" means it can disagree with the Function section's table. It should become a view of the one function, or be removed in favour of it.
3. **Simulator scenario.** The host loads the circuit into the Simulator but does not listen for its events. Scenarios are not saved with the figure, and traces do not reach the Timing Diagram.
4. **Standalone cross-links.** The standalone tools exchange only function files. The Workbench needs a way to take a function (for example `?function=` or a file opened through `?open=`), plus an "Open in Workbench" button in each logic tool.
5. **Constant outputs** are still refused by `buildCircuit`. This is INT1's decision, and Blake has not decided it yet.
6. **Sequential sources** (FSM): WB1.

## Ranked remainder (most value first)

1. Make the timing pane's truth table the one function. It is the only place two tables can disagree.
2. Add an Open-in-Workbench path for function files from the standalone logic tools: host side plus one button per tool.
3. Add Algebra as an expression source in the Workbench (the `solver.input` feature and a `change` event).
4. Save simulator scenarios with the figure and send traces to the Timing Diagram.
5. Make the style selector rebuild a circuit that is still following the function (AND-OR, NAND, OR-AND).
6. Swap INT1's `STARTER` for `starterFunctions(schema)` after both merge, or delete one of the two.

## Checks

- **Unit suites.** All pass:
  - schematic-editor 434, timing 130, figure-editor 84, shared 167, simulator 60;
  - number-systems 52, truth-table 24, analyze 32, kmap 18, solver 19, toys 22.
- **Privacy, SRI and render.**
  - The privacy scan is clean (1949 files plus the rendered site).
  - `sri.js --check` passes.
  - One `quarto render` ran, exit 0.
- **Browser.**
  - `check.js ttentry` passes at light and dark, 1280 and 375 px. The first run had a wrong expected value in the test itself (`001111--`), which I corrected.
  - The four screenshots were looked at.
  - The full browser run was skipped (the coordinator's instruction to wrap up).

## New strings (unapproved)

- Buttons:
  - "Add input"
  - "Remove last input", with the tooltip "Keeps the rows where the last input is 0"
  - "Use this table"
- Disclosure: "Paste a table".
- Hint: "A heading row of names, then one row per input combination; columns split by commas, tabs, spaces or |. The first columns are the inputs: 4 rows means 2 inputs, 8 rows 3."
- Changed hint: "Press a cell in the table to step it through 0, 1 and X (don't care), or type 0, 1 or X on it. The first input is the most significant bit."
- `fromPasted` errors:
  - "Paste a table: a heading row of names, then one row per input combination."
  - "Start the table with a heading row of names, for example  A B F ."
  - "N rows were pasted. A truth table has one row per combination of its inputs: 2, 4, 8, 16 ... rows."
  - "N rows means n inputs, so the table needs at least one output column after them."
  - "Two columns have the same name."
  - "Row i has k values; the heading has m."
  - "Row i: an input is "c"; inputs are 0 or 1."
  - "The inputs … appear twice (row i)."
  - "Row i: "c" is not 0, 1 or X."
- Auto-build status messages:
  - "Built the circuit from the function: N gates, <style>. Undo (Ctrl+Z) brings the figure back." (INT1's wording, reused)
  - "The circuit was not rebuilt: <reason>"

## Notes for the Steward

- Two files outside my owned paths are in this diff:
  - `tools/figure-editor/src/function.js` (the `change` handler; assigned to me through the coordinator and agreed with INT1);
  - `tools/figure-editor/test/browser/scenarios.js` (the new `ttentry` scenario only).
- `int2` is based on `bc617d5`. Main now has INT1 merged as `541c838`. Expect a clean merge, but rebase before merging.

## Decision for Blake

Should the circuit keep rebuilding itself from table edits until it is edited by hand (what INT2 does now)? The
alternative is to build only on an empty canvas and otherwise wait for the Build button.

## INT4 strings (unapproved)

"Open in Workbench" (one button on the Truth table, K-map, Solver, Analyzer, Schematic Editor and Timing Diagram pages; absent in embeds).
Not applicable: Number systems (no Workbench representation), Simulator (has its own), Figure Editor (is the Workbench).

## INT5: Algebra as a source (strings, unapproved)

- No new button or label. The expression box now shows in the Workbench's Algebra view and writes the function as you type (200 ms pause).
- Its box holds every output, one per line (`;` also separates). The working shown is of the first line.
- Errors are the parser's own, unchanged: "expected a variable, 0, 1 or ( at the end"; for several lines "Line 2: ..."; "Two lines are named F."; "These expressions use N inputs; this tool takes at most 8." Invalid text changes nothing.
- Expressions have no don't cares: every row is 0 or 1. The hint "Type one expression. ..." still says one expression in the Workbench.
