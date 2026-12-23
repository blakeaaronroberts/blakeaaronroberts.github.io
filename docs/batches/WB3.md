---
title: "Batch WB3"
doc-type: batch
repo: blakeaaronroberts.github.io
---

### WB3: three domain workbenches (digital, analog, system), plan only

Superseded: BUG4 and BUG13 replaced the Digital, Analog and System domains with one Workbench, two tab sets (`WORKBENCHES` in `tools/figure-editor/src/domains.js`) and a Circuits/Systems switch (`workbench.js`). No domain selector or Digital/Analog sub-selector exists now. Current facts: `docs/cards/skills/workbench/host.md`. The text below is the history of the plan.

Status: WB3.8 built on `wb3c` (0b9367e), review stop; not merged, not pushed. Plan: `proposals/wb3-plan.md`. Unapproved strings: listed in the handoff row and the end of the plan.

Blake's request (2026-12-11): three workbenches with placeholders for missing tools; a circuits/systems switch; a digital/analog sub-selector; no Block tab in the digital workbench. Folds EMB1's settled domains.

Depends on: SHELL1.11 (Interface and FSM modules, storage keys per domain). Does not touch `tools/fsm-editor`. SHELL2 not required.

Top decision: D4, the bare Workbench URL opens the remembered domain (default digital) and the all-tabs Workbench goes away. Recommended: yes.

## Build notes (builder-editor, 2026-12-11, autonomous mode)

Decisions taken (Blake: plan defaults for D1 to D8):
- D1 Analog: Schematic real, SPICE and Waveforms placeholders. D2 placeholders reachable. D3 digital symbol pack for Analog.
- D4 bare Workbench page opens the remembered domain (`figure-editor/domain`), default Digital; ?view=blocks or interface means System. An embed with no domain keeps the full tab set, so existing Canvas embeds do not change (my call, not in the plan).
- D5 separate circuits: Digital keeps `figure-editor/`, Analog `figure-editor/analog/`, System `figure-editor/system/`; System copies the old `figure-editor/block-diagram/source` once, deletes nothing.
- D6 System tabs: Requirements (placeholder; tools/requirements not mounted), Block Diagram, Interface, Document (placeholder), Slide. Opens on Block Diagram.
- D7 switch: two radio groups (Circuits/Systems, Digital/Analog) at the start of the tab bar end, one select under 600 px. No ux-designer pass yet.
- D8 started after SHELL1.11.

Done: WB3.1 PLACEHOLDERS/kindOf and four new section keys; WB3.2 `parts.placeholders` drawn by app.js; WB3.3 Analog stub removed; WB3.4 System set; WB3.5 chooseDomain; WB3.6 per-domain storage and remembered domain; WB3.7 domainControl; WB3.9 embeds for Analog and System; WB3.10 stub code removed.
WB3.8 done on branch `wb3c`: `applyProjectIn` reads the project first, writes to the domain it points to, host remounts. Host card updated. Scenario wbprojectdomain unrun.

## Scenario repair (builder-editor, branch `scen-wb`, 2026-12-11)

Browser scenarios that failed after WB3, SHELL1.11 and TM5. Decision per scenario (stale = scenario updated; bug = code fixed):
- wbtabs names: stale. A bare URL is Digital, six tabs (no State machine, Block Diagram). Scenario now expects six.
- wbtabs 375 "selected tab in view": BUG, not fixed (outside my paths). At 375 the buttons in `.fe-tabs-end` (mode select, domain select, More, Embed code, Open in FSM Editor) are 617 px wide and squeeze `.fe-tabs` to 0 px, so no tab is visible. Fix is in `tools/schematic-editor/editor.css`: under 600 px let `.fe-tabs-end` shrink and scroll (`flex: 0 1 auto; min-width: 0; max-width: 50%; overflow-x: auto`). Scenario left failing.
- interface (eight module tabs): stale. Six Digital tabs; scenario now expects 6.
- svsection reg1: stale. Combinational mode says "Switch to Sequential"; the scenario opens `?domain=digital&mode=sequential` to test the read-only state-machine message.
- wbmachine: stale. State machine tab exists only in Sequential: scenario opens `?domain=digital&mode=sequential`; a combinational circuit's tab now says "Add a flip-flop in the Schematic to start a state machine." (EMB1.6 next step).
- wbsplit reload: BUG, fixed in `tools/figure-editor/src/index.js`. With a bare URL the host always passed `view: clampView(...)`, so the editor skipped restoring the saved tab or pair. Now no view is passed unless one was asked for or the domain does not open on the Schematic (System).
- wbrail: stale (WBFX2: the rail holds one pane, so Selection replaces Elements).
- fx1: stale. The scenario opened every pane; with one pane at a time only the last stayed open. It now opens Elements and its logic category, and the wheel check stops moving at the end of the column.
- wbdomain: stale. The Block, Interface and FSM editors set their classes on the section element itself (`.fe-blocksec.bd`, `.fe-ifsec.bd`, `.fe-fsmsec.fsm`), not on a child.
- wbswitch: stale race plus one BUG left. A remount draws the new tabs before its switch controls, so the scenario now waits for the controls. Still failing on "no page errors": switching domain before the Timing section has mounted throws `Cannot read properties of null (reading 'insertAdjacentHTML')` at `app.js` ~2234 (`$(".fe-logic-mode")` after the old editor was destroyed). Fix is a destroyed-guard in `mountTiming` in `tools/schematic-editor/src/app.js` (outside my paths). Scenario left failing.
- projectZip: stale. Opens the FSM tab, which exists only in Sequential (`?domain=digital&mode=sequential`); the status text is searched in every `.fe-status` because the embedded FSM Editor has its own.
- sourceEditor: stale. Site-page mono font is IBM Plex Mono (FONT2); the check accepts it.
- timingEdit dark 375: scenario geometry. Measuring step 6 after step 4 scrolled the lane and moved the drag start onto step 3 (a paint, not a move). Step 4 is now measured last.
- scen-sch (2026-12-12, Blake approved): wbtabs fixed by a 600 px rule on `.fe-tabs-end` in editor.css; wbswitch fixed by a destroyed-guard in `mountTiming`; test `tools/figure-editor/test/scen-sch.test.js`.
