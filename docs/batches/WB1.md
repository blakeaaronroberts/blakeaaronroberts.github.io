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
