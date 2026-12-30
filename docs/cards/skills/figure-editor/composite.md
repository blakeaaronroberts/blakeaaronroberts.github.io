---
id: skills/figure-editor/composite
kind: skill
owner: builder-editor
covers:
  - tools/figure-editor/README.md
  - tools/figure-editor/index.qmd
  - tools/figure-editor/src
  - tools/figure-editor/test
  - tools/figure-editor-beta/index.qmd
needs: [skills/checks]
verified: 229276cf
---

# Figure Editor

**What it is.** The composite of the Schematic Editor and the Timing Diagram, with a Slide frame, ZIP export, the LaTeX truth table and SystemVerilog panes. It also hosts every other tool as a tab (`modules.js`). The Workbench mounts this same code; `tools/figure-editor-beta/` is only a redirect to the Workbench, kept so old links work.

**Architecture.** `src/index.js` `mount` (shell, tabs, section stack); `slide.js`, `frame.js` the 16:9 or 4:3 frame; `zip.js`; `latex-table.js`; `function.js`, `function-cases.js` (the Function section's Cases tab), `report.js`; `modules.js` (tabs that mount a whole tool); `domains.js` (the two tab sets), `workbench.js` (their switch); `tofsm.js`, `fsmcodec.js` (circuit to FSM Editor, project ZIP); `systemverilog.js`, `sv*.js` the SystemVerilog editing marks. Plans: `PLAN-sv.md`, `PLAN-sv-yosys.md`.

`tabs.js` holds pure tab, split and toolbar-per-view state (`TOOLBAR_VIEWS`); `menus.js` the menus. Layout detail: `skills/workbench/layout`.

**Rules and gotchas.**
- Reaches other tools only through their `src/index.js` (`boundary.test.js`). It lends the Schematic Editor the slide, timing, ZIP and LaTeX parts.
- The tool id stays `figure-editor`, so saved work keeps its keys. `?open=examples/<file>` opens a Schematic Editor sample.
- `mount` returns `destroy()`, which gives back window listeners (`lifetime.js`). A browser that refuses storage still mounts (SAVES1).
- Browser scenarios are not in CI.

**Tests.** `quarto run tools/figure-editor/test/run.js`; browser: `quarto run tools/figure-editor/test/browser/check.js [scenario]`
