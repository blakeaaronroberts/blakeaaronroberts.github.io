# Gameplan, 2026-12-11

**Where we are:** `main` pushed (cd68406 plus this commit). No agents running. Merged today: SHELL1.1 to 1.6 (export window, shared symbols module), ER6.1 to 6.7, FSM2.1 to 2.7 (logic only), DG2.1 to 2.2, FX6 to FX8, EFF1 workflow scripts. No render check since SHELL1.5-1.6.

**Next:**
1. Haiku render check on main (no screenshots); approve new strings from ER6, FSM2.6-2.7, SHELL1.4, SHELL1.5.
2. SHELL1.7 (Block Diagram on symbols, format 0.2) and slide-frame title band (Blake: add it); FSM2.8 onward (UI on shell).
3. DG2.3 after Blake reviews Doc Generator.

**Later:** split `.fe-*` chrome out of schematic-editor/editor.css into editor-shell.css in the next big schematic sweep; 12/10 px label sizes in SHELL1.12; TikZ site-wide; EMB1.11 Canvas test after SHELL1; FSM2.13 repin to model-v0.21.0.

**Known issues:** `saves` browser scenario fails (storage blocked, pre-existing); `sv.test.mjs` fails 6 in circuit-model (yosys missing); browser scenarios bdexport, exportwin, bdedit, fsmedit not run; leftover idle worktrees (ex1a, ex1b dirty; e2-3b unmerged).
