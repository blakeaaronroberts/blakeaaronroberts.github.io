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
needs: [skills/editor-core, skills/checks]
verified: 229276cf
---

# Schematic Editor architecture

**What it is.** The drawing pane. It edits a `circuit` document (reads and writes `circuit/0.2` to `0.4`; `serialize` picks the lowest version that holds the figure); its own data sits in `annotations["schematic-editor"]`.

**Architecture.** All in `tools/schematic-editor/src/`; only `app.js` and `*ui.js` touch the DOM. Undo, gestures, selection, camera, pane, store, keys, typeset and router are the shared core (`skills/editor-core`).
- `doc.js` document and every edit (pure); `annotations.js` editor data.
- `pack.js` symbol pack; `block.js`, `presets.js` built-in block; `categories.js` Elements pane.
- `connect.js`, `junctions.js`, `geometry.js`, `marks.js` wires and geometry; `hit.js` four providers over the shared `hit.js`; `router.js`, `xml.js`, `mathjax.js` re-export the shared modules.
- `export.js` `drawing()` and SVG export; `view.js` canvas from the same scene.
- `levelframes.js`, `scenario.js`, `simlevels.js` (adapter to the pinned simulator), `sweep.js`.
- `svpanel.js`, `svexport.js`, `svgimport.js` SystemVerilog and SVG in and out; `labels.js` TeX labels.
- `rail.js` icon rail, flyout and `fitFor` (pure; WB2.3, WB2.4); `filenames.js` `exportName` (`<id>_<kind>[_<part>].<ext>`, NB1); `edit.js` pop-up editing of ports, tags and block labels.
- `index.js` tool interface 1 (`mount`, `load`, `save`); `app.js` the page.
- Export: `skills/workbench/export-window`.

**Rules and gotchas.**
- Layout keys on `data-fit` from the editor's own width, not window media queries (see `skills/workbench/layout`).
- Edits are pure functions returning a new document; derived data (corners, junctions, nets) is never stored.
- Other tools import the editor only through `src/index.js`.
- The simulator copy (`tools/shared/src/sim/`) and `symbol-pack/` are pinned: never edit by hand.
- A label supersedes the node name in anything generated (`names.js`).

**Tests.** `quarto run tools/schematic-editor/test/run.js`.
