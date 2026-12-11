# Gameplan, 2026-12-11

**Where we are:** `main` pushed, in sync with origin. No agents running. Merged today: SHELL1.1 to 1.4, ER6.1 to 6.7, FSM2.1 to 2.7 (logic only), DG2.1 to 2.2, FX6 to FX8, SP2/SP3. RC4 render check clean before the last four merges.

**Next:**
1. Haiku render check on main (no screenshots).
2. SHELL1.5 onward, FSM2.8 onward (UI on shell), approve new strings from FSM2.6-2.7 and SHELL1.4.
3. DG2.3 after Blake reviews Doc Generator.

**Later:** split `.fe-*` chrome out of schematic-editor/editor.css into editor-shell.css in the next big schematic sweep (Blake, 2026-12-11); 12/10 px label sizes in SHELL1.12; TikZ site-wide; EMB1.11 Canvas test after SHELL1; FSM2.13 repin to model-v0.21.0.

**Known issues:** `saves` browser scenario fails (storage blocked, pre-existing); `sv.test.mjs` fails 6 in circuit-model (yosys missing, pre-existing); leftover idle worktrees.
