# WB2: Workbench layout (plan baseline)

Plan: `proposals/wb2-workbench-layout-plan.md` on `wb2-plan` (not merged). This file records the test baseline WB2.1 starts from.

## FX4 (2026-12-03): clean browser-run baseline, branch `fx4`

- Before: three full browser runs gave 6, 4 and 6 failing checks (scenarios and causes in `docs/skills/checks.md`, "Browser run"); a fourth clean baseline run gave 5.
- Fixed at the root: `register_file` crash (editor, `simlevels.js` and `scenario.js`; pack and pinned model untouched), two stale expectations (`interface`, `svsection`), and three timer waits turned into state waits (`sequentialTiming`, `logicSync`, `blocks`).
- No feature changed.
