# Gameplan (2026-12-16)

**Where we are.** All BUG batches are merged and pushed (2952aa2b): Block Diagram tab works, FSM auto-populates, no "send to" buttons, Digital is now Circuits, Slide is in both Workbench sets. All UI strings approved. Render, SRI, privacy and all test suites pass; nothing checked in a browser yet.

**Next.**
- Your browser look: Block Diagram tab, FSM auto-populate, light/dark slider (fix is a guess), Simulator to Timing.
- REV1 reviewers (code, engineer, security), then SCRIBE1 docs pass (cards-check shows 109 stale notes).

**Later.** DG2, SHELL2, L2, FSM2 leftovers; drop dead `functionOfLine`.

**Known issues.** Slider root cause unconfirmed; agent isolation worktrees fail with a git redirect error (manual worktrees used); simulator has only the digital engine; embed `?theme=` likely does nothing.
