# Schematic Editor: `src/`

ES modules. Only `app.js`, `view.js`, `mathjax.js` and the `*ui.js` files touch the browser; the rest is DOM-free and
tested under Deno. Parent: [../README.md](../README.md). Public surface is `index.js` alone; everything else is internal.

## Layers

```mermaid
flowchart TD
  IDX["index.js<br/>meta, mount, DOM-free exports"] -->|"import() on demand"| APP["app.js<br/>wiring: tools, pointer, keys, commands, panes"]
  APP --> UI["view.js, startui.js, tourui.js,<br/>projectimport-ui.js, export-dialog.js, svpanel.js"]
  APP --> MODEL["doc.js, edit.js, connect.js, junctions.js,<br/>hierarchy.js, block.js, buffer.js, marks.js"]
  APP --> LOGIC["simlevels.js, levelframes.js, scenario.js,<br/>sweep.js, truthfn.js, demo.js"]
  APP --> IO["export.js, svexport.js, svgimport.js,<br/>projectfiles.js, projectimport.js, slidedeck.js"]
  MODEL --> GEO["geometry.js, pack.js, router.js, labels.js<br/>(re-exports of tools/shared/src/editor)"]
  LOGIC --> SIM["tools/shared/src/sim (pinned simulator)"]
  IO --> SIM
  GEO --> SH["tools/shared/src/editor"]
```

## Modules

| Role | Module | What it does |
|---|---|---|
| Entry | `index.js` | `meta`, `mount`, `toolbarGroups`, `figureSvg`, and the DOM-free exports other tools may use. |
| Wiring | `app.js` | The page: tools, pointer and keyboard handling, commands, save and load, parts a host lends. About 3700 lines. |
| Wiring | `toolbar.js` | `toolbarGroups`: the toolbar's buttons as static data, so a host can paint its shell before `app.js` loads. |
| Wiring | `options.js` | `DEFAULT_OPTIONS`, `readOptions`: the saved view options and their defaults. |
| Wiring | `hosted.js` | `dockPanes`, `showPanes`, `forward`: put a module tool's panes into the host's flyout (SHELL2.14). |
| Wiring | `sendtiming.js` | `sendToTiming`, `debouncedTiming`: load a simulator trace into the Timing Diagram and show its tab. |
| Wiring | `fsmfollow.js` | `createFsmFollow`: the FSM tab follows the circuit until the machine is edited by hand (BUG28b, BUG35). |
| Document | `doc.js` | The circuit object and every edit (`addElement`, `addWire`, `moveSelection`, `deleteSelection`, `serialize`, `parse`, `lint`, `deriveNets`). Pure. |
| Document | `annotations.js` | Where editor data sits in a file (`annotations["schematic-editor"]`); `editorDataOf`. |
| Document | `migrate.js` | One-time copy of the beta editor's browser storage into the Workbench's keys. |
| Document | `hierarchy.js` | `openModule`, `closeModule`, `canPlace`: a block whose `params.module` names an entry of `modules` (circuit/0.4). |
| Document | `edit.js` | Double-click edits: what a port, label or element edits, and writing the typed text back. |
| Geometry | `geometry.js`, `pack.js`, `buffer.js`, `block.js`, `rail.js`, `router.js`, `labels.js` (partly), `mathjax.js`, `xml.js` | Re-exports of `tools/shared/src/editor/` (moved by SHELL1 and EC1). |
| Geometry | `connect.js`, `junctions.js`, `marks.js`, `upright.js`, `hit.js` | What touches connects; junction dots; arrowheads and bus slashes; upright letters in turned symbols; pointer hit providers. |
| Levels | `simlevels.js` | The adapter to the pinned simulator: nets, `resolveLogic`, `calculateSteps`, logic mode. |
| Levels | `levelframes.js`, `levelcolours.js`, `scenario.js` | Named frames (Frame 0, one per timing step), user level colours, hand-set levels as `scenario/0.2` `initial` and `force`. |
| Levels | `timinglanes.js` | Rows for the timing calculation: one per port, then each labelled net, then each internal net (`n1`, `n2`, ...). |
| Levels | `sweep.js`, `truthfn.js`, `demo.js` | Every input row computed by the simulator; truth grid to functions; the starting full adder. |
| Elements | `categories.js`, `presets.js`, `block.js` | Elements pane sections (one data file), block presets, built-in block geometry. |
| Names | `names.js`, `labels.js`, `filenames.js`, `hotkeys.js`, `bars.js` | One naming rule for every view; TeX labels; export file names; letter keys; toolbar and status words. |
| Export | `export.js`, `svexport.js`, `export-dialog.js`, `slidedeck.js`, `slideopts.js` | `drawing()` and `exportSvg()`; SystemVerilog out; the Export window; slide as a Slides deck; timing options of a slide. |
| Import | `svgimport.js`, `svpanel.js`, `projectimport.js`, `projectimport-ui.js`, `projectfiles.js` | Own SVG back, other SVG as backdrop; SystemVerilog panel; project ZIP read and write. |
| Help | `start.js`, `startui.js`, `tour.js`, `tourui.js` | Start chooser and first-run tour: pure decisions, then the dialogs. |
| Canvas | `view.js` | Draws the document into an inline `<svg>` on the shared camera. |

## Rules

- A module marked "moved to `tools/shared/src/editor/...`" is a one-line re-export. Change the shared file, not the stub.
- DOM-free modules take what they need as arguments (a `store`, a `pack`, `get`/`set` functions) so Deno tests run them.
- Colours, fonts and drawing constants never live here: roles from `themes/`, geometry from the pack.
- `index.js` must stay importable without a DOM: it loads `app.js` with `await import("./app.js")` inside `mount`.
