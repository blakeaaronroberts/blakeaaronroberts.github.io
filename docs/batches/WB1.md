# WB1: Function analyzer gating, American spelling, state machine from a sequential circuit

Plan: `proposals/wb1-fsm-plan.md`. Steps WB1.1 to WB1.4 there.

## WB1.1 status (branch `wb1-1`, review stop)

Done: "Analyzer" spelling everywhere outside pinned copies and `third_party` (identifiers `analyzeText`, event `analyzed`);
sequential circuit gives `cannotShow` kind `sequential` (new code in `tools/shared/src/tool.js` `CANNOT_SHOW`); the Function
section hides its tabs and views and disables Build when there is no function (the stale-table bug); Analyzer page shows the
message. Tests: `tools/logic/analyze/test/sequential.test.js` (D flip-flop, SR latch stays loop, combinational unchanged, source scan).

Outside the logic card's paths, touched as the brief required: `tools/figure-editor` (function.js, menus.js, tests), `tools/schematic-editor`
(layout id `layoutanalyze`), `tools/shared` (tool.js, tools.js, svinput-panel.js, tests, README), `_quarto.yml`, workflow, README, `scripts/embeds-lib.js`.
Left alone: pinned `tools/shared/src/{sv,sim,logic/model}` (the pinned SV analysis still says "analysed" in one error message).

### Unapproved strings
- "Circuit Analyzer", "Circuit analyzer" (renamed from Analyser)
- "This circuit stores state ({element} is a {type}), so it has no truth table. The state machine view comes later." (types: "D flip-flop", "D flip-flop with set and reset", "JK flip-flop", "T flip-flop")
- Menu layout button "Analyze" (was "Analyse")

## WB1.2 status (branch `wb1-2`, 1f3dec6, review stop)

Done: pin `model-v0.20.0` (`circuitToFsm`), copy set extended; Analyzer text views for a sequential circuit (verdict, state bits,
start and reset, state table, equations with B1 steps, fsm and function downloads, Copy Markdown); SV panel accepts a sequential module;
samples D flip-flop, 1011 detector, traffic light. Tests: `tools/logic/analyze/test/machine.test.js` (hand-checked). Analyzer 43, number-systems 67,
truth-table 24, kmap 18, solver 23, shared 192, schematic-editor 456, figure-editor 84 pass; privacy scan and SRI clean; one render.
Not done (outside owned paths): `tools/shared/src/tool.js` FORMATS has no "fsm" and CANNOT_SHOW no new code, so `meta.writes` stays `["function"]`;
`formats.fsm(state)` and `app.fsm()` exist for WB2. Styles for `an-start`, `an-dc-switch` use existing `logic.css` rules only.

### Unapproved strings (WB1.2)
- "Clock {port}, {edge} edge.", "Treat unreachable codes as don't cares", "Start state", "No reset found. Start state: ", "State bits", "State table"
- "Each flip-flop's D input equals its next-state equation, so it is listed once.", "Element: {id}.", "Copy and export"
- Refusal texts and the plan's section 8 strings; sample labels "D flip-flop (circuit, a state machine)", "1011 detector (clocked circuit, Mealy)", "Traffic light (clocked circuit, Moore)"

## WB1.3 status (branch `wb1-3`, review stop)

Done: `tools/shared/src/logic/fsmdiagram.js` (layout from an `fsm/0.1` object alone, no DOM: states on a circle in breadth-first order from the start at the top, one arrow per (from, to) with a label line per transition, two-way pairs as bent arcs, self-loops outside, entry arrow, up to 16 states), `fsmview.js` (SVG text; page rendering uses `var(--fig-*)` and TeX labels typeset by the page's MathJax; file rendering is self-contained with roles resolved at download), and the "State diagram" section with "Download state diagram (SVG)" in `tools/logic/analyze/src/machineview.js`, after the state table. The diagram sits on a figure plate (`--fig-background`, `--fig-rule`), so it is the same in the site's light and dark modes. Tests: `tools/logic/analyze/test/fsmdiagram.test.js` (same input same layout and SVG; no label box overlaps another label or a state on 15 machines: both fsm fixtures, their circuits read back, rings of 1 to 16 states, dense 4, 8, 12; each transition drawn once; one start double circle and entry arrow; no colour literal in the page SVG; escaping; hand-checked detector arcs and loops, Moore node lines). Analyzer 53, shared 192, number-systems 67, truth-table 24, kmap 18, solver 23 pass; privacy scan and SRI clean; one render; screenshots of the 1011 detector at 1280 and 375 in light and dark, and the traffic light at 375 light.
Not done: the downloaded SVG draws labels as plain text in the figure font (STIX Two Text), not MathJax glyphs, because the Analyzer page loads MathJax's HTML build only (the glyph build is a second bundle); overbars show as `A'`. No style rules added (`logic.css` is outside the card; styling is inline with figure roles). Highlight for stepping (`--fig-highlight`) is not wired; no code uses it yet. Schematic and figure-editor suites not run (untouched).

### Unapproved strings (WB1.3)
- "State diagram" (heading, aria-label), "Download state diagram (SVG)", "reset" (entry arrow label)
- "Under each state: its code, then its outputs ({outputs})." and "After each slash: the outputs ({outputs})."
- "This machine has {n} states; the diagram is drawn up to 16."

## WB1.4 status (branch `wb1-4`, 637b96c, review stop)

Done: State machine tab (`tools/figure-editor/src/machine.js`, Analyzer mounted with `machineOnly`); `tool.js` FORMATS gains "fsm", CANNOT_SHOW gains "not-a-state-machine"; Analyzer `formats.write("fsm")`, `resultOf(r, {machineOnly})`, fsm change events; `logic.css` `.an-wide`; Function views read the machine's next-state and output functions read-only (an edit is put back; Build off); export menu items for the tab. Also: the "No table is shown" note no longer appears for a state machine. Tests: contract, function, tabs units; browser `wbmachine`; `svsection`, `wbtabs`, `interface` updated. Full run: only the known `fnbuild` failure.

### Unapproved strings (WB1.4)
- Tab "State machine"; "This circuit stores no state, so it is not a state machine. The Function tab shows its truth table."
- "Next-state and output functions of the state machine (read only)"
