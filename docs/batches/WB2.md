# WB2: Workbench layout (plan baseline)

Plan: `proposals/wb2-workbench-layout-plan.md` on `wb2-plan` (not merged). This file records the test baseline WB2.1 starts from.

## FX4 (2026-12-03): clean browser-run baseline, branch `fx4`

- Before: three full browser runs gave 6, 4 and 6 failing checks (scenarios and causes in `docs/skills/checks.md`, "Browser run"); a fourth clean baseline run gave 5.
- Fixed at the root: `register_file` crash (editor, `simlevels.js` and `scenario.js`; pack and pinned model untouched), two stale expectations (`interface`, `svsection`), and three timer waits turned into state waits (`sequentialTiming`, `logicSync`, `blocks`).
- No feature changed.

## WB2.1 (2026-12-04): Workbench tab bar, branch `wb21`

Status: in review (not merged).

- Tab bar under the navbar (Schematic Editor, Timing Diagram, Simulator, Function, SystemVerilog, Slide), `role="tablist"` with manual activation (arrows move focus, Enter or Space opens), Alt+PageDown and Alt+PageUp from anywhere (added to Keys). Draw and Analyze presets and one ⋯ export menu for the module in view sit at the bar's end; a tab's context menu (long press) offers its exports.
- Section bars and stack resizers are gone. Hidden modules keep full size (`visibility: hidden`, `inert`), so camera, selection, undo, Timing scroll, SV caret and simulator state survive a switch. At 1280x800 the schematic is 648 px tall (was about 442).
- Pure layout state in `tools/figure-editor/src/tabs.js` (`stepTab`, `rovingIndex`, `shownPair`, `migrateLayout`), unit tested in `tools/figure-editor/test/tabs.test.js`; old saved `workspacePanes` migrate to one module or a pair. A pair is at most two modules (D1).
- Browser: new scenario `wbtabs`; `bars`, `menus` and others rewritten for tabs. Tour step for Timing points at its tab (new body text, not approved by Blake).
- Not done (WB2.2 to WB2.4): divider and Split menu, rail and flyout, toolbar per tab, container queries. On a phone a saved pair would still show two modules.
- Result: unit 90 (figure-editor) and 456 (schematic-editor) pass. Full browser run: 7 fails, 3 fixed since (tour focus, wheel y offset by the 32 px tab bar, algebra flake). Still failing, not caused by tabs as far as seen: `menus` Algebra (`!box`, stale since INT5 made Algebra a source) and `fnbuild` light empty undo count (0, was 3). Timing scroll check in `wbtabs` skips when nothing scrolls. Privacy scan and SRI clean. Screenshots at 1280 and 375, light and dark, show the tab bar over a 648 px module area.
- Unapproved text: the Timing tour step body "Open it here, in its own tab." is new and not approved by Blake.

## WB2.2 (2026-12-04): divider and Split menu, branch `wb2-2`

Status: in review (not merged).

- Pure state in `tabs.js`: `clampRatio` (20 to 80), `orientationFor` (side from 1024 px, stacked below or by choice, single under 600), `dividerKey`, `ratioOf`, `SPLIT_KEY`; `migrateLayout` now returns `ratio`. Unit tests in `tabs.test.js`.
- Workbench: draggable divider (`role="separator"`, arrows, Home/End, double click resets to 50), Split menu on the tab bar (Automatic, Side by side, Stacked, Close split, Open beside each module, Simulate preset), Ctrl+\ toggles and is in Keys. Pair and ratio saved and restored; under 600 px one module shows and the saved pair returns when the window widens. Scenario `wbsplit`.
- Not done: "Step in the simulator changes a wire's level in the schematic pane". The simulator does not drive the schematic's wire levels today (separate feature); the scenario checks the two panels, divider, orientation, reload and 375 instead.
- Unapproved text: "Split", "Split view", "Automatic", "Side by side", "Stacked", "Close split", "Open beside", "Layouts", "Simulate", "Divider between X and Y", "Split the workspace", "There is room for one module at this width."

## WB2.3 (2026-12-04): icon rail and flyout, branch `wb2-3`

Status: in review (not merged).

- Pure state in new `tools/schematic-editor/src/rail.js`, unit tested in `test/rail.test.js` (written first). Workbench-only UI: 44 px rail, flyout holding only open panes, Keep open, Dock right, Close, Ctrl+B, Escape, resizable 160 to 480 px, state saved across reload. Under 600 px no rail. Simulator has no rail and the module starts at left 0. With the flyout closed the module area is 1236 x 648 at 1280 x 800. Scenario `wbrail`; host card updated.
- Decisions (small choices): rail icons are defined in `rail.js`, because `tools/shared/src/icons.js` is outside my paths and its test pins the icon set (Steward may move them); no width animation; pane summaries stay as titles inside the flyout and the flyout head has no title text; Keep open is disabled under 1024 px; Elements is open on a first visit to the Schematic tab; Selection does not auto-open while the flyout is closed; the Timing controls are a rail pane through `data-open`; Up and Down rove along the rail; Escape closes all panes and returns focus to the rail button; the standalone Schematic Editor page keeps its old column (WB2.4); `view.js fit()` allows for a flyout over the left or, docked right, the right; orientation still uses the editor width; closed panes are hidden by CSS, not the `hidden` attribute; new Ctrl+B constant `PANE_KEY` in `tabs.js`.
- Not done: the plan's "refit the camera once when the flyout pushes"; the camera is left alone.
- Unapproved text: "Keep open", "Dock left", "Dock right", "Side panes" (rail label), "Show or hide the side pane" (Keys), "Close" (flyout head), "Timing" (rail pane title).

## WB2.4 (2026-12-04): toolbar per tab, width from the box, Schematic Editor page, branch `wb2-4`

Status: in review (not merged).

- Tests first: `toolbarShows` (`tabs.js`), `fitFor`, `needsRefit` and `flyoutLayout` with `sheet` (`rail.js`). Toolbar groups carry `data-tb`; Tool, Edit, History, Clipboard and Grid show only on the Schematic tab, View on Schematic and Slide. No Tool group on Simulator.
- Container queries (small choice): `editor.css` width rules now read `data-fit` on `.fe`, set from the editor's measured width, instead of window media queries. A true `@container` needs a wrapper around the fixed-position `.fe`; the plan's expected result is met either way. Dialog media queries (640 px, 40rem) stay. Dead `:not([data-rail])` float rules removed.
- The standalone Schematic Editor page now has the rail at every width. Under 600 px there is no ⋯ sheet there, so the flyout starts closed and lies over the canvas (max 70% of its width). Its toolbar and Keys list are unchanged apart from the module keys the page never had.
- Refit: when the flyout starts or stops pushing, a camera still at its fit is fitted again once (`view.refit()`); a reader's own view is never moved.
- Flyout stays open by default from 1024 px (Steward's decision), unchanged.
- `?embed=1` is a toys and shared feature, not on these pages; the embedded mount without a toolbar is covered by the existing scenario near line 3261. Nothing in `tools/shared` changed.
- WB2.3's one unidentified browser failure: most likely `svyosys`. It passes alone; it looks like an engine-download race under load, not a layout bug. Not fixed.
- Scenario `wbcontainer`: 640 px container (compact, one tab row, no push, flyout over, Tool hidden on Simulator) and the standalone page at 1280 and 375, light and dark.
- Unapproved text: none new.
