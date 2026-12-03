---
title: "Batch CW1"
doc-type: batch
repo: blakeaaronroberts.github.io
---

### CW1: Conway's Game of Life wrapping view

Approved by Blake 2026-12-03.

Pan through a larger toroidal Life board without native page scrollbars. Provide
floating directional controls and allow pointer, wheel and keyboard navigation;
keep the board responsive, theme-aware and compatible with the existing embed
protocol.

| Step | What | Source | Status | Note |
|---|---|---|---|---|
| CW1.1 | Add wrapping board state and pan controls; verify desktop/mobile behavior | Blake, 2026-12-03 | In review | Branch `cw1-conway-wrap`; details and checks below |

### Status

In review. The board is twice the visible row and column count, wraps at its
edges, and can be panned by dragging, wheel, arrow keys or the floating
directional pad. Native document scrolling remains disabled. Implementation and
verification are complete; Blake's review is pending for toroidal edge behavior
and the new accessible labels.

### Checks

- `quarto run toys/test/run.js` — 22 passed.
- `quarto run scripts/privacy-scan.js` — clean, including rendered output.
- `quarto run scripts/sri.js --check` — all external scripts pinned.
- `quarto render` — completed.
- Browser checks passed at desktop and mobile widths in light and dark themes.
  At desktop, the screenshot capture crops the right edge; browser layout and
  hit-testing confirm the navigation pad is visible in the full viewport.

### New on-screen strings (unapproved)

- Canvas accessible label: “Game of Life board. Drag or use the arrow keys to
  move around the wrapping grid.”
- Navigation group: “Move around the grid”.
- Button labels and titles: “Move view up”, “Move view left”, “Move view right”,
  “Move view down”.

### Decision for Blake

The visible world now wraps toroidally, including Life neighbor checks at the
board edges; confirm this edge behavior when trying the batch.
