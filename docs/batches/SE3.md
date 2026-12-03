---
title: "Batch SE3"
doc-type: batch
repo: blakeaaronroberts.github.io
---

Moved from docs/STEWARD_HANDOFF.md on 2026-12-03 (handoff slimming). The text below is verbatim from the Batches row. Builders write detail here and keep one line in the row.

### SE3: intent (row, verbatim)

Schematic Editor: a vertical mirror option next to the horizontal one; element labels always stay upright (never rotated or mirrored) when the symbol is rotated or mirrored. Added at Blake's request 2026-12-02

### SE3: status as recorded 2026-12-03 (row, verbatim)

In review on `se1-schematic` (07e2cdf). Vertical mirror needs no format change: it toggles `mirror` and sets rotation to 180 minus r, the same fields the horizontal one uses (tests: every pose, double flip, save and open). Button "Mirror vertically", key V, Keys row. Text drawn inside symbols (D, Q, CLK, mux digits) is counter-turned about each run's centre in a derived copy of the symbol (`src/upright.js`, `pack.drawStem`), so it stays upright in canvas and SVG/PNG export; the editor's own labels, block titles and pin labels were already upright and are tested in all eight poses. New on-screen strings (unapproved): "Mirror vertically", "Mirrored vertically.", Keys row "Mirror the selected parts top to bottom (the same elements)"; the M row now says "left to right". Checks: editor 425, timing 78, figure-editor 49, shared 136, logic 39/17/25/10/19, toys 22; privacy scan and sri clean; one `quarto render`; dark and light browser checks of connections, mirrors and upright text done (screenshots not saved to the repo). Elements the pack does not mark mirrorable (flip-flops) are still refused.

Approved by Blake: 2026-12-02
