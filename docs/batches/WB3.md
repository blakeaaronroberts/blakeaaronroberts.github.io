---
title: "Batch WB3"
doc-type: batch
repo: blakeaaronroberts.github.io
---

### WB3: three domain workbenches (digital, analog, system), plan only

Status: Plan written, in review (branch `wb3`, not pushed). Plan: `proposals/wb3-plan.md`. No code changed. Steps WB3.0 to WB3.10; starts after SHELL1.11; decisions D1 to D8 wait for Blake. Unapproved strings: listed at the end of the plan.

Blake's request (2026-12-11): three workbenches with placeholders for missing tools; a circuits/systems switch; a digital/analog sub-selector; no Block tab in the digital workbench. Folds EMB1's settled domains.

Depends on: SHELL1.11 (Interface and FSM modules, storage keys per domain). Does not touch `tools/fsm-editor`. SHELL2 not required.

Top decision: D4, the bare Workbench URL opens the remembered domain (default digital) and the all-tabs Workbench goes away. Recommended: yes.
