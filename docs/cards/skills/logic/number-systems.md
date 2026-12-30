---
id: skills/logic/number-systems
kind: skill
owner: builder-logic
covers:
  - tools/logic/number-systems/index.qmd
  - tools/logic/number-systems/src/index.js
  - tools/logic/number-systems/src/numbers.js
  - tools/logic/number-systems/src/real.js
  - tools/logic/number-systems/src/params.js
  - tools/logic/number-systems/src/app.js
  - tools/logic/number-systems/src/numbers.css
  - tools/logic/number-systems/test/run.js
needs: [skills/logic/library, skills/shared/tool-interface, skills/checks]
verified: 229276cf
---

# Number systems converter

**What it is.** Conversion between bases 2, 10 and 16 and among unsigned, sign-magnitude, ones' and two's complement, plus addition, BCD, fixed point and IEEE 754, each with worked steps. It reads and writes no format.

**Architecture.** `src/numbers.js` pure functions, BigInt, widths to `MAX_WIDTH` (32). `real.js` fractions and floating point on `shared/src/logic/positional.js`, `fixedpoint.js`, `ieee754.js`. `src/worked/` the step data, `src/view/` the step renderers, `params.js` the address-bar parameters, `app.js` the page.

**Rules and gotchas.**
- Exact arithmetic: BigInt and ratios, never floating point. A fraction stops when it ends or repeats, else after `maxFrac` digits (Blake, 2026-12-03).
- Hand-check every test value; write our own worked examples.
- Plain, kind wording.

**Tests.** `quarto run tools/logic/number-systems/test/run.js`
