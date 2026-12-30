---
id: skills/logic/library
kind: skill
owner: builder-logic
covers:
  - tools/shared/src/logic/forms.js
  - tools/shared/src/logic/table.js
  - tools/shared/src/logic/termforms.js
  - tools/shared/src/logic/steps.js
  - tools/shared/src/logic/functions.js
  - tools/shared/src/logic/export.js
  - tools/shared/src/logic/handoff.js
  - tools/shared/src/logic/ui.js
  - tools/shared/src/logic/machine.js
  - tools/shared/src/logic/build.js
  - tools/shared/src/logic/figures.js
  - tools/shared/src/logic/positional.js
  - tools/shared/src/logic/fixedpoint.js
  - tools/shared/src/logic/ieee754.js
  - tools/shared/src/logic/output.js
  - tools/shared/src/logic/blocks.js
  - tools/shared/src/logic/kmapmap.js
  - tools/shared/src/logic/kmaplatex.js
  - tools/shared/logic.css
needs: [skills/shared/tool-interface, skills/checks]
verified: 229276cf
---

# Logic library

**What it is.** What more than one logic module uses, so that no module imports another's files: forms (minterms, maxterms, canonical and minimal SOP and POS), the truth-table model, function-file and LaTeX export, state machines, number arithmetic. DOM only in `ui.js`, `output.js`, `chrome.js` (the form shell of a logic tool) and `stepsview.js`.

**Architecture.** `src/logic/model/` is the pinned copy of circuit-model's logic library (written by `copy-model.js`, tag in its `MANIFEST.json`). `forms.js`, `termforms.js`, `steps.js` (names the library's own steps for a student), `table.js`, `functions.js` (the `function` format as text), `export.js`, `handoff.js`, `machine.js`, `build.js` (function to circuit), `figures.js` (table and K-map as SVG), `positional.js` (exact ratios in BigInt), `fixedpoint.js`, `ieee754.js`, `rounding.js`; `output.js` (copy and export actions, EX1B) with `blocks.js` (drawn output to LaTeX, Markdown, SVG); `kmapmap.js`, `kmaplatex.js` (K-map core and LaTeX); `export.js` and `termforms.js` also write Markdown and TeX. `logic.css` is the shared `an-*` layout, roles only.

**Rules and gotchas.**
- No new minimiser: Quine-McCluskey and Petrick are the library's; the site reshapes and checks.
- Every shown step is checked against the truth table before it is returned.
- Numbers are exact: BigInt, never floating point.
- Never edit `model/` by hand (`skills/simulator/engine-pin`).
- Hand-check test values against the standard definition.

**Tests.** `quarto run tools/shared/test/run.js` (`test/logic/`)
- E2.4: `logic.css` and the tool pages moved onto the shared components and tokens. Open for Blake: card and solver labels in micro caps mono.
