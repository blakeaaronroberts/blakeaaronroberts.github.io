# SHELL1 plan: one editor shell and symbol system

Plan only. No code. Author: builder-editor, branch `shell1`. Inputs: `docs/batches/SHELL1.md` (Blake's decisions of 2026-12-11), FSM2 and EMB1 batch files, the cards `skills/editor-core` and `skills/schematic/architecture`, and the code listed in section 1. No screenshots were taken or analysed.

## 0. Summary

- Today there are **three different page shells**: (a) the Schematic Editor's `.fe` page (toolbar, icon rail with flyout, `.fe-stack`, `.fe-statusbar`, Keys dialog, Export window, toast), built by hand in `schematic-editor/src/app.js` (3725 lines) and `editor.css` (648 lines); (b) the Workbench host's variant of the same `.fe` (tabs, split, slots), in `figure-editor/src/index.js`; (c) the shared editor core's tiny page (`.fe-editor` with bar, pane, canvas box, status) used by Block, Interface and FSM, styled by one-off CSS per tool (`block-diagram.css`, `fsm-editor.css`). (c) is why Block and Interface look different: no rail, no hairline toolbar groups, a 17 rem sidebar, a bare `<p>` status line.
- Block symbols are five hand-drawn shapes (square, circle, triangle, rounded, diamond, `block-diagram/src/draw.js`) with their own stroke width and ports at arbitrary edge points. The schematic draws from the pinned symbol pack and the built-in `block` element (`schematic-editor/src/block.js`: rect, chevron, triangle, circle; pins on the module grid; line weight from `theme.json line.width_module`).
- Plan: make (a) the one shell, move it to `tools/shared/src/editor/shell/`, let `createEditor` mount into it, move the pack loader and block geometry to `tools/shared/src/symbols/`, and re-draw Block, Interface and FSM with them.

## 1. What was read

Schematic: `app.js` section map (state, rail/flyout 423, rendering 776, properties panel 916, commands 1583, Export window 1841, host sections 2357 to 2971, start 3601), `rail.js`, `export-dialog.js`, `pack.js`, `block.js`, `editor.css` (`data-fit`, `.fe-*`), `index.qmd`. Shared core: `editor.js`, `pane.js`, `keys.js`, `drags.js`, `status.js`. Tools: `block-diagram/src/{index,config,draw}.js`, `.css`, `fsm-editor/src/config.js`, `interface-definition/src/config.js`. Host: `workbench/index.qmd`, `figure-editor/src/{index,domains}.js` (tabs include `blocks`; system domain = `blocks`, `slide`). `docs/cards/skills/workbench/{layout,host,export-window}.md`.

Not read: the whole of `app.js` (only its structure), the simulator, SV and timing code (out of scope).

## 2. The shell: what it is

A DOM-and-layout module, no tool logic. `tools/shared/src/editor/shell/` (new folder; core imports nothing outside `tools/shared/`, so this fits).

```
createShell(root, spec) -> shell
spec = {
  name,                    // aria label of the toolbar and region
  toolbar: [group...],     // { id, label, buttons:[{cmd, label, icon, keys, title}], end?:bool, views?:[...] }
  panes:   [pane...],      // { key, title, icon, open?, views?, render(el) }   (rail buttons + flyout sections)
  stage:   {...},          // what goes in the viewport: "svg" (default) or a node the tool supplies
  status:  { slots: ["text", ...extra] },  // right-hand cells: zoom, grid, tool-specific ("Grid 1/2", "Frame")
  keys:    [[keys, text]...],   // the "?" panel table
  dialogs: { export, open },    // provider objects (section 5)
  host?:   { slots }            // Workbench: the host owns toolbar and stack, the shell fills the slots (as app.js does now)
}
shell = { el, bar, rail, left, stage, svg, status, say(text,error), toast(text),
          setPane(key,open), togglePane(key), fit()       // data-fit
          openKeys(), closeKeys(), openExport(), destroy() }
```

Layout (identical to the schematic's): toolbar across the top (name, groups separated by hairlines, end group right); left icon rail 44 px plus flyout 160 to 480 px (resizable, Ctrl+B); the viewport (`.fe-stage`, one `<svg>`, with empty-state and hierarchy-bar slots); status bar at the bottom (text left; Tour, grid, zoom, tool cells right). Width classes by `data-fit` (`narrow` <600, `compact` <900, `medium` <1024, `wide`) from the editor's own width, as `rail.js` `fitFor`. Keys dialog (`?`), toast, Export window and Open window as in the schematic.

Reused unchanged from the schematic (moved, not rewritten): `rail.js` (pure), the `.fe-*` rules of `editor.css` (split into `tools/shared/editor-shell.css`, the schematic keeps only its own), the `createExportWindow` of `export-dialog.js` (pure-ish; provider-driven already), `keyChips`, `editableName` (already in `shared/shell.js`).

The core `createEditor(root, config, options)` keeps its interface-1 return value. Its page building (`bar, paneEl, box, status` and `root.replaceChildren`) is replaced by `createShell`; `config.buttons` and `config.modes` become toolbar groups; `config.pane` renders into the Selection pane; `config.exports` feed the Export window; `config.strings` supply the Keys table. One new config field, `shell`: `{ panes, status, keys }` (optional; defaults give Selection, Export, Warnings).

## 3. What moves out of schematic `app.js`

Only the chrome. Nothing about circuits moves.

| From app.js (section) | To | Notes |
|---|---|---|
| `toolbarGroups()`, `btn`, `toolbarGroup`, ICONS use | `shell/toolbar.js` | schematic passes its groups as data |
| `leftHtml` panes skeleton, `<details class=fe-pane>` pattern | `shell/panes.js` | tool supplies pane content |
| Rail and flyout (423 to ~720), `rail.js`, `applyPaneWidths`, `resizePane` | `shell/rail.js`, `shell/panes.js` | `rail.js` has its own tests; move with them |
| `statusHtml`, zoom/grid cells, toast | `shell/status.js` | extends the core's `status.js` |
| Keys dialog (`helpEl`, `KEYS`, `keyChips`) | `shell/keys-panel.js` | schematic's KEYS stays its data |
| Export window glue (1841 to 2089) | `shell/export-window.js` + provider per tool | `export-dialog.js` moves; providers stay in each tool |
| skeleton loader (`fe-sk`) | `shell/skeleton.js` | |
| `data-fit` and `fitFor` wiring | `shell/fit.js` | |
| Camera at fit, wheel, space-pan, box-select, undo stack, copy/paste | already in the core (`camera.js`, `gesture.js`, `drags.js`, `selection.js`, `history.js`) | schematic still has its own copies in places: see risk R3 |

Stays in `app.js`: elements, wiring, hierarchy, levels, frames, slide, SV, host sections, properties panel contents. Expected `app.js` shrink: about 600 to 800 lines, not more. Do **not** refactor the rest in this batch.

## 4. How Block, Interface and FSM mount

- Each tool's `src/index.js` keeps interface 1 (`mount(element, options)`); inside, it calls `createEditor(element, config, ...)` as now. No tool page changes except CSS imports (`../shared/editor-shell.css` replaces the per-tool CSS; the per-tool CSS keeps only what is specific, e.g. `.bd-` classes).
- Rail panes per tool:
  - Block: **Symbols** (pack categories, reuses `categories.js` filtered to system-level symbols, plus built-in block shapes), **Selection** (block name, tag, description, ports; edge label and arrows), **Export**, **Warnings**.
  - Interface: same shell and model as Block, plus **View** pane (System, Architecture, Block; today a buttons group) and **Names** option; panes **Interfaces** (type list, presets).
  - FSM: **States and arcs** (Selection), **Tables** (transition table, now `tables.js`), **Export**, **Warnings**; FSM2 later adds Generate, Encoding, Flip-flops panes through the same `panes` list.
- Interface Definition stays a config of the Block config (as now, `createConfig()`), so the shell change reaches it for free.
- Standalone pages: `index.qmd` of each tool is the same three lines as the schematic's (`#id.fe-mount`, `mount`, `startEmbed`), css list `../shared/shell.css`, `../shared/editor-shell.css`, tool css.
- Workbench: section `.fe-sec[data-sec=...]` is the shell's `host` slot case; no shell inside a shell. A module in the Workbench gets the toolbar/rail from the host; the module's panes appear in the host's rail via the same `TOOLBAR_VIEWS`/`data-views` mechanism the schematic panes use now.

## 5. Symbols via the symbol-pack mechanism

Facts: the pack (`symbol-pack/`, pinned, never hand-edited) holds element SVG plus pin JSON, `theme.json` (line width, grid: 2 steps per 0.5 cm module). `pack.js` `loadPack(read)` is DOM-free and parameterised by `read`. The built-in `block` element (`block.js`) is not in the pack and already gives: whole-module `w`,`h`, pins one module apart, centred, on grid steps, label inset, `shape: rect|chevron|triangle|circle`.

Plan:
1. **Move** `pack.js` (loader and makePack), `block.js`, `geometry.js`, `upright.js`, `buffer.js`, `xml.js` (re-export of shared) to `tools/shared/src/symbols/` so Block and FSM can import them without importing the schematic editor. The schematic's `src/pack.js` etc. become re-exports; tests move or re-point. The pack **directory** stays at `schematic-editor/symbol-pack/` (pinned; pages load it with `pack: "../schematic-editor/symbol-pack/"` as the Workbench does).
2. **A block in a diagram is a symbol instance**: `{ id, symbol: "block" | "<pack type>", params: {shape, w, h, pins...}, variant?, x, y, rotation, name, tag, desc }`. Position `x,y` in whole grid steps (snap as the schematic's grid, half-module default, whole-module option). Ports are pins: for `block` and pack symbols, fixed by the symbol (pack) or by `params.pins` per side (built-in). Hand-placed ports on arbitrary edge points (today) are replaced by "add a pin on a side" (built-in) or the pack's own pins.
3. **Same line weight**: the diagram draws strokes at `theme.line.width_module` (the pack's value), connections (edges) at the schematic's wire weight. One `lineWidth(theme)` helper, used by schematic and diagram drawing, so a Block and a Schematic exported side by side match.
4. **Resize**: built-in `block`: drag handles change `w`,`h` in whole modules (existing `resizeBlock` logic, quantised, with the pin-count minimum rule from `block.js`). Pack symbols with `--bitsN` or `--variant` families follow the schematic's family pop-over (size or count chosen before placing), no free resize (as in the schematic). Decision D3 on whether pack symbols may be free-sized.
5. **Export identical**: Block/Interface `diagramBody` is rewritten to call the same node builders as `export.js` `drawing()` and `svexport` conventions (ink and level roles only, no theme colour, text as typeset paths). One shared function `symbolNodes(pack, instance, ink)` is the single place both tools draw a symbol; `view.js` canvas and SVG/PNG/slide export read the same scene (as the schematic does).
6. **Shapes lost or mapped**: square, rounded box, circle, triangle map to `rect`, `rect` (no rounded corners; square corners is the rule), `circle`, `triangle`. Diamond has no pack/built-in equivalent: either add a built-in `diamond` shape to `block.js` (our code, no pack change) or drop it. Recommended: add it (decision D4).
7. **FSM**: state circle uses the built-in `circle` geometry and the same line weight; initial-arrow and accepting double circle follow the same weight; arcs use wire weight with the schematic's arrowhead.

File format (hard rule: never change a file format): the Block Diagram format `block-diagram/0.1` gains **optional** fields (`symbol`, `params`, `rotation`) that old files lack; a reader fills defaults from the old `shape/w/h` (shape mapping above, size rounded up to whole modules, ports moved to the nearest pin). Whether this needs `0.2` is a decision for Blake and the Steward (D2). Writing always stays readable by the old reader? Not guaranteed once ports become pins; flag it.

## 6. Interaction parity list (Blake's list, tool by tool)

Status column: core = already in `tools/shared/src/editor`; shell = lands with the shell; gap = needs work. A first audit step (SHELL1.1) confirms each by test, not by reading.

| Behaviour | Schematic | Core (Block, Interface, FSM today) | Work |
|---|---|---|---|
| Wheel zoom, `+`/`-`, zoom % in status | yes | `camera.js` wheel yes; `+ -` and status cell unknown | shell status cell; verify keys |
| Pan: space+drag, middle button, arrows with empty selection | yes | `drags.js` pan, space yes | arrows-pan: verify |
| Fit (`F`) | yes | verify | key |
| Grid and snap (1/2 and 1 module; status "Grid") | yes | block `units.grid` only | shared grid control and status cell; snap on move, place, resize |
| Select, shift-click toggle, box select | yes | yes (`selection.js`, `box`) | verify shift-click and box add |
| Move (drag), arrow-key nudge by grid step | yes | drag yes; arrows verify | nudge |
| Copy, paste (offset), cut, select all | yes | `clip` exists in the core; keys verify | paste offset, ids renumbered, edges between pasted blocks kept |
| Delete, one undo step per gesture | yes | yes | |
| Undo, redo, Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z | yes | yes | |
| Wire/connection routing: orthogonal, anchored to pins, junction/join, diagonal toggle (D), drag a run sideways | yes (`router.js`, `connect.js`, `junctions.js`) | `router.js` shared; BD edges are routed by `D.edgePath` own code | **gap**: edges attach to pins (not free points), orthogonal route from the shared router, selected-edge sidebar for arrows (end/start/both/none: exists), label drag (exists). Junctions between edges: not needed for blocks; decision D5 |
| Key panel (`?`) with the tool's own keys | yes | no | shell, tool supplies table |
| Export window (targets, contents, files, Ctrl+Enter) | yes | per-tool Copy/Export buttons only | shell: provider for Figures (SVG, PNG, slide, ZIP) |
| Tooltips, toast, tour | yes | no | tooltips and toast in shell; tour per tool later |
| Name editing in toolbar (`editableName`, F2) | yes | partly (`editableName` is imported by the core) | verify |
| Autosave and Open/Save project | yes | `store.js` yes | |
| `data-fit` narrow behaviour | yes | media query at 760 px | shell |

## 7. Workbench modules

Blake: System workbench = Block, Interface; Digital = FSM; all share project state.

- `domains.js`: `system.tabs: ["blocks", "interface", "slide"]`; `digital` gains `"fsm"` (shown in Sequential mode; hidden in Combinational as the State machine analyser tab is). Tab names: "Block Diagram", "Interface Definition" and **"FSM Editor"**. Existing Digital tab "State machine" is the *analyser's* view of a circuit (`machine.js`); two tabs with similar names is a naming risk (R6, D6).
- Mount: `figure-editor/src/index.js` imports `interface-definition/src/index.js` and `fsm-editor/src/index.js` exactly as it imports `block-diagram` for `blocks` (BD2). Each is its own instance, host-supplied storage prefix, `embedded: true`.
- Shared project state: Block and Interface share **one document** (the same model, views differ). In the Workbench they are two tabs over one `block-diagram` instance? Recommended: one diagram document, two tabs reading and writing it (as Function and Algebra are views in one tab family). The ZIP already carries `diagram.json`; FSM adds `fsm.json` as an annotation-free separate file (own format), included in the project ZIP, EMB1 domain storage keys (`embed/figure-editor/<domain>/...`). A project ZIP written by an older host opens with the new tabs empty.
- Cross-links (not now): FSM to circuit is FSM2; block to schematic is a later batch.

## 8. Steps (each one builder, sonnet/low, with tests and browser scenarios)

Test commands: `quarto run tools/shared/test/run.js`, `quarto run tools/schematic-editor/test/run.js`, `quarto run tools/figure-editor/test/run.js`, tool `test/run.js`; browser: `quarto run tools/figure-editor/test/browser/check.js <scenario>`. Browser scenarios are run by text/DOM checks only (no screenshots).

**SHELL1.1 Parity audit and pure extraction (no visible change).** Move `rail.js`, `fitFor`, `keyChips`, `export-dialog.js` pure helpers to `tools/shared/src/editor/shell/`; schematic files become re-exports. Write the parity table of section 6 as tests against the core's test tool (`tools/shared/test/editor-config.js`): one test per row, marking known gaps as `todo` with a reason. Tests: all existing `rail.test.js`, `railopen`, `exportdialog.test.js` pass from their new place; new `shell-parity.test.js`. Scenarios: none new; `wbrail`, `exportwin` unchanged and passing.

**SHELL1.2 `createShell` and the schematic mounts in it.** Build `shell/index.js`, `toolbar.js`, `panes.js`, `status.js`, `keys-panel.js`, `skeleton.js`; the schematic's standalone `root.innerHTML` block (app.js 336 to 350) becomes `createShell(...)`. Host (slots) path unchanged. Tests: DOM-lite tests for `createShell` (groups, pane toggling, rail keys, `data-fit`, Keys opens and closes, `destroy` returns listeners per `lifetime.js`); schematic suite. Scenarios: `wbrail`, `wbcontainer`, `menus`, `exportwin`, `projectZip`, plus a new `shellsmoke` (schematic standalone: toolbar groups present, rail buttons, `?` opens Keys).

**Gate: ux-designer reviews section 10, writes the spec** (layout of the toolbar for Block/Interface/FSM, rail icons, panes, typography). Builder starts 1.3 only after.

**SHELL1.3 The core mounts in the shell.** `createEditor` builds its page with `createShell`; `config.shell` added; `config.buttons`/`modes` become toolbar groups; `config.pane` renders into the Selection pane; status line uses the status bar. Per-tool CSS for chrome deleted (`block-diagram.css`, `fsm-editor.css` keep only `.bd-`/`.fsm-` drawing classes); pages load `editor-shell.css`. Tests: `tools/shared/test/` (editor, pane, status, keys), block/fsm/interface suites. Scenarios: new `bdshell`, `fsmshell`, `ifshell`: each tool mounts, toolbar has groups, rail has the listed panes, status has zoom, `?` shows a tool-specific table.

**SHELL1.4 Interaction parity, part 1: viewport and editing.** Grid control and status cell, snap on place/move/resize, arrow nudge, arrow pan, `+`/`-`, `F`, copy/cut/paste with offset, select all, shift-click and box add, cursors. In the core, so all three tools get it. Tests: per row in the parity table become real, one test each. Scenarios: `bdedit` (place, nudge, copy, paste, undo count), `fsmedit`.

**SHELL1.5 Export window for the core's tools.** Providers for Block, Interface, FSM: targets Figures (SVG, PNG, slide frame) and Project (ZIP); Ctrl+Enter; file names via `filenames.js` `exportName` (`<id>_<kind>`). Core `exports.js` stays the engine. Tests: provider unit tests, file tree, naming; scenarios `bdexport`, `exportwin` extended.

**SHELL1.6 Symbols module.** Move `pack.js`, `block.js`, `geometry.js`, `upright.js`, `buffer.js` to `tools/shared/src/symbols/`, schematic re-exports, add `symbolNodes(pack, instance, ink)` and `lineWidth(theme)`, add built-in `diamond` shape. Tests: all schematic pack and block tests unchanged (`block.test.js`, `packsync.test.js` etc.) plus `symbols-draw.test.js` (same output as the schematic draw for the same instance). Scenarios: schematic regression `exports`.

**SHELL1.7 Block Diagram on symbols.** New model fields (D2), reader mapping of old files, draw through `symbolNodes`, pins instead of free ports, resize quantised to modules with handles, pack load in `mount` (`options.pack`). Tests: doc migration tests with old fixtures, draw test comparing line width, resize and pin-minimum tests, export golden. Scenarios: `bdsymbols` (place block, resize, add pin on a side, export SVG: stroke-width equals pack's).

**SHELL1.8 Symbols pane and connection parity.** Symbols pane (categories, search, family pop-over) in Block/Interface; edges anchored to pins with the shared orthogonal router, re-routed on move/resize (one undo step), arrowheads as now; edge label drag. Tests: anchoring tests (port moves, edge follows), routing tests, undo-count tests. Scenarios: `bdroute`.

**SHELL1.9 Interface Definition on the shell.** Views as a rail pane, names option, type/presets panes, locked-system-view message kept; inherits 1.4 to 1.8. Tests: `interface-definition/test`, view projection with symbols. Scenario: `ifviews`.

**SHELL1.10 FSM Editor on shell and symbols.** States as built-in circle, line weight, arcs at wire weight, selection pane, Tables pane; parity items; no FSM2 features. Tests: fsm suite, draw golden, line width. Scenarios: `fsmsymbols`.

**SHELL1.11 Workbench modules.** `domains.js` tabs and tests; host mounts Interface and FSM modules; shared diagram document between Block and Interface tabs; `fsm.json` in the project ZIP and Open project window (`projectfiles.js`, `projectimport.js`), including older ZIPs; storage keys per domain. Tests: `domains.test.js`, `projectfiles.test.js`, `projectimport.test.js`, `strings-sync.test.js`. Scenarios: `wbdomain` extended (System shows Block and Interface; Digital Sequential shows FSM), `projectZip` extended.

**SHELL1.12 Typography, colour and polish from the ux-designer spec.** Fonts and sizes per spec, role colours only (`$role-*`, `--fig-*`; no literal colours), dark mode check by DOM (computed styles through roles), narrow layouts, focus rings, empty-state text. Tests: a CSS lint test that no literal colour exists in the new CSS. Scenarios: `bdshell`, `fsmshell`, `ifshell` at three widths (`data-fit` values read from DOM). Then README stubs for each moved module (Scribe owns the rest).

Rough size: 1.1, 1.2, 1.5, 1.6, 1.9, 1.10, 1.12 are one session each; 1.3, 1.4, 1.7, 1.8, 1.11 are the larger ones (could split 1.7 into model and draw). Two builders may overlap after 1.4: 1.5 and 1.6 are independent.

## 9. Risks

- R1 Behaviour regression of the schematic while its chrome moves. Mitigation: 1.1 and 1.2 are no-visible-change steps, all existing scenarios must pass before 1.3.
- R2 The file format rule: Block Diagram symbols need new fields (D2). Do not start 1.7 without the answer.
- R3 The schematic keeps its own pointer/selection code beside the core's. Two implementations means parity drifts. Not fixed here; fixing it is a later batch (R3 recorded, not scheduled).
- R4 The pinned pack and the "shared imports nothing outside `tools/shared/`" rule: pack loading from a shared folder but the pack directory in `schematic-editor/`. Pages pass the path; tests read from disk; fine, but a fetch path mistake would break the embed pages (`EMB1`). Test each embed page.
- R5 Ownership: `tools/shared/src/` is ours only for `shell.js`, `tool.js`, `embed.js`, `output-actions.js`, `editor/`. A new `tools/shared/src/symbols/` and `tools/shared/editor-shell.css` are outside the listed paths. Also `tools/shared/shell.css` and `themes/` (never touch). Needs the Steward to extend the card (step 1.6 and 1.2 wait for it), or put symbols under `tools/shared/src/editor/symbols/` (recommended; in scope).
- R6 Naming clash: Digital tab "State machine" (analyser) and the FSM editor. D6.
- R7 Typesetting: label sizes in the diagram (12 px today) versus the schematic's label pt; a mismatch shows when both are exported. Align in 1.7 using the pack's label gap and size.
- R8 Embeds and Canvas (EMB1): the shell adds CSS and fetches; the iframe test (EMB1.11, Blake's) is still owed.
- R9 FSM2 is a plan; it will add panes and toolbar groups. The shell's `panes` list must be data-driven so FSM2 needs no shell change (built in 1.2).
- R10 Size: moving about 2,000 lines between folders; do it as moves with re-exports, one commit per file group, so review is by `git diff -M`.

## 10. For the ux-designer (layout and typography, not designed here)

Goal: Block, Interface and FSM must be indistinguishable in chrome from the schematic; only panes and tools differ.

Layout (already the schematic's; to be confirmed and written as a spec):
- Toolbar, one row, 40 to 44 px: name (editable) first, then groups with hairline separators: Tool, Edit, History, Clipboard, View (zoom, grid), then end group: Help, Open/Save/Export. Which groups each tool shows; icon vs text for each button; order.
- Left rail 44 px; flyout 160 to 480 px, default 240; panes per tool (section 4); open-by-default pane (Symbols for Block/Interface; Selection for FSM); what happens under 600 px.
- Viewport: one canvas, hairline frame, empty-state message and key hints; handles, rubber band, ports, hover and selection styling (selected colour role, handle size 6 px today).
- Status bar: text left; right cells (Grid, zoom, tool-specific); error state.
- Keys dialog and Export window: reuse as is.

Typography questions to settle: UI font stack and size for toolbar, pane titles (`label-mono` small caps today), pane body, status; the drawing font for block names (STIX Two Text today, same as figures; keep), label point size relative to the symbol line weight; monospace for keys and port names; minimum text sizes in `narrow`.

Colour: roles only. Which role for selection, hover, handles, error, port dots, edge labels; dark mode parity. No new colours.

Checks the designer can state in tests: contrast of role pairs, focus ring visible, touch target 44 px in `narrow`, text never below N px.

## 11. Strings needed (all unapproved until Blake approves)

Shell and Keys, new for Block/Interface/FSM:
- Pane titles: Symbols, Selection, Export, Warnings, View, Names, Interfaces, Tables, Frames. (Several exist already: Selection, Export, Warnings.)
- Toolbar group labels: Tool, Edit, History, Clipboard, View, Help, Open, save and export (existing).
- Rail tooltips: "Symbols", "Selection", "Show or hide the side pane (Ctrl+B)".
- Status: "Grid ½", "Grid 1", "100%" (existing), tool names in the toolbar region label ("Block Diagram", "Interface Definition", "FSM Editor").
- Keys table rows per tool, for example: "Click a symbol, then click the canvas to place it", "Drag a handle to resize in whole modules", "Click a block's side to add a pin", "Drag from a pin to another pin to join them", "Drag from a state to another state to add an arc", "Drop on the same state for a loop", plus the shared rows (undo, copy, paste, nudge, pan, zoom, fit, Escape, `?`).
- Empty states: "Empty diagram" with hint line, "Empty state machine" with hint line.
- Warnings: "A pin is not joined", "Block is smaller than its pins need" (made larger), "Diagram file read from an older version" (shown once).
- Export window: targets and file-name text already exist; new rows for FSM and Interface file kinds.
- Workbench tabs: "Interface Definition", "FSM Editor" (D6 may rename).
- Migration notice for old diagram files (D2): "Block sizes and ports were adjusted to the grid."

Existing strings from `config.js` of the three tools stay as they are until the ux-designer pass.

## 12. Decisions for Blake

D1 **Order**: ux-designer pass before 1.3 (recommended), or after 1.2 in parallel with 1.3. Recommended: gate before 1.3 so CSS is written once.

D2 **File format for block symbols**. (a) Add optional fields to `block-diagram/0.1`, old files read with a mapping, new files not guaranteed to open in the old reader. (b) Bump to `block-diagram/0.2` with a migration. (c) Keep the diagram model as it is and only restyle the five shapes. Recommended: (b), the project rule is never to change a format silently; reader keeps 0.1, writer writes 0.2.

D3 **Resize of pack symbols**: only family choices (size, bits, variants) as in the schematic (recommended), or free drag-resize for any symbol. Recommended: families only for pack symbols, free whole-module resize for built-in `block`.

D4 **Block shapes**: map square, circle, triangle, rounded box to `rect`, `circle`, `triangle`, `rect` (square corners, the project rule) and add a built-in `diamond` (recommended), or drop diamond.

D5 **Edge model**: orthogonal edges anchored to pins using the shared router, no free-floating ends (recommended; parity), or keep straight lines with arrowheads for Block and Interface.

D6 **Names in the Workbench**: Digital tabs "State machine" (analyser) and "FSM Editor". Recommended: rename the analyser tab to "State analysis"? That touches an existing tab and its strings. Alternative: call the new tab "FSM Editor" and leave the old one (recommended: no rename now, revisit with FSM2 which merges them).

D7 **Shared document**: Block and Interface tabs over one document in the Workbench (recommended, as the batch says "sharing project state"), or two separate documents.

D8 **Paths**: allow `tools/shared/src/editor/shell/` and `tools/shared/src/editor/symbols/` and `tools/shared/editor-shell.css` as ours (recommended; avoids touching `tools/shared/src/` elsewhere). The card lists only `tools/shared/src/editor`; CSS in `tools/shared/` needs the Steward's OK.

D9 **Scope**: stop at SHELL1.12, or also unify the schematic's own pointer, selection and clipboard code with the core (R3). Recommended: stop; schedule R3 as SHELL2.
