# TM5 plan: legacy Timing Diagram edit options in the Workbench timing editor

Status: plan only, no code. Author: builder-editor, 2026-12-11. Method: read of `tools/timing/src/{shell,app,index,model,commands}.js`,
`tools/timing/README.md`, `tools/timing-diagram/index.qmd`, and the Workbench mount in `tools/schematic-editor/src/app.js`
(`mountTiming`). Nothing was run or screenshotted; every row marked "verify" is settled in step TM5.1 by a test, not by eye.

## Finding that shapes the plan

There is one copy of the code. `tools/timing-diagram/` (the standalone page) and the Workbench Timing tab both call
`tools/timing/src/app.js`. They differ only in the shell: `pageShell` (page) versus `dockShell` plus `dockSettings` (Workbench,
`docked: true`, `betaFeatures: true`, Look and Size in the host sidebar via `controlsRoot`, Diagram/Source tabs in the host bar via
`viewTabsRoot`). So "legacy edit options" means (a) things the page shell offers and the dock hides, and (b) the retired Edit
tab (E3.5), whose options moved onto the drawn diagram. Anything the model can do (`model.js`, `commands.js`) is already
shared; the gaps are controls and entry points, not logic.

## Audit

Legacy = standalone page `tools/timing-diagram/` (page shell, Edit tab kept in non-beta). Workbench = docked beta.

| # | Option | Page | Workbench | Note |
|---|---|---|---|---|
| 1 | Click step to change level, cycle 0/1/x/z/= | yes | present | canvas |
| 2 | Drag along lane to paint; drag a change to move it; end handle adds/removes steps | yes | present | E3.4 |
| 3 | Right-click level menu (clock, high-Z etc.) | yes | present | |
| 4 | Undo / Redo (buttons, Ctrl+Z/Y) | yes | present | in canvas bar |
| 5 | Add signal (menu of circuit nodes, Other...) | yes | present | |
| 6 | Rename, remove, move lane (Alt+Up/Down, drag name) | yes | present | strip |
| 7 | Signal options: clock, period, phase, group, delay, hide wave, hide name | yes | present | strip |
| 8 | Data label (Enter) | yes | present | strip |
| 9 | Add step / Remove step | yes | present | |
| 10 | Arrows: draw, choose, shape, label, delete | yes | present | arrow strip |
| 11 | Spacer lane (`addSpacer` in model) | verify | verify | model has it; no control seen in canvas bar |
| 12 | Titles head/foot, tick/tock numbering, every N | yes | present | Look sidebar |
| 13 | Edge lean, presets, step width (hscale) | yes | present | |
| 14 | Text sizes (text, name, arrow label, tick, data), image scale, grid, ticks above | yes | present | |
| 15 | Line width and colours, 7 data colours, arrow styles, Use theme colours, Reset look | yes | present | |
| 16 | Size: width, height, lock aspect | yes | present | dock Size pane |
| 17 | Source tab (edit WaveDrom text, Use this source) | yes | present | `.code-entry`, CODE1 |
| 18 | Source: Upload, Copy, Save, Clear | yes | partly | handlers exist (beta); dock shell shows which? verify |
| 19 | New (clear diagram) | yes | hidden in dock | host Edit/File menu calls `timingTool.clear()`; verify a visible control |
| 20 | Export SVG / PNG | yes | via host Export menu | `timingTool.exportSvg/Png`; same files |
| 21 | Fit (to window) and Natural size | yes | hidden in dock | host calls `fit()` only on open; no user control; verify Natural |
| 22 | Fit to slide | yes | hidden in dock | page "Slide" pane; Workbench has Slide tab |
| 23 | Frames (select frame, Export frames) | yes | hidden in dock | markup is a `hidden` stub; Workbench frame control is the host's |
| 24 | Open circuit file (nodes from a circuit) | yes | not needed | host already owns the circuit |
| 25 | Calculate timing from schematic | n/a | present | host Logic pane (TM2) |
| 26 | Open trace (trace/0.1 as diagram) | API | verify | `load("trace")` exists; WAVE2 Send to Timing feeds it |
| 27 | Edit tab (per-lane form, non-beta) | yes (non-beta) | retired by design | E3.5; do not restore |
| 28 | Keyboard map (`KEYMAP`) incl. A, [ ], F2, Ctrl+Insert | yes | present | same code |
| 29 | Touch grips, sticky name column | yes | present | same code |
| 30 | Project name field | yes | n/a | host project |

Reading: the Workbench has nearly every edit option. Real candidates for TM5: rows 11, 18, 19, 21, 22, 23, 26. Rows 24, 27,
30 stay out by design.

## Source entry consistency (Blake's Feature 4)

CODE1 merged `.code-entry` (shared/shell.css) on the timing source textarea and the SystemVerilog panel. TM5 must not fork it:
any new source control (Upload, Copy, Save, Clear, Format, error line) reuses the shared class and the line-number gutter with the
same font, line height and padding. The test in `tools/shared/test/editorstyle.test.js` is extended, not duplicated. If the SV
entry gains a feature (line numbers, error gutter), timing source gets the same through a shared helper, not a copy. Check
whether the SV and timing source rows of buttons (Use/Upload/Copy/Save/Clear) read the same.

## Steps

Each step is small, one commit, tests run with `quarto run tools/timing/test/run.js` plus the schematic-editor and shared suites
for steps that touch them (checks card).

- **TM5.1 Audit as tests.** DOM-free test that builds `dockShell(B, true, true)` plus `dockSettings(B)` and `pageShell(B)` and lists every `data-do`, `data-strip-do`, `data-look`, `data-size` control in each; asserts the diff equals an explicit "intentionally absent from dock" list. This turns rows 11, 18 to 23 into facts and fails if a later edit drops one. No behaviour change.
- **TM5.2 Source toolbar parity.** Show Use this source, Upload, Copy, Save, Clear in the docked Source view, using the same buttons and `.code-entry` as the page. Test: handlers present, `src-apply` rejects bad text with the same message.
- **TM5.3 Spacer lane.** If row 11 is missing, add "+ Spacer" to the canvas bar (`addSpacer`, one Undo step). Test in `commands.test.js` style: add spacer, undo, export unchanged.
- **TM5.4 Fit and Natural size.** Add Fit and Natural size buttons to the docked canvas bar (or the Size pane); `fit()` already exists, wire `natural`. Test: width after Fit equals the pane width; after Natural equals `naturalSize`.
- **TM5.5 New diagram.** A visible New in the docked Source or canvas bar, with the same confirm as the host's New; calls `clear()`. Test: history gains one step (or clears per host rule; decision D3).
- **TM5.6 Frames and Fit to slide.** Expose "Fit to slide" in the docked Size pane (calls the same helper as the page) and, if D4 is yes, a Frame selector tied to the host's frame list. Test: size equals the Slide region's timing box; host frame change updates the selector.
- **TM5.7 Open trace.** A visible "Open trace..." in the docked Source view loading `trace/0.1` through `load("trace", ...)`; error text unchanged. Test with `test/traces/` fixtures.
- **TM5.8 Docs and consistency.** README stub update (what is docked versus page), `editorstyle.test.js` extended for any new source control, Status cell strings list. Scribe owns the rest.

Eight steps; each independent after TM5.1, so Blake can drop any.

## Tests and scenarios

Unit (DOM-free): TM5.1 shell diff; per-step tests above. Existing 20 timing tests must stay green.
Browser scenarios, to be run by Blake or a runner (no screenshots, DOM and text only):
1. Workbench Timing tab: Source view shows Use/Upload/Copy/Save/Clear; paste bad JSON, message appears, diagram unchanged; paste good, diagram updates, one Undo step.
2. Add spacer; Undo removes it; Export SVG matches the page export for the same source.
3. Fit then Natural: pane scroll and width change as expected at 1280 and 375 px.
4. New: confirm shown; diagram empties; frames and linked schematic untouched.
5. Send to Timing from the simulator (WAVE1B/WAVE2) opens a diagram; Open trace gives the same.
6. Source box in Timing and SystemVerilog tabs: same font, line height, gutter (computed style equal).
7. Page `tools/timing-diagram/` still works unchanged (regression).

## Risks

- Dock space: the canvas bar is already long; it scrolls sideways at 375 px. New buttons go to the Source view or Size pane, not the bar, unless D2 says otherwise.
- Two shells drift. Mitigation: TM5.1 diff test is the guard.
- Undo: host links schematic and timing undo (`onLinkedUndo`). New, spacer and source apply must be single steps and must not break linked undo (FX2/FX3 history rules).
- `betaFeatures` gates several handlers (`src-clear`, `src-upload`); the dock sets it true, but a non-beta dock would break. Keep behaviour in the beta path only.
- Strings are new and unapproved; list them in Status.
- Frames: the host owns frame selection; a second selector can desync. Prefer none (D4).
- The CODE1 browser scenarios are unrun; style claims in step 6 are untested in a browser.

## Decisions for Blake

1. D1 Scope: add only rows 11, 18, 19, 21, 22, 23, 26, or also bring the Edit tab back? Recommend: only the missing rows; Edit tab stays retired (E3.5).
2. D2 Where do Fit, Natural size and New go: canvas bar or Size and Source panes? Recommend: Size and Source panes; the bar is full.
3. D3 Should New be one Undo step or clear history like a load? Recommend: one Undo step, so it is recoverable.
4. D4 Frames selector inside Timing, or only the host's? Recommend: host's only; skip the duplicate (drop part of TM5.6).
5. D5 Source buttons: one shared helper for SV and timing source rows (small refactor in shared), or copy the markup? Recommend: shared helper, in line with CODE1.
6. D6 Strings: approve the new labels (Use this source, Upload source, Copy, Save, Clear, Fit, Natural size, New, + Spacer, Open trace...) or revise. Recommend: approve as the page already uses them.
