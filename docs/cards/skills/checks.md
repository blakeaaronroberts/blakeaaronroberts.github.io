---
id: skills/checks
kind: skill
owner: steward
covers:
  - scripts/privacy-scan.js
  - scripts/sri.js
  - tools/figure-editor/test/browser/check.js
needs: []
verified: e1e18b5
---

# Checks

**What it is.** What every batch ends with. Cadence is in `CLAUDE.md`: edit first, render once, screenshot only changed pages.

**Architecture.** Each tool's tests are one Deno script: `quarto run <dir>/test/run.js`, for `tools/schematic-editor`,
`timing`, `figure-editor`, `shared`, `simulator`, `slides`, `logic/{number-systems,truth-table,analyze,kmap,solver}`, and
`toys`. CI runs them all.

**Rules and gotchas.**
- The privacy scan is run by the security reviewer (`privacy-scan` skill), not per batch. Integrity hashes: `quarto run scripts/sri.js --check`.
- Never publish `*_CV_*.pdf`, phone numbers, references' contacts, GPAs or others' emails.
- `quarto render` stops a running preview. Stop the preview first.
- Screenshots: only with Blake's approval (CLAUDE.md); then headless Chrome, light and dark, 1280 px, plus 375 px for anything with controls.
- Browser scenarios: render the whole site (a single-page render fails), then
  `quarto run tools/figure-editor/test/browser/check.js [scenario ...] [--out <dir>] [--port <n>]`. About 10 minutes for
  all; do not render while it runs. Known baseline failure: `fnbuild` (light 1280, undo count). Flaky waits fixed in FX4
  (`logicSync`, `sequentialTiming`, `blocks`): watch them.

**Tests.** The commands above.

**Report.** Eight lines at most in Messages: result, branch or commit, tests, one decision for Blake.
