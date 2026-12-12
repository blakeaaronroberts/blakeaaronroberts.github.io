---
title: "Batch WB3"
doc-type: batch
repo: blakeaaronroberts.github.io
---

### WB3: three domain workbenches (digital, analog, system), plan only

Status: Built WB3.0 to WB3.10 on branch `wb3b`, review stop; not merged, not pushed. Plan: `proposals/wb3-plan.md`. Unapproved strings: listed in the handoff row and the end of the plan.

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
Skipped: WB3.8 auto-switch of domain on Open project (pure `domainForProject` and tests only; the ZIP already holds the domain's own parts through its storage prefix). Card `skills/workbench/host` not updated (outside my paths). Scenarios wbdomain, wbplaceholder, wbswitch unrun.
