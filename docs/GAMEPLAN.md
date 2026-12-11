# Gameplan, 2026-12-11

**Where we are:** `main` at local HEAD, 23 commits ahead of origin (pushed through 373c7ba; scan clean then). No agents running. Merged since: SHELL1.1 to 1.3 (shared shell; Block, Interface, FSM mount in it), ER6.1 to 6.5 (v2 model, checker with 29148:2018 names, exports, new view), FSM2.1 to 2.5 (logic: options, tables, equations, SV, per-state don't-care), DG2.1 to 2.2 (outline edit logic), fsm/0.2 in circuit-model (tag model-v0.21.0, not pushed; site repin waits for FSM2.13).

**Next:**
1. Render check (Haiku, no screenshots) on main: ER page and the three shell editors; Blake approves strings (ER6, SHELL1, FSM2, DG).
2. SHELL1.4 onward (symbols, block/interface/FSM on shell), FSM2.6 (timing, worked steps), FSM2.7 (circuit), ER6.6 to 6.7 (hide SVG/PNG, delete flaws.js).
3. DG2.3 UI after Blake reviews Doc Generator (DG1).
4. Push main after privacy scan.

**Later:** split `.fe-*` chrome out of schematic-editor/editor.css into editor-shell.css in the next big schematic sweep (Blake, 2026-12-11); 12/10 px label sizes in SHELL1.12; TikZ site-wide; EMB1.11 Canvas test after SHELL1; FSM2.13 repin to model-v0.21.0.

**Known issues:** `saves` browser scenario fails (storage blocked, pre-existing); `sv.test.mjs` fails 6 in circuit-model (yosys missing, pre-existing); leftover idle worktrees.
