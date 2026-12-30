---
id: skills/logic/analyze
kind: skill
owner: builder-logic
covers:
  - tools/logic/analyze/index.qmd
  - tools/logic/analyze/PLAN.md
  - tools/logic/analyze/src/index.js
  - tools/logic/analyze/src/analyze.js
  - tools/logic/analyze/src/check.js
  - tools/logic/analyze/src/machineview.js
  - tools/logic/analyze/src/app.js
  - tools/logic/analyze/test/run.js
needs: [skills/logic/library, skills/shared/sv-input, skills/shared/tool-interface, skills/checks]
verified: 229276cf
---

# Circuit analyzer

**What it is.** Reads a `circuit` (pasted, uploaded, sampled, or from SystemVerilog) and says whether it is combinational; then truth tables, minterms, maxterms, canonical and minimal forms per output bit. A clocked circuit is read as a state machine. Spelling: "analyzer".

**Architecture.** `src/analyze.js` core, no DOM: reshapes the pinned library's `analyze/` and `logic/` output only. `machineview.js` the state table and diagram; `check.js`; `app.js`; `index.js` (reads `circuit`, writes `function` and `fsm`; refusals: `sequential`, `not-combinational`, `not-a-state-machine`, `too-many-inputs`). SystemVerilog comes through `mountSvInput`.

**Rules and gotchas.**
- It computes no logic of its own. An undecided case (`not_simulated`, a `block`) says so rather than guessing.
- X and Z outputs show as `-` with a flag and a count.
- `PLAN.md` is the old L5.1 plan; the code does more. Read the README.

**Tests.** `quarto run tools/logic/analyze/test/run.js`
