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
| CW1.1 | Add wrapping board state and pan controls; verify desktop/mobile behavior | Blake, 2026-12-03 | Merged | Toroidal edge behavior and labels remain for Blake's review |
| CW1.2 | Move the transparent controls to the top right; make panning smooth and continuous on hold | Blake, 2026-12-03 | Complete | Branch `cw1-smooth-pan`; Blake requested deployment without another approval |

### Status

The board is twice the visible row and column count, wraps at its
edges, and can be panned by dragging, wheel, arrow keys or the floating
directional pad. Native document scrolling remains disabled. Blake's review is
pending for toroidal edge behavior and the new accessible labels.
The unboxed directional arrows are at the upper right; holding them pans
continuously, while taps animate a short movement. Canvas arrow keys, dragging
and wheel input also move the view at fractional-cell resolution.

### Checks

- `quarto run toys/test/run.js` — 22 passed.
- `quarto run scripts/privacy-scan.js` — clean, including rendered output.
- `quarto run scripts/sri.js --check` — all external scripts pinned.
- `quarto render` — completed.
- Browser checks passed at desktop and mobile widths in light and dark themes.
  At desktop, the screenshot capture crops the right edge; browser layout and
  hit-testing confirm the navigation pad is visible in the full viewport.
- CW1.2: `quarto run toys/test/conway-browser.js` checks the actual rendered
  page at 1280 and 375 pixels in both themes, including hold, release, tap,
  keyboard, drag, wheel, control layout and hidden page scrollbars.

### New on-screen strings (unapproved)

- Canvas accessible label: “Game of Life board. Drag or use the arrow keys to
  move around the wrapping grid.”
- Navigation group: “Move around the grid”.
- Button labels and titles: “Move view up”, “Move view left”, “Move view right”,
  “Move view down”.

### Decision for Blake

The visible world now wraps toroidally, including Life neighbor checks at the
board edges; confirm this edge behavior when trying the batch.
