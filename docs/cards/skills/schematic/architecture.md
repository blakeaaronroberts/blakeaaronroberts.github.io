---
id: skills/schematic/architecture
kind: skill
owner: builder-editor
covers:
  - tools/schematic-editor/src/doc.js
  - tools/schematic-editor/src/export.js
  - tools/schematic-editor/src/app.js
  - tools/schematic-editor/src/simlevels.js
  - tools/schematic-editor/src/index.js
  - docs/ARCHITECTURE.md
needs: [skills/checks]
verified: fa696c6
---

# Schematic Editor architecture

**What it is.** The drawing pane. It edits a `circuit` document (reads `circuit/0.2` to `0.4`, writes `0.3` or `0.4` with
`modules`); its own data sits in `annotations["schematic-editor"]`.

**Architecture.** All in `tools/schematic-editor/src/`; only `app.js`, `view.js`, `mathjax.js` and `*ui.js` touch the DOM.
- `doc.js` document and every edit (pure); `history.js` snapshot undo; `annotations.js` editor data.
- `pack.js` symbol pack; `block.js`, `presets.js` built-in block; `categories.js` Elements pane.
- `router.js`, `connect.js`, `junctions.js`, `hit.js`, `geometry.js`, `marks.js` wires and geometry.
- `export.js` `drawing()` and SVG export; `view.js` canvas from the same scene.
- `levelframes.js`, `scenario.js`, `simlevels.js` (adapter to the pinned simulator), `sweep.js`.
- `svpanel.js`, `svexport.js`, `svgimport.js` SystemVerilog and SVG in and out; `labels.js` TeX labels.
- `rail.js` icon rail, flyout and `fitFor` (pure; WB2.3, WB2.4); `filenames.js` `exportName` (`<id>_<kind>[_<part>].<ext>`, NB1); `edit.js` pop-up editing of ports, tags and block labels.
- `index.js` tool interface 1 (`mount`, `load`, `save`); `app.js` the page.
- Export path: see `skills/workbench/export-window`.

**Rules and gotchas.**
- Layout keys on `data-fit` from the editor's own width, not window media queries (see `skills/workbench/layout`).
- Edits are pure functions returning a new document; derived data (corners, junctions, nets) is never stored.
- Other tools import the editor only through `src/index.js`.
- The simulator copy (`tools/shared/src/sim/`) and `symbol-pack/` are pinned: never edit by hand.
- A label supersedes the node name in anything generated (`names.js`).

**Tests.** `quarto run tools/schematic-editor/test/run.js`.
