---
id: skills/workbench/layout
kind: skill
owner: builder-editor
covers:
  - tools/figure-editor/src/tabs.js
  - tools/schematic-editor/src/rail.js
  - tools/schematic-editor/editor.css
needs: [skills/workbench/host]
verified: 229276cf
---

# Workbench layout

**What it is.** Tabs with an optional split, a left icon rail with flyout, and layout that follows the editor's own width.

**Architecture.**
- Split (WB2.2): `tabs.js` pure state (`orientationFor`: side by side from 1024 px, stacked below, one module under 600; `clampRatio` 20 to 80; `migrateLayout`). `app.js` lays the pair in `.fe-stack` with a `.fe-divider`. Commands `split`, `closesplit`, `openbeside <key>`, `splitorient`; Ctrl+. Scenario `wbsplit`.
- Rail (WB2.3): `tools/shared/src/editor/shell/rail.js` (this folder's `rail.js` re-exports it): 44 px rail, one pane open at a time (WBFX2). From 1024 px an open pane pushes the module; below, it overlays and closes on an outside press or Escape. Ctrl+B toggles. Saved in `opt.rail`. Scenario `wbrail`.
- Width (WB2.4): `data-fit` on `.fe` (`narrow` <600, `compact` <900, `medium` <1024, else `wide`) from `fitFor`. `TOOLBAR_VIEWS` says which module shows a toolbar group. Scenario `wbcontainer`.

**Rules and gotchas.**
- The standalone Schematic Editor has the rail at every width; under 600 px the flyout starts closed over the canvas.
- Only dialogs keep viewport media queries.
- Open for Blake: `data-fit` vs a wrapper element for true container queries.

**Tests.** `quarto run tools/schematic-editor/test/run.js`; scenarios: `quarto run tools/figure-editor/test/browser/check.js [scenario]`
- WBFX1: tab bar (`.fe-tab`) is whole-pixel (14px padding, 18px icons), native font smoothing, selected = 1px ink rule, no weight swap.
