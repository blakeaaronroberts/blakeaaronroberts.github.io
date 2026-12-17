# Gameplan (2026-12-17)

**Where we are.** Pushed to main (35528399+), CI green: SCN2 (browser suite 1333 pass), REV1 reviews (reports in ../reviews/site), SCRIBE1 (83 READMEs with mermaid; ARCHITECTURE, SUITE_ARCHITECTURE, HOW_TOs refreshed), SL2d1-2 (image drag/resize, auto-shrink, boxes logic, theme builder dialog), CIFIX1 (boundary test; CI had been red since BUG35b).

**Next.**
- REV2: fix REV1 highs (CR1 Interface reads Workbench requirements, S1 Slides export XSS, S2 MathJax SRI, E1 three suites into CI, E3 one requirements model).
- BUG36 (Machine capital, new arc picks unused input) and BUG37 (FSM auto-layout, no crossings): Proposed.
- Your retest: slider (BUG32), cross-populate (BUG35), the browser look at BUG12-19.

**Later.** SL2d3 (box drag handles, theme builder in left rail); SV1 (held); DG2, SHELL2, L2, FSM2 leftovers; READMEs for tools/shared/src/sim (pinned) and small logic tools' src/test.

**Known issues.** Nothing from SL2d or SL2d2 browser-checked. Image x:/y: alt keywords ignored by plain Marp CLI. Mermaid diagrams in the new READMEs not render-checked. Agent isolation worktrees fail on a path check (use sibling worktrees).
