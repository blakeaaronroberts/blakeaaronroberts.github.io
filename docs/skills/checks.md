# Card: checks

Every batch ends with these. Cadence is in `CLAUDE.md` ("Render and validation
cadence"): edit first, render once, screenshot only changed pages.

**Tests** (each is a `quarto run` of a Deno script; CI runs them all):
`tools/schematic-editor`, `tools/timing`, `tools/figure-editor`,
`tools/shared`, `tools/simulator`, `tools/logic/{number-systems,truth-table,analyze,kmap,solver}`,
each as `quarto run <dir>/test/run.js`. Toys: `quarto run toys/test/run.js`.

**Privacy scan** before any push: `quarto run scripts/privacy-scan.js`
(tracked files, and `_site` if it exists). Integrity hashes:
`quarto run scripts/sri.js --check`. Never publish `*_CV_*.pdf`, phone numbers,
references' contacts, GPAs or others' emails.

**Render:** `quarto render`. It stops a running preview; stop the preview first.
**Screenshots:** headless Chrome of the preview, light and dark, 1280 px, plus
375 px for anything with controls. Browser scenarios for the editor:
`tools/figure-editor/test/browser/check.js`.

**Report:** at most eight lines in Messages: result, branch or commit, tests,
one decision for Blake. Detail goes in the batch's Status cell.

## Browser run

How: `quarto render` (whole site; a single-page render fails because `build-embeds.js` reads the kmap page), then
`quarto run tools/figure-editor/test/browser/check.js [scenario ...] [--out <dir>] [--port <n>]`. About 10 minutes for all
scenarios; output appears only when it ends. Do not render while it runs (it serves `_site`). Scenario names are the keys and
`scenarios.<name>` assignments in `test/browser/scenarios.js`.

Baseline of 2026-12-03 (FX4), main at `c5cbfa3`, three runs on a fresh render, per-scenario failures:

| Scenario | Before FX4 (runs 1 / 2 / 3) | Cause and fix |
|---|---|---|
| `dark`, `toggle` | fail / fail / fail | Real fault. Placing the pack's `register_file` (no `addr_bits` until set) made the pinned model throw inside the editor's `outputPins` calls (`scenario.js`, `simlevels.js`). Now an unconfigured element is drawn but not simulated (`pinsOf`, `configured` in `simlevels.js`). |
| `interface` | fail / fail / fail | Stale test: the Workbench has six section bars since SIM1 (expected five). Test updated. Not intermittent. |
| `svsection` (2 checks) | fail / fail / fail | Stale test: WB1.1 reworded the sequential message ("This circuit stores state ..."). Test updated. |
| `sequentialTiming` | fail / pass / pass | Flaky: clicked the wire before the layout settled. Now waits for the Calculate result and a still wire box, then for the stored cell. |
| `logicSync` | pass / pass / fail | Flaky: fixed 500 ms sleep before the slide view drew. Now waits for the two groups and the timing shapes. |
| `blocks` | pass / pass / pass | Not reproduced. The 3.5 s MathJax sleep is now a wait for a stable label count above 40. |
| all others | pass | |

Post-fix run (same render, one full run): all 52 scenarios pass, no known exceptions. Flaky ones were fixed by waiting on state, but only one post-fix run was made, so watch `logicSync`, `sequentialTiming` and `blocks` in the next batches.

Baseline of 2026-12-04 (WB2.1), main at `206808f`, fresh render: `fnbuild` fails "light 1280 empty: six undos ... bring back the circuit before (0 parts, was 3)". It fails the same way on main, so it is not caused by the tab bar. Cause not yet investigated (the undo stack probably also holds the typed-expression step). Everything else passes on `wb21`.
