# TM5: Workbench timing editor gets the legacy edit options

Status: plan written, awaiting Blake's go. Plan: [proposals/tm5-plan.md](../../proposals/tm5-plan.md). Branch tm5 (worktree
`blakeaaronroberts.github.io-tm5`). Owner: builder-editor. Needs: skills/timing/diagram, skills/workbench/host, skills/checks.

## Goal

The Workbench timing editor offers the edit options of the standalone Timing Diagram. Source entry stays consistent with the
SystemVerilog entry (`.code-entry`, CODE1). One copy of the code; only the dock shell changes.

## Steps

TM5.1 audit as a DOM-free diff test. TM5.2 source toolbar parity. TM5.3 spacer lane. TM5.4 Fit and Natural size. TM5.5 New.
TM5.6 Fit to slide (and frames, if wanted). TM5.7 Open trace. TM5.8 README stub, editorstyle test, Status strings.

## Decisions (defaults in the plan)

D1 scope (missing rows only); D2 placement (Size and Source panes); D3 New is one Undo step; D4 no second frame selector;
D5 shared source-button helper; D6 approve new strings.

## Done when

Every step's test passes (`quarto run tools/timing/test/run.js`, schematic-editor and shared suites), the page
`tools/timing-diagram/` is unchanged, browser scenarios 1 to 7 in the plan are run by Blake, and strings are approved.

## Messages

2026-12-31 builder-editor (redo): Ctrl+Y from an empty timing diagram fixed on branch redo. timing 223, figure-editor 188, shared 613, schematic-editor 676 pass; full headless suite passes (1322 checks); checks 47, 48, 100-106 pass. No other real failures. No new strings. Decide: merge redo?

2026-12-31 builder-editor (scen): the 17 old headless failures pass (fx1, timingCanvas, timingRenameUndo). No product bug: scenarios predated Use this source as one Undo step (ab0fcd1b) and the right-docked pane (BUG53, WBFX2). timing 221, figure-editor 188, shared 613; checks 47, 48, 100-106 pass. Noted, not fixed: Ctrl+Y does nothing once the timing diagram is empty (hidden grid); Redo button works. Decide: fix that key?

2026-12-31 builder-editor (tmchk): checks 100-106 pass, 47, 48, 70, 71 pass; timing 221, shared 609. Fixed: dock Use this source was not undoable. At 375 px the Workbench has no rail, so no Size pane (Fit, Natural, Fit to slide): shell, not fixed. Unrun: scenario 2 export match, scenario 5 simulator Send to Timing. Decide: should phones reach the Timing Size pane?

2026-12-11 builder-editor: TM5.1-8 built on tm5. Audit found Source row, Fit and Natural already in the dock; added + Spacer (canvas bar), New and Open trace (Source view), Fit to slide (Size pane), shared source-buttons helper. Fixed double handling of add-spacer in app.js. D4 dropped (no frame selector). Browser scenarios unrun.
