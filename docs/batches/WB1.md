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
