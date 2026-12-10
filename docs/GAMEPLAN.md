# Gameplan, 2026-12-10

**Where we are:** the schematic migration (SCH2), interface types and persisted properties (IF2, IF3) and the Engineering Requirement tool (ER1 to ER4: core, UI, exports, page) are merged to `main`. FE1 (Figure Editor `destroy()` leak and the failing `saves` scenario) is on branch `fe1`.

**Next:**
1. FE1 merge once it reports; then the slide-view `slidePart` fix (builder-editor).
2. Blake approves the requirement word list and new strings (ER2, ER3, ER4 batch files); LaTeX caption choice.
3. Specimen entries for the kind card and trait meter (ER3 batch file).
4. Push main after the privacy scan (about 16 commits ahead of origin).
5. Documentation Generator (waits for Blake's documents); ER5 link to Block Diagram.

**Later:** TikZ site-wide, `circuitToFsm`, N1.2, Simulator in the shared TOOLS list, EMB1.11 Canvas test (Blake runs it).

**Known issues:** shared output-actions Export menu shows SVG/PNG items the requirements tool cannot produce. Leftover folders `.worktrees/nb3` and `..-sch2` could not be deleted on Windows; delete by hand. Idle worktrees `ex1a`, `ex1b`, `e2-3b`, `site-render`.
