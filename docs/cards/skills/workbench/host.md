---
id: skills/workbench/host
kind: skill
owner: builder-editor
covers:
  - tools/workbench/index.qmd
  - tools/figure-editor/src/index.js
  - tools/figure-editor/src/workbench.js
  - tools/figure-editor/src/domains.js
  - tools/shared/src/handoff.js
  - tools/shared/src/openurl.js
  - tools/figure-editor/src/tofsm.js
needs: [skills/editor-core, skills/checks]
verified: 229276cf
---

# Workbench host

**What it is.** The page that mounts the Figure Editor's code as one Workbench: one tab bar, one set of saved work. A Circuits/Systems switch shows one tab set and hides the other. Each tab is a module instance; the host never copies logic.

**Architecture.** `tools/workbench/index.qmd` calls `mount` from `tools/figure-editor/src/index.js`. `domains.js`: `WORKBENCHES` (the two tab lists), `PLACEHOLDERS` (SPICE, Waveforms: not in the tab bar), storage prefixes, one-time moves of old work. `workbench.js`: the switch. `tofsm.js`: Open in FSM Editor. `handoff.js`: a standalone tool's state, read once. Details: `tools/figure-editor/src/README.md`.

**Rules and gotchas.**
- The switch follows the tab in view (`?view=`, saved layout, opened project: `workbenchForProject`).
- Storage: pages `figure-editor/`, embeds `embed/figure-editor/`; module keys under that prefix (`MODULE_STORAGE`). An embed gets no moves and no hand-off.
- `?domain=` is read only for old embed links.
- `?open=` takes a file of this site only (`openurl.js`).
- Simulator to Timing: `options.sendToTiming` and `schematic-editor/src/sendtiming.js`.
- `shell()` must give `data-slot="right"` for the Selection pane (SHELL5).
- Look (Blake, 2026-12-02): understated, academic; roles only.
- New strings need no approval: put them in the module's strings.md, which Blake edits (STR1).

**Tests.** `quarto run tools/figure-editor/test/run.js`; `quarto run tools/workbench/test/run.js`; `quarto run tools/shared/test/run.js`. Layout: `skills/workbench/layout`.
