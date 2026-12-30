---
id: skills/toys/test
kind: skill
owner: builder-toys
covers:
  - toys/test/run.js
  - toys/test/conway-browser.js
  - toys/test/life-rules.test.js
  - toys/test/life-patterns.test.js
  - toys/test/life-observer.test.js
  - toys/test/harmonic-engine.test.js
  - toys/test/still-point.test.js
  - toys/test/toy-protocol.test.js
needs: [skills/checks]
verified: 229276cf
---

# Toys tests

**What it is.** The Deno tests for the toys' pure code in `assets/js/`, and one headless-browser check of Conway.

**Architecture.** `run.js` runs `deno test` over `toys/test/` with read access to the repository only. Unit tests import `life-rules.js`, `life-patterns.js`, `life-observer.js`, `harmonic-engine.js`, `harmonic-surface.js`, `still-point-field.js`, `toy-protocol.js`. `conway-browser.js` drives Chrome through `tools/figure-editor/test/browser/cdp.js`.

**Rules and gotchas.**
- Page scripts inline in a `.qmd` (Conway, Orbit Loom, History) have no unit tests; keep logic in `assets/js/` modules so it can be tested.
- Test values are hand-checked, not copied from output.
- `conway-browser.js` is run by hand after a render; it is not in `run.js`.

**Tests.** `quarto run toys/test/run.js`
