# SCH2

Status: dispatched 2026-12-10 (builder-editor, sonnet, low), worktree `../blakeaaronroberts.github.io-sch2`, branch `sch2`.

Intent: move the schematic editor's pointer handling, export and status line onto the shared editor core (`tools/shared/src/editor/`), as Block Diagram, FSM and Interface already are.

Blake's decisions (2026-12-10): all three in one batch; pure refactor (no visible change; delete duplicated code from the schematic `app.js` once the core covers it); unit suites plus browser scenarios.
