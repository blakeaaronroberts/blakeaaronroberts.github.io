---
id: skills/workbench/layout
kind: skill
owner: builder-editor
covers:
  - tools/figure-editor/src/tabs.js
  - tools/schematic-editor/src/rail.js
  - tools/schematic-editor/editor.css
needs: [skills/workbench/host]
verified: 2420a0e
---

# Workbench layout

**What it is.** Tabs with an optional split, a left icon rail with flyout, and layout that follows the editor's own width.

**Architecture.**
- Split (WB2.2): `tabs.js` pure state (`orientationFor`: side by side from 1024 px, stacked below, one module under 600; `clampRatio` 20 to 80; `migrateLayout`). `app.js` lays the pair in `.fe-stack` with a `.fe-divider` (separator role; drag, arrows, Home, End, double click = 50). Commands `split`, `closesplit`, `openbeside <key>`, `splitorient`; Ctrl+. Scenario `wbsplit`.
- Rail (WB2.3): `rail.js` (`normalizeRail`, `togglePane`, `flyoutLayout`, `resizeKey`; 44 px rail, flyout 160 to 480 px). One item at a time (WBFX2): `togglePane`, `openFor`, `normalizeRail` and Ctrl+B restore hold at most one key; any pane that opens (rail, Selection, code) closes the other in `panes.js`, so the old icon unhighlights and its pane closes. Every tool on the shared shell inherits it. Keep open is default from 1024 px and pushes the module; otherwise the flyout overlays and closes on outside press or Escape. Ctrl+B toggles; Dock right mirrors. Saved in `opt.rail`. Scenario `wbrail`.
- Width (WB2.4): `data-fit` on `.fe` (`narrow` <600, `compact` <900, `medium` <1024, else `wide`) from `fitFor`; not `@container` (needs a wrapper). Toolbar groups carry `data-tb`; `TOOLBAR_VIEWS` says which module shows them. A camera at its fit is refitted once when the flyout changes. Scenario `wbcontainer`.

**Rules and gotchas.**
- The standalone Schematic Editor has the rail at every width; under 600 px the flyout starts closed over the canvas.
- Only dialogs keep viewport media queries.
- Open for Blake: `data-fit` vs a wrapper element for true container queries.

**Tests.** `quarto run tools/schematic-editor/test/run.js`; scenarios: `quarto run tools/figure-editor/test/browser/check.js [scenario]`
- WBFX1: tab bar (`.fe-tab`) is whole-pixel (14px padding, 18px icons), native font smoothing, selected = 1px ink rule, no weight swap.
