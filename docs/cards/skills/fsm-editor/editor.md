---
id: skills/fsm-editor/editor
kind: skill
owner: builder-editor
covers:
  - tools/fsm-editor
needs: [skills/checks]
verified: 229276cf
---

# FSM Editor

**What it is.** Draws a finite-state machine: states as circles, arcs as transitions. A configuration of the shared editor core (`tools/shared/src/editor/`), as the Block Diagram is.

**Architecture.** `src/config.js` the config handed to `createEditor`; `doc.js` document and every edit; `arcs.js` arc geometry (rims, bends, loops); `draw.js` SVG; `tables.js`, `tabled.js` tables; `analysis.js`, `equations.js`, `excitation.js`, `circuit.js`, `sv.js`, `timing.js`, `steps.js` what is derived from the machine; `reverse.js`, `fromeq.js` a circuit or equations back to a machine; `index.js` tool interface 1 (`meta.id` `fsm-editor`, reads and writes `fsm`, `cannotShow: not-a-state-machine`). Page: `index.qmd`; autosave prefix `fsm-editor/`, `embed/fsm-editor/` in an embed.

**Rules and gotchas.**
- `fsm/0.1` has no positions. They live in `fsm-layout.json` (`fsm-layout/0.2`, keyed by state id; 0.1 still opens) in the project ZIP; a machine without them is laid out by the suite's diagram layout.
- Moore outputs sit on states, Mealy outputs on arcs (the machine's `kind`).
- Arcs store no ports; rims, bends and loops are worked out when drawn.
- Exports: SVG, PNG, LaTeX (figure plus state-encoding and transition tables), project ZIP (`fsm.json`, `fsm-layout.json`, `<name>_fsm.svg`, `<name>_fsm.tex` when complete).
- Core behaviour (history, gestures, store, keys) belongs to `tools/shared/src/editor/`; change it there, not here.
- New on-screen strings need no approval: put them in the module's strings.md, which Blake edits (STR1).

**Tests.** `quarto run tools/fsm-editor/test/run.js`
