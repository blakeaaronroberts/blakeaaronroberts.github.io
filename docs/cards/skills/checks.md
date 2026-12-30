---
id: skills/checks
kind: skill
owner: steward
stale-after: 2027-01-31
covers:
  - scripts/privacy-scan.js
  - scripts/sri.js
  - tools/figure-editor/test/browser/check.js
needs: []
verified: 229276cf
---

# Checks

**What it is.** What every batch ends with. Cadence is in `CLAUDE.md`: edit first, render once, screenshot only changed pages.

**Architecture.** Each tool's tests are one Deno script: `quarto run <dir>/test/run.js`, for `tools/schematic-editor`,
`timing`, `block-diagram`, `fsm-editor`, `interface-definition`, `requirements`, `doc-generator`, `figure-editor`, `shared`, `simulator`, `slides` and each `logic/*` folder. CI runs these.
Not in CI, run by hand: `tools/md-to-latex`, `tools/workbench`, `toys`, the browser checks.

**Rules and gotchas.**
- Before every push to `main`: `quarto run scripts/privacy-scan.js` must be clean. Integrity hashes: `quarto run scripts/sri.js --check`.
- Never publish `*_CV_*.pdf`, phone numbers, references' contacts, GPAs or others' emails.
- `quarto render` stops a running preview. Stop the preview first.
- Screenshots: only with Blake's approval (CLAUDE.md); then headless Chrome, light and dark, 1280 px, plus 375 px for anything with controls.
- Browser scenarios: render the whole site (a single-page render fails), then
  `quarto run tools/figure-editor/test/browser/check.js [scenario ...] [--out <dir>] [--port <n>]`. About 10 minutes for
  all (as of 2026-12-10); do not render while it runs. Flaky waits fixed in FX4
  (`logicSync`, `sequentialTiming`, `blocks`): watch them.

**Tests.** The commands above.

