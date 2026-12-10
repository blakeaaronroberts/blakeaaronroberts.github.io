# Gameplan, 2026-12-10

**Where we are:** merged to `main` and pushed: SCH2 (schematic on editor core, 48 more browser scenarios pass; only `saves` fails, known), FE1, ER1 to ER4, IF2, IF3, DG1 (Documentation Generator: system doc, block doc and JD I presets, autofill, project zip, `.tex` plus figures zip, red TODO for unfilled sections), SP1 (specimen entries), CARDS7 to CARDS9 (cards-check clean, 56 cards).

**Next:**
1. Blake: `quarto render` and browser check of the Doc Generator; approve its strings, the ER strings and word list; LaTeX caption choice.
2. Slide-view `slidePart` fix (builder-slides).
3. Blake supplies per-class outlines and the Block/Interface type documents for the Doc Generator presets; ER5 link to Block Diagram.
4. Doc Generator ER autofill needs the Requirements tool to expose persisted state (page mounts without storage).

**Later:** TikZ site-wide, `circuitToFsm`, N1.2, Simulator in the shared TOOLS list, EMB1.11 Canvas test (Blake runs it), move `rq-*` rules into shared ui.css if another tool needs them.

**Known issues:** `saves` browser scenario fails (storage blocked, pre-existing). Shared Export menu shows SVG/PNG items the requirements tool cannot produce. Leftover folders `.worktrees/nb3` and `..-sch2` could not be deleted on Windows; delete by hand. Idle worktrees `ex1a`, `ex1b`, `e2-3b`, `if3`, `dg1`, `sp1`, `site-render`.
