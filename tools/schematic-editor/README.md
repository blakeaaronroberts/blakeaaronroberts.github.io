# Schematic Editor

The drawing pane of the suite: draw a circuit from the symbol pack, label it,
set or calculate logic levels, and export it. It has its own page
(`tools/schematic-editor/`) and runs inside the Figure Editor
(`tools/figure-editor/`), which lends it the Timing Diagram, slide export, ZIP
export and the LaTeX truth table. Architecture:
[docs/ARCHITECTURE.md](../../docs/ARCHITECTURE.md). Plan:
`proposals/figure-editor.md`.

Layout follows the editor's own width (`data-fit` on `.fe`, from `src/rail.js`); the side panes are an icon rail with a flyout at every width.

**What it does**
- Places elements from the pinned symbol pack and the built-in block (rect,
  chevron, triangle, circle, with presets in `src/presets.js`); routes wires
  orthogonally, with straight legs on request; labels with TeX (MathJax 4, STIX2
  font, kept as outlined paths).
- Keeps levels (`0`, `1`, `X`, `Z`) on wires and elements, in named **frames**
  (Frame 0, then one per timing step). Levels on driven nets come from the
  pinned four-valued simulator (`src/simlevels.js`); a level set by hand on one
  is recorded as `scenario/0.2` `initial` or `force` (`src/scenario.js`).
- Imports SystemVerilog (the Import panel, `src/svpanel.js`): slang in a Web
  Worker; behavioural code (`always_comb`, `always_ff`, `always_latch`) loads
  the Yosys engine on request, after asking. Details:
  `tools/figure-editor/PLAN-sv.md` and `PLAN-sv-yosys.md`.
- Opens its own exported SVGs (the circuit is in `<metadata>`) and keeps any
  other SVG as a backdrop to trace over.
- First run: a start chooser (full-adder example, empty figure, open a file) and
  a short tour (`src/start.js`, `src/tour.js`); a toolbar and status bar whose
  readouts come from `src/bars.js`.

**Inputs**
- `symbol-pack/`: a pinned copy of `circuit-model` symbols (tag in
  `MANIFEST.json` and `VERSION`). Only `scripts/copy-symbol-pack.js` writes it.
  Never edit it by hand.
- Saved figures: `circuit` JSON. The editor writes `circuit/0.3`, or
  `circuit/0.4` when a figure has hierarchy (`modules`), and reads
  `circuit/0.2` to `0.4`. Editor data (frames, labels, slide, levels) sits in
  `annotations["schematic-editor"]`.
- `?open=<address>` opens a file of this site, or a `blob:` address made by this
  site (`../shared/src/openurl.js`); nothing else.
- A private theme (optional): a JSON file shaped like the pack's `theme.json`,
  of which only `roles` is read (`#RRGGBB`). It stays in the browser, is never
  saved in a figure and is never sent anywhere. Files named
  `*.private-theme.json` are git-ignored.

**Outputs**
- Saved figures (`.json`; the same figure always gives the same bytes).
- SVG export at real size in cm times the scale option, with no external
  references and no text (labels are outlined paths); the circuit is in
  `<metadata>`.
- Copy as PNG: 300 dpi at the exported size, transparent background.

**API** (`src/index.js`; the shared interface is in `tools/shared/src/tool.js`)
- `mount(element, { pack, open, storage, embedded, parts })` returns `load`,
  `save` (format `circuit`), `on`, `off`, `command`, `commands`, `panes`,
  `destroy`, and `app` (the editor's own API). Events: `change`, `status`,
  `frame`.
- DOM-free exports for other tools: `exportSvg`, `drawing`, `applyFrame`,
  `framesOf`, `fmt`, `MODULE_CM`, `editorDataOf`.

**Commands** (repository root, Quarto's bundled Deno)

```
quarto run tools/schematic-editor/test/run.js
quarto run tools/schematic-editor/scripts/copy-symbol-pack.js [--ref symbols-v0.3.0]
quarto run tools/schematic-editor/scripts/build-sample.js
quarto run tools/schematic-editor/scripts/tex-needed.js
```

`build-sample.js` writes the four sample figures in `examples/` (`.json` and
`.svg`). `tex-needed.js` lists the TeX strings the tests' MathJax fixture must
hold. Browser checks for the editor live in
`tools/figure-editor/test/browser/` (see that README).

**Files**
- `src/export-dialog.js`: the Export window (targets Project, Figures, Hardware, Data, Slides (Markdown)); `createExportWindow` takes a provider from `app.js`; the helpers are DOM-free. Inputs: the provider's `describe`, `files`, `run`. Output: the files written by `run`.
- `src/projectfiles.js`: `projectKeys`, `projectParts`, `projectZip`: the Workbench's parts and export files as a project ZIP (`../../shared/src/project.js`). The FSM part is `fsm.json` (role `fsm`, `fsm/0.1` text), written only when a machine is drawn; `fsmFromStored` is the FSM codec from `tools/figure-editor/src/fsmcodec.js`.
- `src/projectimport.js`, `src/projectimport-ui.js`: open a project ZIP in the Workbench (PX1.3).
- `src/slidedeck.js`: `slideDeck`, `deckEntries`, `deckSourceName`: the Workbench slide as a Slides deck (M2.7). Output: `deck/deck.md` and `deck/sources/`.
- `src/upright.js`: letters and digits inside a symbol stay upright when the element is turned or mirrored (SE3); `pack.drawStem` draws from the derived copy. A vertical mirror is the horizontal one plus a half turn, so the file has no new field.
- `src/connect.js`: what touches connects (SE1): a wire end on a pin, port, junction or another wire's run is anchored or tapped; a four-way is made unconnected; a port or pin laid on a wire is tapped onto it (`port_taps`, `pin_taps` in the editor data).
- Shared editor parts (EC1): `labels.js`, `mathjax.js`, `router.js`, `xml.js` re-export `tools/shared/src/editor/`; `view.js` builds on its camera; undo is the shared `createHistory` (`src/history.js` is gone); selection, gestures, hit providers and the props pane use `tools/shared/src/editor/` (see its README). The Schematic Editor is not yet on `createEditor`.
- `src/`: ES modules. Only `app.js`, `view.js`, `mathjax.js` and the `*ui.js`
  files touch the browser; the rest is DOM-free and tested. Start with `doc.js`
  (the document and every edit), `export.js` (drawing and export) and
  `simlevels.js` (the simulator adapter).
- `test/fixtures/router-fixtures.json`: generated by `gen_router_fixtures.py`
  from the toolbox's own `route()`. `test/fixtures/mathjax.json`: real MathJax 4
  output for the labels the tests use, made by `capture-mathjax.html`.
- `MODEL_PIN.json`: the circuit-model tags the whole site pins (read by
  `tools/shared/scripts/copy-model.js` and checked by `test/manifests.test.js`).

**Labels** need the network the first time: MathJax 4 and its STIX2 font data
load from jsDelivr (the version the site pins), and nothing is drawn with a
font.

**Open project (Workbench only).** `src/projectimport.js` (DOM-free) reads a project ZIP written by Download project and checks each part:
`reviewProject(bytes, { checkCircuit, current })` returns the parts and the reasons; `applyProject({ review, take, store, keysFor, now })` writes the
chosen parts all or none (a storage failure puts every key back; the replaced circuit goes into `saves`). `src/projectimport-ui.js` is the review window
and the ZIP drop target. Inputs: a `.zip` from the Open project button or a drop. Output: the opened parts and a status line. Tests: `test/projectimport.test.js`.
