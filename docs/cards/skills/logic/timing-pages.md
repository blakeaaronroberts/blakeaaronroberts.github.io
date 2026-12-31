---
id: skills/logic/timing-pages
kind: skill
owner: builder-logic
status: draft
covers:
  - tools/logic/adder-delay/src/calc.js
  - tools/logic/adder-delay/src/app.js
  - tools/logic/setup-hold/src/calc.js
  - tools/logic/setup-hold/src/app.js
  - tools/logic/adder-flagship/README.md
needs: [skills/logic/library, skills/checks]
verified: 229276cf
---

# Adder delay, setup and hold, adder example

**What it is.** Two calculator pages and one worked example. `adder-delay` compares adder structures by gate delay. `setup-hold` checks one register-to-register path. `adder-flagship` is a page with ready circuits, not a module.

**Architecture.** Each calculator has `src/calc.js` (no DOM: numbers in, results out), `src/app.js` the page, `src/strings.js`, `src/index.js` (`meta`, `mount`).

**Rules and gotchas.**
- Formulas are in the READMEs; change both together. Hand-check every test value.
- Open question: `setup-hold` adds clock skew to the setup time needed. See its README before editing.
- New strings need no approval: put them in the module's strings.md, which Blake edits (STR1).

**Tests.** `quarto run tools/logic/adder-delay/test/run.js`, `quarto run tools/logic/setup-hold/test/run.js`, `quarto run tools/logic/adder-flagship/test/run.js`.
