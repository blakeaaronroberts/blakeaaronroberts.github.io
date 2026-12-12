# FSM2: FSM tool, full authoring and generation (plan first)

Status: Proposed (Blake 2026-12-11, "plan first"). Plan-only batch; steps FSM2.1 to FSM2.n are written in the plan, `proposals/fsm2-plan.md`. Not dispatched; Blake: "no need to start right away".

## Decisions (Blake, 2026-12-11)
- Extend the existing `tools/fsm-editor` (EC1 core), not a rebuild.
- First-class entry points, any of which populates all others: draw diagram; transition and output tables; next-state and output equations; circuit or SystemVerilog (WB1 route).
- Sync model: one source, others follow. A typed table or equations become the source until hand-edited, as with the Workbench truth table.
- Flip-flops: D, JK, T, SR (excitation equations per type).
- Encoding: user-assigned per state, auto binary, auto one-hot, auto Gray; all offered.
- Unspecified or overlapping transitions: flag; user may mark don't-cares; minimizer uses them.
- Generated: equations (raw and minimized), circuit in the schematic editor, SystemVerilog, timing diagram from an input sequence.
- Options: reset state, sync or async reset, clock edge, unused-state handling (go-to-reset or don't care).
- Machine kinds: Moore, Mealy, mixed, registered outputs.
- Arc labels: Boolean expression plus output list, or input-vector patterns; switchable per arc, stored one way.
- Worked steps output (state table, encoding, excitation tables, K-maps, equations), pedagogical like N1 and the solver.
- Builds on `circuitToFsm` (WB1, builder-model) for the reverse path; the Feature 1 list in `docs/UPDATES_FROM_BLAKE.md` still applies (side pane, curved arcs, SVG/PNG/LaTeX, export all).

## Plan decisions (Blake, 2026-12-11; plan proposals/fsm2-plan.md on branch fsm2, 6dca8f4)
- D1 fsm/0.2 in the suite via builder-model (SR, reset object, edge, output kinds, don't-care), editor-only fsm-options.json as interim. D2 logic steps FSM2.1 to 2.7 now, UI steps (2.8 to 2.12) after SHELL1. D3 D circuits only now; JK/T/SR as equations and SystemVerilog. D4 to D7 accepted as recommended (mixed saved as Mealy; confirm-then-discard diagram edit; K-maps up to 4 vars; Mealy don't-care only when marked).

- Decision (Blake, 2026-12-11): fsm/0.2 merged in circuit-model and tagged model-v0.21.0 (not pushed). Site repin waits for FSM2.13.

## Status (builder-editor, FSM2.1 + FSM2.2, branch fsm2-1)
Logic done, no UI. 49 fsm-editor tests pass. Not repinned (D1). Skipped: label-mode conversion of `when` (field only), dont-care marks on unspecified combos stored in doc (shown in table only), UI strings.

- Decision (Blake, 2026-12-11): FSM2.1 and 2.2 merged. Unspecified combos: add a per-state don-t-care pattern list in the doc (include in the next FSM2 step).

## Status (builder-editor, FSM2.3 to 2.5 + per-state don't-cares, branch fsm2-3)
Logic done, no UI. 63 fsm-editor tests pass. Not repinned (D1). Skipped: registered outputs in SV (FSM2.13), SV for Mealy with zero inputs (reads back as Moore), SV importer reads only text `toSv` wrote, timing/steps (FSM2.6). New strings: none on screen; error sentences in sv.js, fromeq.js unapproved.

- Decision (Blake, 2026-12-11): FSM2.3 to 2.5 merged (excitation, equations, fromeq, sv; per-state dontCares). Unused codes under go-to-reset: next state to reset, outputs stay don-t-care. Next logic: FSM2.6 (timing, steps), FSM2.7 (circuit).

## Status (builder-editor, FSM2.6 + FSM2.7, branch fsm2-6)
Logic done, no UI. New: `src/timing.js` (parseSequence, runSequence, timingData), `src/steps.js` (stepsOf blocks, stepsMarkdown), `src/circuit.js` (circuitOf), tests in `test/fsm2b.test.js`. 73 fsm-editor, 340 shared, 543 schematic-editor tests pass; spelling clean. Not repinned.
- Sequence: one 0/1 per input then reset input; run equals the suite's `simulateSteps` on detector_1011 and traffic_light. Circuit simulated equals `simulateSteps` states.
- K-maps up to 4 variables; more become a `note` block with the reason (not a throw).
- Circuit: D only; JK/T/SR, falling edge, async reset, active-low reset, registered outputs and incomplete machines are refused with a sentence. Per-state don't-cares do not reach the circuit (suite's toCircuit takes a complete machine).
- Skipped: timing diagram drawing (data only), UI 2.8 to 2.12.
- New strings unapproved: all error sentences in timing.js, circuit.js; step titles and K-map note in steps.js.

- Decision (Blake, 2026-12-11): FSM2.6-2.7 strings approved (error sentences, step titles, K-map note).

## FSM2.8 and FSM2.9 status (builder-editor, branch fsm2-8, 670fb40, in review, not merged)
- Done: Machine and Encoding panes (each edit one Undo); flags on the live drawing only (not in exports); label mode (expression or input patterns, same table); arc curve handle (one Undo per drag, curve saved); Tables and Equations panes as entry points (Source or Derived line); a diagram edit after a typed source asks first (core `guard` hook and `confirm` option, additive); moves never ask.
- Tests: fsm-editor 91, shared 363, schematic-editor 557, block-diagram 58, all pass.
- Skipped: click a flag sentence to select; bit-name editing; Output pane (2.10); circuit and SV entry (2.12).
- New strings unapproved: Machine, Encoding, Equations, Source, Derived, Table is now the source., Equations are now the source., Overwrite typed tables?, Overwrite typed equations?, Label, Curve, Expression, Input patterns, Flip-flop, Clock edge, Rising, Falling, Reset, Synchronous, Asynchronous, Active high, Active low, Unused states, Go to reset, Don't care, Raw, State table, Transition table, Flag, Stay in state, Unspecified inputs.

## FSM2.10 and FSM2.11 status (builder-editor, branch fsm2-10, in review, not merged)
- Done: Output pane (each output with Copy and Download; circuit to the schematic page through the hand-off store; timing source from an input sequence to the Timing Diagram; Export all). Exports: SVG/PNG of tables and equations, LaTeX of tables and equations, SV, Markdown steps, CSV (state, transition), circuit JSON. Project ZIP adds `fsm-options.json` and every output a complete machine can give. Downloads and Export all refuse while a label is untypeset.
- Core change (additive): rail pane `onAction` gets `{ say, download, settled, exportAll, name }`; `createExports` returns `settled`.
- Tests: fsm-editor 100, shared 363, schematic-editor 561, block-diagram 58, all pass. Workbench host untouched.
- Skipped: PNG raster not tested (browser only); timing hand-off replaces the Timing Diagram's stored source without asking; circuit hand-off goes to the schematic page, not the Workbench; Copy is not gated by the typeset rule; no embed handling for the hand-off buttons.
- New strings unapproved: Output, Copy, Download, PNG, Open in schematic, Open in Timing Diagram, Export all (ZIP), Input sequence, One 0 or 1 per input in each cycle, for example 1011., Timing, Copied., Downloaded <file>., This browser would not copy., Type an input sequence first, for example 1011., This browser would not keep the hand-off., The Timing Diagram now shows this run., Circuit, SystemVerilog, Worked steps, Equations, LaTeX, Tables, LaTeX, State table, CSV, Transition table, CSV, Equations, image, Tables, image.

## FSM2.11b and FSM2.12 status (builder-editor, branch fsm2-12, in review, not merged)
- Done 11b: "Open in Timing Diagram" asks before replacing a non-empty stored `timing-diagram/source` that differs; no ask when empty, blank or identical; declined changes nothing.
- Done 12: `src/reverse.js` (docOfCircuit via the pinned `readMachine`/`circuitToFsm`, docOfSv, docOfText, docOfHandoff, openHandoff); FSM page loads a waiting circuit on `?handoff`; Output pane "Open in Workbench" (circuit through the hand-off store). Round trip circuit -> fsm -> circuit equal on detector_1011 and traffic_light (kind, ports, next-state codes, outputs).
- Tests: fsm-editor 103, shared 363, schematic-editor 561, all pass.
- Blocker (not built): the Workbench has no "Open in FSM Editor" button, so the full Workbench -> FSM leg needs a host change (outside my paths). Machines the circuit reader refuses (latches, mixed clocks) say why. Non-D flip-flops, falling edge, async reset are not in the circuit, so they do not return.
- New strings unapproved: Open in Workbench, Replace the Timing Diagram's current diagram with this run?, reverse.js error sentences (This is not a circuit file.).

## WB3d status (builder-editor, branch wb3d, in review, not merged)
- WB3d | Review, branch wb3d: Workbench "Open in FSM Editor" button (tofsm.js; FSM tab in place, else FSM page ?handoff); refusal sentence, no store write before read. figure-editor 150, shared 363, schematic 564, fsm 103 pass. Unapproved strings: Open in FSM Editor, There is no circuit to hand over., This browser would not keep the hand-off. Skipped: selected-SV hand-off (needs FSM index.js export); scenario wbopenfsm written, unrun. Touched app.js (loadFsm, additive).

## FSM2.14 status (builder-editor, branch fsm2-14, in review, not merged)
- Done: fsm-editor index.js exports docOfSv, docOfCircuit (also circuitOf, toFsmText). Workbench "Open in FSM Editor" hands over the SV source when the SV tab is on screen (its editable textarea), else the circuit; in place via loadFsm, else through the hand-off store as a circuit (store has no sv format, shared/handoff.js is outside my paths). Non-machine or empty SV: worded refusal, nothing stored. FSM empty state via config.shell.empty.
- Tests: fsm-editor 104, figure-editor 153, shared 369 pass.
- Skipped: browser scenario unrun; SV page route refuses machines circuitOf refuses (non-D, falling edge, async reset); touched figure-editor/src/index.js (button reads the SV textarea), beyond tofsm.js.
- New strings unapproved: Empty state machine, Add a state with the State tool, then click the canvas., There is no SystemVerilog to hand over., "This is not SystemVerilog this tool wrote (...)" as the refusal.
