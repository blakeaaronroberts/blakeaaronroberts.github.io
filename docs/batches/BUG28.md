# BUG28: Workbench: FSM auto-populates; no "send to" buttons; "Digital" becomes "Circuits".

Status: approved 2026-12-16 (Blake). Role: builder-editor.
Blake: FSM tab auto-populates from the circuit. No "send to" style buttons anywhere; the suite knows where things go. Rename the Workbench "Digital" label to "Circuits". Decision: no "From schematic" button.
Bundle: BUG13 project ZIP roles for ER and Doc Generator (tools/shared/src/project.js); wbtabs null-tab test fix.
Bundle (Blake, 2026-12-16): the shared shell still ignores the light/dark slider in the top right (BUG21 did not fix it). Reproduce by DOM/CSS tests, find why, fix.
