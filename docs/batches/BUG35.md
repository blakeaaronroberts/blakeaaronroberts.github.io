---
title: BUG35
---

# BUG35

Blake, 2026-12-16: "Ok, now everything is in its right place, but they are not all linked anymore. FSM doesn't populate function or schematic editor. We need to bring back the cross-population. Every tool in a workbench is working on the same project and should autopopulate all tabs."

## Plan
1. Audit: matrix of tab x tab (what feeds what today, what should). Write it here.
2. Restore: FSM edits reach the schematic editor and Function Lab; every other missing link, through one shared project model and its change events (no per-tab patches, no "send to" buttons; BUG28 removed those on purpose).
3. Tests per link (tool tests plus a Workbench browser scenario). No screenshots.

Cards: roles/builder-editor/workbench, skills/workbench/host, skills/fsm-editor/editor, skills/shared/tool-interface, skills/shared/project-zip, skills/checks.
Stop and report at 40 turns with the audit matrix and what is left.
