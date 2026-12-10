# SCH2

Status: dispatched 2026-12-10 (builder-editor, sonnet, low), worktree `../blakeaaronroberts.github.io-sch2`, branch `sch2`.

Intent: move the schematic editor's pointer handling, export and status line onto the shared editor core (`tools/shared/src/editor/`), as Block Diagram, FSM and Interface already are.

Blake's decisions (2026-12-10): all three in one batch; pure refactor (no visible change; delete duplicated code from the schematic `app.js` once the core covers it); unit suites plus browser scenarios.

## Result (builder-editor, 2026-12-10)
Status: at review stop. Branch `sch2` (3 commits after base). No new UI strings.
- Core additions: `drags.js` (createDrags, panDrag, boxDrag), `status.js` (createStatus); tests `shared/test/drags.test.js`.
- Schematic: pointermove/up routed by createDrags (pan, box from core; wire-end, segment, resize, move registered); figure and slide export via createExports; status via createStatus. app.js -~50 lines net.
- Not moved: pointerdown dispatch (tool modes, hit ranking) stays in app.js; it is schematic-specific. Block/FSM/Interface editors keep their own status code (their `data-error` is a string dataset, so adopting createStatus would change their DOM).
- Tests: schematic 542, shared 311, block-diagram 36, fsm 37, interface 19, all pass.
- Browser (rendered whole site): start..colours, wires, exports, exportwin, exportslides, solderdots, netnames, marks, wire1, labels, menus pass (177 checks). `saves` FAILS (scenario D, storage blocked: figureEditor never appears); same failure with the pre-SCH2 app.js, so not caused by this batch. Full run stalled in `blocks` (stopped); remaining scenarios not run.
- Browser rerun 2026-12-10 (local-runner, main 84b3900 render): 48 more scenarios all pass incl. blocks; only `saves` fails (known, storage-blocked, pre-existing).
