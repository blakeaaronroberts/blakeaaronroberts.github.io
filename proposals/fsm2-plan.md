# FSM2 plan: FSM editor, full authoring and generation

Plan only. No code. Author: builder-editor, branch `fsm2`. Inputs: `docs/batches/FSM2.md` (Blake 2026-12-11), cards `skills/fsm-editor/editor`, `skills/editor-core`, `proposals/shell1-plan.md` (branch shell1), `proposals/wb1-fsm-plan.md`, and the code named below. `docs/batches/FSM1.md` does not exist. No screenshots. Not read in full: the simulator, `sv/` internals, `config.js` beyond its role.

## 0. Summary

Keep `tools/fsm-editor` and its document. Add a **derived analysis layer** (pure JS, no DOM) between the document and the views: `fsm-diagram` -> `fsm/0.x` -> table, encoding, excitation, equations, circuit, SV, timing, steps. Make table and equation entry points that write a new source, as the Workbench truth table does. Most generators exist in the pinned model (`fsm.mjs`: `encode`, `toTable`, `toEquations`, `fromEquations`, `simulateSteps`, `equivalent`; `circuit.mjs`: `toCircuit`, `toScenario`) and in `tools/shared/src/logic/` (`machine.js`, `steps.js`, `kmapmap.js`, `export.js`, `fsmdiagram.js`). **Gaps need circuit-model changes** (SR, JK/T circuits, async reset, clock edge, mixed outputs, registered outputs, don't-care marks): not ours; Steward routes to builder-model (section 3).

## 1. Exists vs missing

| Wanted (Blake) | Today | Missing |
|---|---|---|
| Draw diagram | done: states, arcs, `when`, Moore/Mealy outputs, loops, bends | curved-arc handle, side pane (Feature 1 list), arc label mode switch |
| Transition/output tables as entry | `tables.js` makes LaTeX only (read-only) | editable tables (state table, transition table), table -> doc |
| Equations as entry | none | equation editor, `fromEquations` path, hand-edit flag |
| Circuit/SV as entry | none | `circuitToFsm` (WB1 CMx, builder-model; check merge state) and SV via WB1.4 route |
| Flip-flop D, JK, T | `toEquations` does d, jk, t; `toCircuit` D only | SR; JK/T circuits (symbols are drafts: approved elements only) |
| Encoding binary/gray/one-hot/user | `setEncoding`, `setCode`, `encode` | UI for per-state codes, bit names, validation messages |
| Unspecified/overlap flags | `problems()` (doc.js) reports; `unlisted` error/stay | don't-care marks, overlap list with fix, minimizer use of don't-cares |
| Equations raw + minimized | `toEquations` (codes unused = don't cares) | views, raw vs minimized toggle (reuse `equationsOf`, `latexEquations`) |
| Circuit in schematic editor | `toCircuit` (D) | hand-off to schematic (reuse `handoff.js`), JK/T/SR |
| SystemVerilog | none here | generator from fsm (section 4) |
| Timing from input sequence | `toScenario`, `simulateSteps` | input-sequence editor, timing-tool hand-off |
| Options: reset state, sync/async, edge, unused-state | `reset`, `reset_input` (sync, active-high), `unlisted` | async, edge, active level, unused-state to reset |
| Moore, Mealy, mixed, registered | moore, mealy | mixed, registered outputs |
| Worked steps | `stepsOf`, `mapOf`, `machineMarkdown` | step builder for FSM (state table, encoding, excitation tables, K-maps, equations) |
| Export all | SVG, PNG, LaTeX tables, ZIP | markdown/steps, SV, equations LaTeX, CSV, "export all" |

## 2. Model and formats

Rule: no editor-only data in suite formats (card). Three layers:

1. `fsm/0.1.1` (suite, circuit-model, pinned): states, transitions, kind, `reset`, `reset_input`, `unlisted`, `encoding` (binary/gray/one_hot/user + `bits`), `flipflop` d/jk/t. Everything already round-trips today. FSM2.1-FSM2.6 stay inside it.
2. `fsm-diagram/0.1` (editor-only, doc.js): add `fsm-diagram/0.2` with optional `machine.options` `{ clockEdge, resetStyle, resetLevel, unused, registeredOutputs }`, `dontCares` and `labelMode` per arc, and `source` `{ kind: "diagram"|"table"|"equations", edited: bool }`. `parse()` accepts 0.1 and 0.2 (0.1 loads with defaults); `serialize` writes 0.2. Test: 0.1 fixture loads, saves as 0.2, loads again equal.
3. `fsm/0.2` (new, builder-model, pinned copy here): needed only to carry options **through the suite** (SV import, Workbench, simulator): `flipflop` adds `sr`, `reset` object `{ state, input, sync, level }`, `clock_edge`, `output_kind` (moore/mealy/mixed/registered), per-transition `dont_care`. Until it exists, options live in layer 2 and are lost on `save("fsm")`; the tool says so (unapproved string). Back-compat: 0.1 readers must reject unknown major; 0.2 supersets 0.1.
Project ZIP: `fsm.json`, `fsm-layout.json` unchanged; add `fsm-options.json` (`fsm-options/0.1`) for layer-2 options until fsm/0.2 lands. Needs `project.js` entry: not ours; Steward routes to PX1 owner.

**Sync model.** One source at a time (`source.kind`). Editing diagram -> kind diagram. Typing a table or equations -> that becomes the source; the diagram is regenerated (layout reused where state ids match, else `layoutFsm`) and marked "derived" until the user edits the diagram, which makes diagram the source again and discards typed tables with a Undo-able confirm (one history step, as the card requires). Same behaviour as the Workbench truth table.

**Mixed machine.** Moore state outputs plus Mealy arc outputs; each output name is `moore` or `mealy` (`machine.outputKind[name]`). Layer 2 only until fsm/0.2. `toFsm()` for a mixed machine: refuse the `fsm` save with `cannotShow`-style message? Recommendation: write as Mealy by copying state outputs onto its arcs (lossless in behaviour); document it.
**Registered outputs.** Option on a Mealy or Moore output: output goes through a D flip-flop (one clock late). Realised in generation only (extra FF and equation `z_reg`), not in the diagram.

## 3. Generators and reuse

New folder `tools/fsm-editor/src/gen/`, each module pure, one test file each. Imports only `tools/shared/` (pinned copies read-only).

| Module | Does | Reuses |
|---|---|---|
| `analysis.js` | one cached result per document revision: fsm, encoding, table, problems, overlaps, unspecified | `toFsm`, `problems`, `encode`, `toTable`, `behaviour` |
| `tabled.js` | state/transition/output tables, both text and editable; table -> fsm | `toTable`, `fromFsm`, `tables.js` (LaTeX stays) |
| `excitation.js` | per-FF-type excitation tables (D, T, JK, SR) | `EXCITE` is private to `fsm.mjs`: copy the four rules into a tested local table, check against `toEquations` for d/jk/t; SR = (S,R): 0->0 0,-; 0->1 1,0; 1->0 0,1; 1->1 -,0 |
| `equations.js` | raw (canonical SOP over minterms) and minimized with don't-cares; per FF input | `toEquations`, `minimize` (`kmapmap.js`), `equationsOf`, `latexEquations`; SR excitation built here from the table, then minimized |
| `fromeq.js` | equations -> machine | `fromEquations`; its `report` (unreachable, don't-cares) becomes flags |
| `circuit.js` | D-FF circuit | `toCircuit`; for JK/T/SR: a plan, not code, until symbols approved (Blake decision 3) |
| `sv.js` | SystemVerilog text | see section 4 |
| `timing.js` | input sequence -> scenario/trace -> timing figure | `toScenario`, `withStates`, `simulateSteps`; timing tool import via `tools/shared/src/handoff.js` |
| `steps.js` | worked-solution blocks | `stepsOf`, `mapOf`, `machineMarkdown`, N1 and solver step style |
| `circuitin.js` | circuit/SV -> fsm | `circuitToFsm` (WB1 CMx), `readMachine` (`machine.js`); SV via the WB1.4 route |

Dependencies that are **not ours** (Steward routes): builder-model for `fsm/0.2`, SR/JK/T support in `toCircuit`, `circuitToFsm` if not merged; builder-logic if a shared steps helper should move into `logic/`.

## 4. SystemVerilog

Text generator, not the schematic's SV importer. Style: `typedef enum` for states when encoding is binary or user-named; `always_ff @(posedge clk)` (edge option), sync or async reset (`always_ff @(posedge clk or posedge rst)`), `always_comb` next-state `unique case`, outputs `assign` or `always_comb` (Moore on state, Mealy on state+inputs), registered outputs in the `always_ff`. One-hot: encoding as parameters. Unused states: `default: next = RESET_STATE;` or `'x` (don't care). Check: parse our output with `sv/` importer (WB1.4 route) and require `equivalent()` with the source fsm. SV is also emitted as a figure-free text file in export-all. Reuse `logic/export.js` `verilogAssign` only for equation-style output (second style: "equations", for students).

## 5. Moore and Mealy behaviour

- Moore: outputs on states; table gets output columns, outputs depend on state bits.
- Mealy: outputs on arcs; outputs depend on bits and inputs; arc label shows `when / outputs`.
- Mixed (layer 2): per-output kind; table shows both. Registered: output FF added; timing shows one-cycle delay.
- Switching kind in the UI: Moore->Mealy copies state output onto each outgoing arc; Mealy->Moore refuses with the first conflicting state listed (a state whose outgoing arcs disagree) and offers "split state" as a later step. One undo step.

## 6. Overlaps, unspecified, don't-cares

`analysis.js` gives per state: overlap input-vectors (two arcs true at once), unspecified vectors, which arcs. Flags shown on diagram (arc and state marked) and in the Problems list; click selects. Fixes offered: "make unspecified a don't care", "stay in state", "go to reset", and for overlaps "first arc wins" is **not** offered (it hides a bug); user edits the arc. A don't-care transition has no `to`: layer 2 `dontCares: [{ from, vector }]`; the minimizer treats next-state and Mealy outputs there as `-`. Moore state outputs `-` already exist. Generated tables show `X`.

## 7. Labels

Arc label modes: expression (`A'B`) or vector patterns (`01-`), plus output list. `whenOf`/`whenText` already switch type by text shape; add a per-arc `labelMode` view toggle that converts the *display* (via `parse` and a minterm-to-pattern conversion) and stores `when` in one form. Rule: store as typed; a conversion button rewrites. Switching never changes meaning (test: both forms give equal `toTable`).

## 8. Layout and chrome (provisional, depends on SHELL1)

SHELL1 replaces the core's page with a shared shell (toolbar, rail with flyout panes, status bar, Export window, Keys). So:
- **Independent of SHELL1:** every module in sections 2-7, the analysis layer, exports as functions, tests.
- **Depends on SHELL1:** where the views live. Provisional: rail panes **Machine** (kind, I/O, reset, options), **Encoding**, **Tables**, **Equations**, **Output** (circuit, SV, steps, timing). The diagram is the stage; a table or equation pane can open as a wide flyout or as a second stage tab. The editable table/equation widgets are tool-supplied DOM (not shell). Export window is the shell's `createExportWindow`, with FSM2 providers. Arc-curve handle and side pane belong in the shell's Selection pane.
- Until SHELL1 merges, FSM2.1 to FSM2.7 build only logic; UI steps (FSM2.8 on) wait for it. If SHELL1 slips, an interim `config.pane` text view (read-only) is possible but a throw-away: not recommended.

## 9. Steps (one builder each, tests first, REVIEW STOP at the end of each)

Tests: `quarto run tools/fsm-editor/test/run.js` plus `quarto run tools/shared/test/run.js` when core files are touched. Each step adds its test file first and a fixture set: detector_1011, traffic_light, plus a 3-bit counter, a Mealy sequence detector with overlaps, and a machine with unspecified transitions.

| Step | What | Tests first | Waits on |
|---|---|---|---|
| FSM2.1 | `fsm-diagram/0.2`, options, `source`, parse/serialize, 0.1 load | 0.1 loads; round trip; bad options refused; one-undo-step | none |
| FSM2.2 | `analysis.js`, `tabled.js`: flags (overlap, unspecified), state/transition tables, table -> doc, don't-care marks | tables equal `toTable` on every fixture; overlap/gap vectors hand-checked; table edit round trip | none |
| FSM2.3 | `excitation.js`, `equations.js`: D/JK/T/SR, raw vs minimized with don't-cares | excitation tables hand-checked; d/jk/t equal `toEquations`; minimized `equivalent` to raw; SR truth rule | none |
| FSM2.4 | `fromeq.js`: equations as entry; report flags | `fromEquations(toEquations(f))` `equivalent` to f; unreachable code reported | FSM2.3 |
| FSM2.5 | `sv.js` (+ options: edge, async/sync, unused) | golden text per option; importer round trip `equivalent` | FSM2.1 |
| FSM2.6 | `timing.js`, input sequence parser, `steps.js` (worked steps) | sequence -> expected trace on fixtures; steps blocks list (state table, encoding, excitation, K-maps up to 4 vars, equations) match hand solution; 5+ variables refused with message | FSM2.3 |
| FSM2.7 | `circuit.js`: D circuit via `toCircuit` with options; JK/T/SR plan stub that refuses until symbols exist | simulated circuit equals `simulateSteps`; refusals worded | builder-model for options if wanted |
| FSM2.8 | UI: Machine and Encoding panes, flags on diagram, label modes, arc curve handle | DOM tests via `test/dom.js`; each edit one undo | SHELL1 |
| FSM2.9 | UI: Tables and Equations panes as entry points, source/derived indicator, confirm on overwrite | editing a cell makes table the source; diagram edit asks first | SHELL1, FSM2.2-2.4 |
| FSM2.10 | UI: Output pane (circuit to schematic, SV, steps, timing hand-off) | hand-off round trip; copy and download | SHELL1, FSM2.5-2.7 |
| FSM2.11 | Exports: SVG/PNG/LaTeX (figure, tables, equations), SV, markdown steps, CSV, "export all" ZIP incl. `fsm-options.json` | ZIP contents list; exports refuse while labels untypeset (core rule) | FSM2.10 |
| FSM2.12 | Reverse path: circuit and SV in via `circuitToFsm`, reverse with Workbench | circuit -> fsm -> circuit equivalent | model's `circuitToFsm`, WB1.4, SHELL1 |
| FSM2.13 | Mixed and registered outputs (needs fsm/0.2 to be useful suite-wide) | behaviour table with delay; save as Mealy lossless | builder-model |

Count: 13. Steps 1-7 can run in a worktree before SHELL1; run 1,2,3 in parallel only if Blake raises the four-agent limit (they touch different files).

## 10. Risks

- Pinned model gaps (SR, options): editor works around in layer 2, but suite tools drop options. Mitigation: fsm/0.2 early (decision 1).
- Scale: `MAX_VARIABLES` 8 and K-maps cap at 4 variables; one-hot machines with many states blow past 8 bits. Show equations without K-maps; refuse circuit above the limit with a message.
- Don't-care semantics for Mealy outputs vs next-state must stay consistent in `fromEquations` round trips.
- Two sources: stale derived data. Mitigation: `analysis.js` keyed by revision; one place decides the source.
- Async reset in SV and in the circuit model (D flip-flop with set/reset exists as `d_flipflop_sr`; whether it is approved: check). Timing diagram must show async reset truthfully.
- Pedagogy vs correctness: steps must match the solver's wording; mismatch across tools confuses students. Share step wording with the solver (builder-logic).
- SHELL1 not merged: UI steps blocked; logic steps still useful.
- Scope: this is a large batch; steps 8-13 are each a review cycle.

## 11. Strings (unapproved, list only)

Tabs/panes: Machine, Encoding, Tables, Equations, Output, Problems. Labels: Source, Derived, "Table is now the source", "Overwrite typed tables?", Clock edge, Rising, Falling, Reset, Synchronous, Asynchronous, Active high, Active low, Unused states, Go to reset, Don't care, Registered outputs, Mixed, Flip-flop, D, JK, T, SR, Encoding: Binary, Gray, One-hot, User, Raw, Minimized, Worked steps, Input sequence, Generate timing, Copy SystemVerilog, "Overlapping transitions", "Unspecified inputs", "Make don't care", "Stay in state", "Go to reset", "Cannot make Moore: state X has arcs with different outputs", "Options are not kept in the fsm file", "Too many variables for K-maps". All unapproved.

## 12. Decisions for Blake (recommended option first)

1. **fsm/0.2 in the suite?** (a) Yes, ask builder-model for fsm/0.2 (SR, reset object, edge, output kinds, don't-care) early, FSM2.13 follows. (b) Keep options in `fsm-options.json` only; suite tools ignore them. Recommend (a), with (b) as the interim.
2. **UI order.** (a) Logic steps 1-7 now, UI after SHELL1. (b) Wait for SHELL1 entirely. (c) Interim read-only UI. Recommend (a).
3. **JK/T/SR circuits.** Their symbols are drafts, so circuits are refused. (a) Generate D circuits only; JK/T/SR give equations and SV (SV can use `always_ff` with the next-state function, FF type is a teaching model). (b) Approve the symbols first. Recommend (a), then (b).
4. **Mixed machine save.** (a) Write as Mealy by copying state outputs onto arcs. (b) Refuse saving as fsm. Recommend (a).
5. **Overwrite rule.** Editing the diagram after typing tables: (a) confirm, then discard the typed tables. (b) Keep tables as a locked branch. Recommend (a), as the Workbench does.
6. **Equations scope.** K-maps shown up to 4 variables, text equations up to 8. (a) Accept. (b) Add Quine-McCluskey display for 5-8 (more work). Recommend (a).
7. **Minimizer don't-care policy for Mealy outputs.** Unspecified vector: (a) don't care when the user marked it, error otherwise. (b) always don't care. Recommend (a).
