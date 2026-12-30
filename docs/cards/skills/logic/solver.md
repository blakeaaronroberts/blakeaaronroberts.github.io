---
id: skills/logic/solver
kind: skill
owner: builder-logic
covers:
  - tools/logic/solver/index.qmd
  - tools/logic/solver/src/index.js
  - tools/logic/solver/src/solver.js
  - tools/logic/solver/src/app.js
  - tools/logic/solver/src/solver.css
  - tools/logic/solver/test/run.js
needs: [skills/logic/library, skills/shared/tool-interface, skills/checks]
verified: 229276cf
---

# Boolean solver

**What it is.** A step-by-step Boolean solver: one named law per line, toward a minimal SOP, a POS, NAND-only, NOR-only, or a proof that two expressions are equal. Reads `function`, saves nothing.

**Architecture.** `src/solver.js` core, no DOM: the library's `simplify()` gives the lines; the file adds the other goals, finds the part each line changed, and checks every line against the original's truth table. `app.js` the page; `index.js` `meta`, `mount`, `formats`.

**Rules and gotchas.**
- A line whose table differs is never returned; `solve()` returns an error instead.
- Input count is capped (`CAP`); more says `too-many-inputs`.
- With the feature `solver.input`, typing expressions (one per line or `;`-separated) is a `function` change; invalid text changes nothing.
- Own worked examples only; never copy a textbook's.

**Tests.** `quarto run tools/logic/solver/test/run.js`
