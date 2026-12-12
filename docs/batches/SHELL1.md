# SHELL1: one editor shell and symbol system for all editor tools (plan first)

Status: Proposed (Blake 2026-12-11, "plan first"). Plan-only; `proposals/shell1-plan.md` to be written, includes a ux-designer pass on layout before code. Not dispatched. Depends on SCH2 (at review) and relates to FSM2, IF1/BD1 tools and EMB1 domain split.

## Problem (Blake)
Block Diagram and Interface Definition look awful. All tools must feel the same. Block/Interface and FSM should feel like the schematic editor with different features: side panes, navbars, a good viewing window, symbols consistent with the schematic editor.

## Decisions (Blake, 2026-12-11)
- One shared editor shell (navbar, side panes, viewport, status line) extracted from the schematic editor, which is the reference. Schematic, Block, Interface and FSM all mount in it.
- Block Diagram and Interface Definition stay two tools sharing one shell and model.
- Block symbols: schematic-editor line weight and ports, and the same symbol-pack mechanism (resize and export identically).
- Pain points to fix: layout and chrome, symbols, interaction, typography and colour.
- Interaction parity with the schematic editor in everything: pan/zoom, grid, snap; select, box-select, move, copy/paste; wire/connection routing; undo/redo, key panel, export window.
- All three (Block, Interface, FSM) appear as Workbench modules (System workbench: Block, Interface; Digital: FSM) sharing project state.

## Plan decisions (Blake, 2026-12-11; plan proposals/shell1-plan.md on branch shell1, a9de923)
- D2: bump Block format to block-diagram/0.2 with migration. D8: new paths shared/src/editor/shell, shared/src/editor/symbols, tools/shared/editor-shell.css approved. D1: ux-designer pass before SHELL1.3. D3 to D7, D9: accept the plan's recommendations (stop at 1.12, then SHELL2).

## SHELL1.1 result (builder-editor, branch shell1-1, e509f5f)
- Moved: rail.js (incl. fitFor) to tools/shared/src/editor/shell/rail.js; export-dialog pure helpers to shell/export-helpers.js; keyChips to shell/keychips.js. Schematic rail.js, export-dialog.js, tour.js re-export; createExportWindow (DOM) stays in schematic until 1.2/1.3.
- New tools/shared/test/shell-parity.test.js: 16 rows of section 6, 9 todo (ignored) with reasons: zoom % cell; grid control and status cell; cut and paste offset; routing on pins (gap); Keys panel; export window provider; tooltips/toast; F2; Block/Interface/FSM data-fit.
- Tests: shared 325 pass 9 ignored; schematic 543 pass; figure-editor 135 pass. rail, railopen, exportdialog tests now import from the new place.
- Skipped: browser scenarios wbrail, exportwin (no visible change, pure re-exports; each needs a full site render).

## SHELL1.2 result (builder-editor, branch shell1-2)
- New in tools/shared/src/editor/shell/: index.js (createShell, shellHtml), toolbar.js (groups as data), panes.js (pane definitions as data, panesHtml, mountPanes: the rail, flyout, Ctrl+B, Escape, keys, moved whole from app.js), status.js (cells as data), keys-panel.js (tool supplies rows), skeleton.js, html.js. A new pane is one definition; the shell does not change (FSM2).
- Schematic: standalone and host paths both go through createShell; the pane list, groups, status cells and keys are data in app.js. app.js lost the rail block, the skeleton and the Keys scrim code (~190 lines). No new on-screen strings; DOM output unchanged (order, classes, roles).
- Tests: tools/shared/test/editor-shell.test.js (8: groups, status cells, data-driven panes, rail toggle and one-at-a-time, rail keys and Ctrl+B, data-fit, Keys panel, destroy via lifetime) on tools/shared/test/shell-dom.js (DOM stand-in). shared 326 pass 9 ignored; schematic 543; figure-editor 135; block 38; fsm 37; interface 26.
- Scenarios: new shellsmoke; wbrail, wbcontainer, menus, exportwin, projectZip pass (with the two deferred from 1.1).
- Deferred: parity todos "zoom % cell" and "Keys panel" turn into tests in 1.3 (core mounts in the shell); the resizer drag and export window DOM stay in app.js and export-dialog.js until 1.3, since they read the tool's options.

- Decision (Blake, 2026-12-11): SHELL1.3 core tools get the rail and flyout as the schematic has; ux-designer pass refines later. SHELL1.2 merged to main.

- Decision (Blake, 2026-12-11): ux spec merged (docs/specs/shell1-ux-spec.md). Q1 Place only in Symbols pane; Q4 error = weight plus icon, no new theme role; Q5 View level in toolbar only. Defaults taken: Q2 keep 12 px label / 10 px port name; Q3 mirror the schematic key table; Q6 Scale all moves to the Selection pane.

## SHELL1.3 result (builder-editor, branch shell1-3)
- createEditor builds its page with createShell (editor.js). config.shell {label, view, symbols, count, keys}; modes/buttons `pane:true` go to the Symbols or Selection pane; modes get single keys (Block: p, w; FSM: s, w). Block, Interface and FSM now have the toolbar, rail and flyout, status bar (count, grid, zoom; click zoom to fit) and Keys panel (?). Error line: bold plus warning glyph, no new role.
- Per-tool chrome CSS deleted (block-diagram.css, fsm-editor.css keep drawing classes). New tools/shared/editor-shell.css; pages load it after editor.css. rail.js: symbols and states icons, first-open panes for blocks and machine. panes.js: Warnings observer only when that pane exists.
- Tests: shared 340 (parity todos "zoom % cell" and "Keys panel" are real tests; new editor-shell-core.test.js), block 40, fsm 50, interface 27, schematic 543, figure-editor 135. Scenarios bdshell, fsmshell, ifshell, shellsmoke, wbrail, exportwin pass.
- Unapproved strings: Symbols, States, Selection, Export; Block diagram editor, State machine editor, Interface editor; Blocks N, States N, Interfaces N, Zoom out, Zoom in, Fit, Keys, Copy, Paste; View level; key rows "Click a block or an edge", "Click a state or an arc", "Fit the drawing in the window", "Save the project as a .zip", "Cancel what you are doing, go back to the first tool, or clear the selection".
- Not done: full split of the .fe-* chrome out of schematic-editor/editor.css (pages load both); label 12 px / port name 10 px not applied (sizes are set in draw.js, not CSS).

- Decision (Blake, 2026-12-11): SHELL1.3 merged (Block, Interface, FSM on createShell). 12/10 px label sizes not applied (draw.js); fold into 1.12. CSS split of .fe-* chrome: Blake asked for pros and cons.

- Decision (Blake, 2026-12-11): keep both stylesheets (schematic-editor/editor.css and tools/shared/editor-shell.css) for now. LATER (do not forget): split the `.fe-*` chrome out of schematic-editor/editor.css into editor-shell.css, in the next big sweeping job on the schematic editor (not SHELL1.12). Needs the full browser scenario run.

## SHELL1.4 result (builder-editor, branch shell1-4)
- Core (editor.js, keys.js, editor-shell.css): Grid status cell is a control (click cycles `units.grids`, default half and full; snap, place, move, resize and nudge use the chosen step; command `grid`). Ctrl+X cut (copy then delete, one Undo step). Paste gets `{offset, n}`: one grid step further each paste, cut pastes first in place. Cursors: `data-pan` held/drag (grab, grabbing), `data-hit` on hover (move). Zoom keys, F, arrow nudge and pan, select all, shift-click and shift-box add already held; now tested.
- Block: `copyBlocks`/`pasteBlocks` in doc.js (fresh ids, edges between pasted blocks kept), `config.copy/paste`; Interface inherits. Copy/Paste buttons now give a Clipboard group in Block and Interface.
- Tests: new tools/shared/test/shell-edit.test.js (8), parity rows 4 and 7 real (todos 9 to 6); shared 350 pass 6 ignored; block 41; interface 27; fsm 64; schematic 543; figure-editor 135.
- Skipped: FSM copy/paste (fsm-editor logic files held by another agent; the core is ready, FSM needs config.copy/paste); resize snap not tested on the test tool (no resize handles there; same `snap` path as move); browser scenarios bdedit, fsmedit not run (need a full site render).
- Unapproved strings: "Grid N" cell, "Grid step; click to change", "Clipboard", key row "Ctrl+C, Ctrl+X, Ctrl+V, Ctrl+A" / "Copy, cut, paste, select all".

- Decision (Blake, 2026-12-11): SHELL1.4 strings approved ("Grid N", "Grid step; click to change", "Clipboard", clipboard key row).

## SHELL1.5 result (builder-editor, branch shell1-5, 43a5a6c)
- Core: createExportWindow (DOM) moved to shared/src/editor/shell/export-window.js (schematic export-dialog.js re-exports); `exportName` moved to shell/export-helpers.js (schematic filenames.js re-exports); `targetList` gets `hardware` (default true). New shell/export-provider.js (`coreExportProvider`: Figures = figure and slide frame, SVG or PNG, 16:9 or 4:3; Project = ZIP, file tree read back from the ZIP) and shell/slide-frame.js (`slideFrame`, cm-sized, uses slide-layout.js). exports.js stays the engine. editor.js: Export button (File group), command `exportWindow`, Ctrl+Enter (keys.js `export`), Keys row. Window is built on first open.
- Names: `<id>_<kind>.svg|png`, slide frame `<id>_<kind>_slide`; `exportKind` per config: block_diagram, interfaces, fsm. id = `fileStem(doc)`.
- Tests: shared 360 (new export-provider.test.js; parity row 12 now real), block 42, interface 28, fsm 74 (each new export.test.js), schematic 543, figure-editor 135.
- Scenarios written, not run (need a full site render): new `bdexport`; `exportwin` extended with the FSM and Interface pages (`coreExportPage`).
- Not done: Project target has no author or title options (core tools have none); no Data, Hardware or Slides (Markdown) targets.
- Unapproved strings: "Export" toolbar button (already listed for the pane); key row "Ctrl+Enter" / "Open the Export window"; Figures items "Figure", "Slide frame"; option "Slide size" with "16:9", "4:3"; Project note "The diagram, its figure and any tables, as one ZIP."; messages "Exported <files>.", "Wrote <name>.zip."
- Decision for Blake: slide frame is the figure scaled and centred in the 16:9 content area (header 3 cm, footer 1 cm), no backdrop or title. Keep, or add a title band and slide size in the file name?

## SHELL1.7 result (builder-editor, branch shell1-7, 0fe21a3)
- Format block-diagram/0.3 (0.2 already existed, so not 0.2): blocks are `{symbol:"block", params}`; 0.1 and 0.2 migrate on read (rounded/square/box to rect; size rounded up to modules; ports to pins ordered by t, edge pin names kept).
- Draw via symbolNodes at schematic line weight (plainPack fallback has the pack's constants); resize in whole modules, min size from pin rule; pins replace free ports; `mount` option `pack`.
- Tests: block 48 (migration, resize, pins, draw weight, golden), shared 361, schematic 557, interface 28, fsm 74, figure-editor 135. All pass.
- Not done: label sizes vs schematic; migration notice string; scenario `bdsymbols` (figure-editor, outside scope); Workbench mount passes no pack (plainPack used), Steward to pass it in figure-editor/src/index.js.
- Unapproved strings: "Box" (button, "Box placed.", "Place Box"), "Chevron" (pane title).
- Decision for Blake: format is 0.3 not 0.2 (0.2 taken). Keep?


## SHELL1.8 result (builder-editor, branch shell1-8)
- Symbols pane: `shared/src/editor/symbols-pane.js` (categories accordion, search, family size pop-over) from `config.shell.catalog`; Block and Interface share it (Boxes, Shapes; Chevron now placeable; `D.sizeFor`, `addBlock(..., size)`). Tile click starts placing at default and opens the pop-over; a size restarts the mode with `ctx.args`.
- Edges: already pin-anchored with the shared router, re-routed live from the pins, label drag along the edge; now pinned by tests (move, resize, one Undo step each, right angles, label drag).
- Scenario `bdroute` written in figure-editor scenarios.js, not run. CSS added to `tools/shared/editor-shell.css` (outside the card list; Steward to confirm).
- Not done: label sizes vs schematic (schematic default is 18 pt = about 25 px; Block uses 13/12/11/9 px; changing resizes every golden and block).
- Tests: block 56, interface 28, shared 361, schematic 557, fsm 74. All pass.
- Unapproved strings: "Search symbols", "No symbols match.", "Boxes", "Shapes", "Small", "Medium", "Large", "Choose a size", "Place", "Default: ... Esc closes."

## SHELL1.9 result (builder-editor, branch shell1-9)
- Core: `buttons[].pane` may be a name; buttons with it fill a rail pane of their own (`config.shell.panes[name]` is the title); `pressed(ctx)` sets `aria-pressed`; rail icon `views`.
- Interface: System, Architecture, Block and the names option (Full, Type only) are buttons of the Views rail pane, pressed when current; toolbar group "View level" and the names select are gone. Type, example list and properties stay in the Selection pane; locked-system-view message kept. System block is now a real symbol block (`migrateBlock`: whole modules, on grid, pins = edge ports).
- Labels: block name, description, tag and edge label at `LABEL_PX` = 25 (18 pt); draw.js spacing and label boxes follow; golden `two_blocks.svg` regenerated (height 139, tag 25).
- Tests: interface 34 (new shell19.test.js, 6), block 57, shared 361, schematic 557, fsm 74. Scenario `ifviews` written (figure-editor scenarios.js), not run; `ifshell` groups updated.
- Not done: no wide-block check at 25 px (long names can exceed a small block); Workbench host not touched.
- Unapproved strings: "Views" (pane), "Abbreviated (type only)" and "Full (from_to_type)" are now button labels (existed as options).
- Decision for Blake: 25 px labels overflow small blocks (3 modules = 60 px). Keep fixed 25, or grow the default block sizes?


## SHELL1.9b result (builder-editor, branch shell1-9b)

Default block sizes enlarged so an 8-character name fits at 25 px: box/rect 7x4, square 7x7, circle 10x10, triangle and diamond 10x6, chevron 8x4 modules (Small x0.75, Large x1.5 of these, Symbols pane pop-over reads them from block-diagram; symbols-pane.js unchanged). Interface system block floor 140x80 (was 80x60 / 120x80 empty). Stored sizes untouched. Golden two_blocks.svg regenerated (diamond moved to x 280). Tests: block 58, interface 35, shared 361, schematic 557. Unapproved strings: none.
## SHELL1.10 result (builder-editor, branch shell1-10)
- FSM draw: a state is the built-in circle (`symbolNodes`, params circle w=3 h=3 = the old 30 px radius) at the pack's line weight; arcs, entry arrow and reset ring at the same weight in px (`lineWidth * 20`); selected state gets the dashed frame as Block does, selected arc 1.7x. `createConfig(pack)` and mount option `pack` (`readPackOption` added to shared symbols/pack.js); page passes the pinned pack.
- Panes: States, Selection (existing), Tables (new, read-only: state encoding and transitions from the fsm model, or why not). Core: `config.shell.info` makes read-only rail panes (additive; editor.js, small CSS in editor-shell.css).
- Parity: FSM copy/cut/paste (`copyStates`/`pasteStates`: fresh S<n>, arcs between kept, grid offset, one Undo step) and a Clipboard group; parity row 7 todo closed. Grid, snap, nudge, zoom, export window already from the core.
- Tests: fsm 82 (draw golden `test/golden/traffic_light.svg`, line weight, copy/paste, Tables pane, pack), shared 362, schematic 557, block 57, interface 34, figure-editor 135. All pass.
- Scenario `fsmsymbols` written in figure-editor scenarios.js (outside owned paths, as for bdroute), not run; `fsmshell` groups now include Clipboard.
- Not done: FSM label sizes still 13/12/10 px (not 18 pt); the arc labels and state names keep their sizes. No FSM2 features.
- Unapproved strings: "Tables" (pane), "State encoding", "State transitions", "Tables need a complete machine: <reason>", "Copy", "Paste", "Clipboard" group (approved earlier).
- Decision for Blake: FSM text sizes: keep 12/13 px or move to 18 pt (25 px) as Block and Interface did? 25 px names overflow a 60 px state.


## FSM-18 result (builder-editor, branch fsm-18)
- LABEL_PX/NAME_PX 25 px, SMALL_PX 18 px; state circle 7 modules (RADIUS 70); arcs (loop, bend, label offsets, entry arrow) and auto-layout (`em` 20) scaled. Stored coordinates unchanged; only the circle size and new-state spacing grow (states closer than 140 px now overlap in old files).
- Tests: fsm 84 (new: 8-char fit, positions kept, golden regenerated), shared 362, schematic 557. Unapproved strings: none.
- Not run: browser scenarios (fsmsymbols).
- Decision for Blake: old FSM files with states 60 to 140 px apart overlap now; leave, or add a one-click "spread" command?
## SHELL1.11 result (builder-editor, branch shell1-11)
- Tabs: `tabs.js` adds Interface and FSM (icons). `domains.js`: System = Block, Interface, Slide; Digital Sequential = Schematic, State machine, FSM, ...; Combinational has no FSM; `partsToDrop` and `moduleStorage(prefix, tab)` (Block and Interface share `<prefix>block-diagram/`, FSM `<prefix>fsm-editor/`; an embed prefix is already per domain).
- Host: `figure-editor/src/index.js` lends `interface` and `fsm` parts; `app.js` mounts them on demand (sections `.fe-ifsec`, `.fe-fsmsec`, commands `viewinterface`, `viewfsm`). Block and Interface hold one diagram document: a change in either is relayed into the other (same key, same format), also when a project is opened. CSS: `fsm-editor.css` added to `tools/workbench/index.qmd`.
- ZIP: new role `fsm`, file `fsm.json` (fsm/0.1 text), key `figure-editor/fsm-editor/fsm` (`project.js`). `projectfiles.js` carries it only when drawn (more than one state or a transition); `projectimport.js` reads and stores it as the FSM Editor's own file. The Schematic Editor does not import the FSM Editor (boundary and embed tests): `figure-editor/src/fsmcodec.js` is lent as `parts.fsm.codec` and passed as `fsmFromStored` / `fsmCodec`. Without a codec fsm.json is skipped, not opened. Older ZIPs (no fsm.json) open unchanged (tested).
- Tests: figure-editor 138, shared 362, schematic 561, fsm 82, block 58, interface 35. All pass.
- Scenarios written, not run: `wbdomain` (new: System shows Block and Interface; Digital Sequential shows FSM, Combinational hides it), `projectZip` extended (no fsm.json for a lone state; fsm.json with role fsm for a drawn machine).
- Not done: `docs/PROJECT_FORMAT.md` and the project-zip card need the `fsm` role (Scribe). FSM positions are not in fsm.json (fsm/0.1 has none): a reopened machine is laid out again. Interface tab loses nothing of its own (its views are projections).
- Unapproved strings: tab names "Interface" and "FSM"; statuses "Could not open the Interface section: ...", "Could not open the FSM section: ..."; project list "State machine" (title), "<n> states, <n> transitions"; "this page cannot open a state machine".
- Decision for Blake: keep fsm.json as plain fsm/0.1 (portable, layout lost on reopen) or carry the editor's own file (layout kept, FSM-only format)?

## SHELL1.12 result (builder-editor, branch shell1-12, 96bf4f1)
- CSS (tools/shared/editor-shell.css, roles only): status line mono 0.7 rem muted, error bold ink plus glyph; pane heads small-caps mono muted; Tables pane header sticky, selected row ink bar (E2.6 forbids accent on selected); focus ring offset -2 on rail, canvas, status cells; empty-state block; narrow: 0.85 rem fields, 44 px targets, heavier handles, tool cell hidden.
- Core: `config.shell.empty = {title, hint, is(doc)}` builds a `.fe-empty` in the stage, hidden at the first item (editor.js, 4 lines). Set in Block and Interface config.
- Tests: new shared/test/shell-polish.test.js (no literal colour or drop shadow, every colour a role, no ring dropped, min 0.7 rem, ink/muted 4.5:1 and accent 3:1 from the blueprint theme files in light and dark, empty state, data-fit 480/800/1280). Shared 369, schematic 561, block 58, interface 35, fsm 100: all pass.
- Scenarios bdshell, fsmshell, ifshell extended: three widths x light/dark (data-fit, overflow, status colour, empty text, canvas focus ring). Written, not run.
- READMEs: new shell/README.md; polish lines in block and interface READMEs.
- Not done: split of .fe-* chrome out of editor.css (Blake 2026-12-11: later, needs full browser run). FSM empty state (needs fsm-editor/src/config.js, held by FSM2.12): add `shell.empty` {"Empty state machine", "Choose State, then click the canvas to add one."}. Drawing label 12/10/11 px not applied (Blake: 18 pt). Computed styles in a browser not run (contrast read from theme files). Not touched: themes/, schematic JS.
- Unapproved strings: "Empty diagram", "Empty interface diagram", "Choose a symbol in the Symbols pane, then click the canvas." (ux spec section 12; Tables selected-row and More sheet not built).
- Decision for Blake: spec asks an accent bar on the selected Tables row; E2.6 test bans accent on selected states. Keep ink bar?

## SCEN-SHELL result (builder-editor, branch scen-shell)
Scenario run on main 97e8d4c failures, one decision each:
- bdexport, exportwin (block, fsm, interface): STALE. Names are right (`<id>_<kind>`, id = doc title slug, so "Block diagram" gives block_diagram_block_diagram). The scenario checked a regex literal and a plain string containing `${kind}`, never interpolated. Fixed with RegExp and a template.
- bdshell, fsmshell, ifshell focus ring: STALE. A script `focus()` in a fresh page does not match `:focus-visible`; the scenario now sends a real key (Shift) after focus. CSS unchanged.
- fsmsymbols circle: STALE. `.fsm-state > circle` matched the intended reset ring (`.fsm-reset`); selector now excludes it. Tables check: STALE, FSM2 pane captions are "State table" and "Transition table" (not "State encoding"/"State transitions").
- bdroute: BUG. `mount()` in block-diagram and interface-definition did `Object.assign(raw, {load(){ raw.load() }})`, so load and save called themselves. Fixed by binding the core load/save first (as the FSM tool already did).
Browser scenarios now pass: bdexport exportwin bdshell fsmshell ifshell fsmsymbols bdroute. Unit suites pass: block 58, interface 35, fsm 104, shared 369, schematic 564.
