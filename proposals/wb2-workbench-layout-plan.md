# WB2 plan: Workbench tabs and a smaller side pane

Plan only, no code. Against `main` df3e2ff (branch `wb2-plan`). Read: Blake's note of 2026-12-03, the E2 plan and decisions,
E3, M2 (Edit-figure drawer), WB1, `tools/figure-editor/src/{index,menus}.js`, `tools/schematic-editor/src/{app,index,view,tour}.js`,
`editor.css`, `tools/workbench/index.qmd`. Everything here is a draft. Screenshots: `proposals/wb2-workbench-layout/` (Figs. 1 to 5).
Private document with a mock of the layout in light and dark: https://claude.ai/artifact/KCDw9QqE1rP5f3DY3LyKpt .

## 1. Where the pixels go today

Deployed Workbench, `?open=examples/full-adder.json`, headless Chrome, 2026-12-03; rectangles from `getBoundingClientRect`.

| Viewport | Navbar, toolbar, status | Left column | Section bars and resizers | Module in view |
|---|---|---|---|---|
| 1280×800 (Fig. 1) | 48 + 44 + 28 px rows: 15.0% | 246 px wide: 16.3% | 6 bars, 5 resizers, 238 px: 24.0% | schematic 1034×442: 44.6% |
| 1920×1080 (Fig. 3) | 120 px rows: 11.1% | 11.4% | 238 px: 19.2% | schematic 1674×722: 58.3% |
| 375×812, dark (Fig. 4) | 120 px rows: 14.8% | in the ⋯ sheet | section tabs in two rows, 99 px: 12.2% | schematic 375×593: 73.0% |

- The five closed bars (35 px) and five 6 px resizers never leave: 238 px at any height, so their share grows as the window shrinks.
- The column is 76% see-through with a blur over the canvas (E2 D2 removes it); `view.js` fits drawings to the uncovered part.
- Simulator in view (Fig. 2): no side pane lists `sim` in `data-views`, so the column is an empty 246 px strip; the simulator
  gets 1034×442 (45%) between 116 px of bars above and 122 px below.
- Draw (schematic and timing) at 1280: schematic 243 px tall, timing 199 px, of which its own two tab rows take 100 (Fig. 3 at 1920).
- Elements open: 836 px of content in a 680 px column, which scrolls. Toolbar at 1280: content 1368 px wide in 1280; Help and
  Number systems are not shown. Phone ⋯ (Fig. 5): the toolbar grows to 187 px and the panes sheet covers 384 of the 450 px canvas.
- Interface 1 drift: the Schematic Editor's `panes()` selects `.fe-side > details` (a Timing Diagram class): it returns Elements only.

## 2. Tabs

- **Bar.** One row under the navbar, above the toolbar. One tab per module, today's order and names: Schematic Editor, Timing
  Diagram, Simulator, Function, SystemVerilog, Slide. Text only, not uppercase. E2 `.ui-tabs`: 32 px (`--ui-h-bar`), 44 px under
  `(pointer: coarse)`, mono 12 px. The active module's ⋯ export menu (same items as the bars' today) and Split sit at the right end.
- **Site-style separation.** Bar on `--role-surface`, 1 px `--role-rule` foot, 1 px `--role-rule` hairlines between tabs (the ruled
  grid of the title block). Selected: `--role-background` (joins the toolbar below), `--role-ink`, weight 600, 2 px `--role-accent`
  underline (accent = current position, E2 D1). Others `--role-muted`, ink on hover. Focus 2 px accent, offset −2 px. Square, no
  shadow. A variant `.ui-tabs.is-ruled` in E2's `ui.css`, shown on the specimen page for approval.
- **Keyboard.** `role="tablist"`, roving focus: Left/Right, Home/End; Enter or Space opens (manual activation, since a module mounts
  on first view). Alt+PageDown/PageUp next/previous module anywhere; Ctrl+\ split. Both go in Keys, checked against `KEYS`.
- **Touch.** 44 px tabs; the row scrolls sideways with snap, the selected tab kept in view. Long-press: Open beside, export items.
  No swipe on the module (it would fight canvas pan).
- **State kept.** Switching never unmounts. Hidden panels keep their DOM with `inert` and `content-visibility: hidden`: camera,
  selection, undo, timing scroll, simulator run and log, SystemVerilog caret, Function view stay as left. No `display: none` on
  canvases (size 0 breaks fit). On show, the hooks `setView` runs today (first mount, timing frame, slide sync, one fit). The
  simulator keeps running in a hidden tab; its tab shows the E2 lamp and "running" in its label.
- **Saved** with the editor's options: active tab, split pair, orientation, divider share, open panes per tab; `workspacePanes` is
  read once and mapped.

## 3. Modules seen together: split view

One circuit, so modules are read together: schematic and Simulator (levels on wires while stepping), schematic and Timing
Diagram (frame and step), schematic and Function. Split shows two modules side by side when the Workbench is 1024 px wide or
more, stacked below that or by choice; one divider (`separator`, drag, arrows, Home/End, today's resizer look). Pairs: the Split
menu holds Draw and Analyze (moved from the first bar) and Simulate (schematic and Simulator); a tab's Open beside; drag a tab
onto the other half; Ctrl+\ toggles the last pair. Both visible tabs read as selected: the active pane's (last pointer or focus)
with the 2 px accent underline, the other with a 1 px ink underline. Rail and toolbar follow the active pane. Under 600 px, one
module; the pair returns when wider.

## 4. Side pane

| App | Convention seen |
|---|---|
| VS Code | Activity bar of icons; clicking the active icon hides the side bar (Ctrl+B); side bar movable right; secondary side bar; Ctrl+\ splits the editor |
| JetBrains | Icon stripes on the edges; tool windows Dock pinned, Dock unpinned (hides when focus leaves), Undock (over the editor), Float; one key hides all |
| KiCad | Narrow vertical toolbars at both sides; Properties and Hierarchy as dockable panels shown from View |
| Figma | Layers left, properties of the selection right; one key hides the panels |
| Eagle | Vertical command toolbar; a parameter bar with only the active command's options |

Common ground: a narrow strip that stays, a panel that opens from it and collapses to nothing, contents by context, docking by user.

- **Icon rail**, 44 px (`--ui-h-toolbar`), at the workspace's left edge: one quiet icon button per pane the active tab lists in
  `data-views` (Schematic 9, Timing 6, Slide 6, Function and SystemVerilog 4, Simulator 0: the rail hides and the module starts at
  the edge). Warnings at the foot, only when there are warnings. Labels are the pane titles (aria-label, tooltip with key);
  icons join E2 `icons.js` (16 px, 1.5 px stroke).
- **Flyout.** A rail button toggles its pane's `<details>`; the flyout is today's column showing only open panes, without summary
  rows, and closes when none is open. Elements and Selection may be open together, stacked; the document panes keep their
  one-at-a-time group (`name="fe-doc"`). Pressed rail button: ink fill (E2 D1). 32 px head: title, Keep open, Close. 160 to 480 px
  by the existing resizer, saved. Per tab, its open panes are restored.
- **Docking.** Keep open (default at 1024 px and wider): the flyout pushes the module. Off, or narrower: it lies over the module,
  opaque with a hairline (E2 D2), closing on a pointer-down in the module or Escape (focus back to its button). Ctrl+B shows or
  hides it. Dock right mirrors rail and flyout. Phone (under 600 px): no rail; ⋯ keeps its sheet, listing the active tab's panes.
- **Toolbar per tab (D4).** Tool, Edit, History, Clipboard, View, Grid on the Schematic tab (View also on Slide); name, File,
  Frames, Help, Open/save/export on all. The row keeps 44 px, so nothing jumps.

Projected module area, flyout closed (open 240 px and kept open in brackets): 1280×800: 1235×648, 78.2% (62.6%); Simulator tab
1280×648, 81.0%. 1920×1080: 1875×928, 83.9% (72.9%). 375×812: 375×648, 79.8%.

## 5. E2 fit and interface 1

- E2 parts only: `.ui-tabs`, `.ui-btn.is-quiet.is-icon`, `.ui-panel`, `.ui-menu`, `.ui-tip`, `.ui-kbd`, `.ui-lamp`, `--ui-h-bar`,
  `--ui-h-toolbar`, `--ui-h-touch`; `--ui-dur` for the flyout width (0 under reduced motion), tab switch not animated. Roles only;
  no new role or token; nothing per mode; 30 px controls in the flyout.
- No module's `index.js`, format, event, command or `load`/`save` changes; Timing, Simulator, Function, SystemVerilog, Number
  systems and the logic modules mount into the same elements. Changed: the composite shell (`figure-editor/src/index.js` markup,
  `menus.js`, new `tabs.js`), the layout part of `schematic-editor/src/app.js` (`setView`, `setLayout`, `setWorkspacePanes`, both
  resizers), new `schematic-editor/src/rail.js`, the fit margin in `view.js`, the tour target in `tour.js`, `editor.css`.
- Commands kept (`viewfigure` to `viewslide`, `layoutdraw`, `layoutanalyze`); added `layoutsimulate`, `split`, `pane`; meta.options
  adds `view` (the tab to open; M2's drawer uses it). The rail is built from `tool.panes()` plus `data-views`; WB2.3 fixes its
  selector to `.fe-left > details`, the one line outside layout.
- Layout follows the Workbench's own width (container queries on `.fe`), so M2's drawer, `?embed=1` and the Schematic Editor page
  (rail, no tab bar) work unchanged.

## 6. Batches (builder-editor, one session each, tests first, review stop each)

| Step | What | Browser scenario (light 1280, dark 375; screenshots) |
|---|---|---|
| WB2.1 | Tab bar, `tabs.js`, keys, touch, ⋯ and presets on the bar, kept state, phone row, Keys and tour; bars and stack resizers removed; `bars` and `menus` scenarios rewritten | `wbtabs`: bar top = navbar bottom; six tabs in order; arrows and Enter switch; Schematic, Simulator, Schematic keeps camera, selection, undo depth; Timing scroll and SV caret kept; schematic ≥ 640 px tall at 1280×800; 375: one row, selected tab in view |
| WB2.2 | Split view, divider, Split menu, Open beside, drag, saved pair, migration | `wbsplit`: Simulate at 1280 gives two panels ≥ 600 px wide; Step in the simulator changes a wire's level in the schematic pane; stacked at 900; divider by keys; reload restores; 375 one panel |
| WB2.3 | Rail, flyout, icons, Keep open, Dock right, Ctrl+B, `panes()` fix, `view.js` fit | `wbrail`: 9 rail buttons on Schematic, none on Simulator (module left at 0); unpinned flyout closes on canvas pointer-down; pinned pushes the canvas; Escape returns focus; per-tab panes restored |
| WB2.4 | Toolbar per tab, container queries, drawer and embed, Schematic Editor page, README stubs, Scribe item | `wbcontainer`: in a 640 px container one tab row, no split, flyout over; `?embed=1` and the Schematic Editor page unchanged; no Tool group on Simulator |

Each step also: unit tests for the pure layout state in `tabs.js` (next/previous, pair, migration of `workspacePanes`), the
editor suite, and the full browser run against a baseline taken before WB2.1 (8 Workbench scenarios fail on `main`, T-fix).

## 7. Unapproved strings

"Modules" (tab bar label), "Split view", "Side by side", "Stacked", "Close split", "Open beside", "Simulate", "Keep open",
"Dock left", "Dock right", "Side panes" (rail label), Keys lines "Next module", "Previous module", "Split the workspace",
"Show or hide the side pane", "running"; a new Timing Diagram tour line (today "Open it here, under the schematic.").

## 8. Risks

- `scenarios.js` uses the bars, stack and presets 58 times; record the failing baseline first.
- `editor.css` and `app.js` are also changed by E2.5, E3.3 to E3.5 (timing controls live in the side pane), M2.2, M2.6 and SE
  work: run these in sequence (D5).
- Hidden canvases read size 0 (fit, timing render): `content-visibility` plus today's post-show resize; the camera check tests it.
- Keys: Ctrl+B opens bookmarks in Firefox; Alt+PageUp/Down unverified in Safari; the tab bar's own keys always work.
- The Workbench's layout lives in the Schematic Editor's `app.js` (3389 lines); WB2 rewires it there, moving it out is later.
- An opaque, pushing column moves the canvas origin by 246 px: saved views are refit once.

## 9. Decisions for Blake

- **D1.** Split: two modules at most, side by side or stacked, with Draw, Analyze and Simulate (recommended); or up to four in a grid.
- **D2.** Side pane: icon rail with a flyout that pushes when kept open and lies over otherwise, Ctrl+B, Dock right (recommended);
  or a flyout always over the module; or today's column with only a collapse button.
- **D3.** Selection: a rail pane like the others, openable with Elements (recommended); or a right-edge inspector (Figma, KiCad)
  that opens on the first selection.
- **D4.** Schematic toolbar groups only on the Schematic tab (recommended); or the same toolbar on every tab.
- **D5.** Order: WB2.1 after E2.2 (`ui.css`, `icons.js`, specimen) and before E2.5, so E2.5 restyles one layout (recommended); or
  WB2 after E2.5.

## Blake's decisions (2026-12-03)

D1 split limited to two modules; D2 icon rail with a flyout that pushes the drawing when kept open; D3 Selection stays in the rail;
D4 schematic toolbar groups appear only on the Schematic tab; D5 order: E2.1-E2.2, then WB2.1 (tabs), then E2.5, with a baseline
fix of the 8 failing Workbench browser scenarios first. All as recommended.
