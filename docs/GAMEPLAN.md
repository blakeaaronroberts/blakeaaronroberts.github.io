# Gameplan (2026-12-17)

**Where we are.** Pushed to main (5375f445), CI green: BUG36/37 (State Machine label, new arc picks unused input, crossing-free layout on arc add), REV2 (CR1, S1, S2, E1 done; E3 partial), SL2d3/3b (box handles, Theme pane), INFOHUB DEMO3 live at /infohub/ (64/64 files match). No agents running.

**Next.**
- E3 remainder: fold logic-core v1 reader and doc-generator classify into the shared requirements model (builder-logic, builder-editor).
- Move "Add theme" into the Slides Theme pane; wire the 5 scripts/test suites into CI.
- Your retest: slider (BUG32), cross-populate (BUG35), browser look at BUG12-19, BUG36/37, Slides handles and Theme pane.

**Later.** SV1 (held); DG2, SHELL2, L2, FSM2 leftovers; READMEs for tools/shared/src/sim and small logic tools.

**Known issues.** Nothing from SL2d/SL2d3 browser-checked; the new Slides browser scenario never run. Untangle runs on arc add only. Image x:/y: alt keywords ignored by plain Marp CLI. Mermaid in READMEs not render-checked. Agent isolation worktrees fail (git redirect); use manual worktrees. Stale worktree agent-ad3781d81cab68191 in .claude/worktrees. scripts/README.md line 65 and a copy-infohub.js comment still say DEMO2/old CI.
