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
| CW1.3 | Place the discovery notice at the bottom right and give directional arrows translucent trapezoid backings | Blake, 2026-12-03 | Complete | Blake requested deployment; no new on-screen strings |
| CW1.4 | Move the discovery notice below the upper-left controls, navigate to a highlighted match, replace arrow text with graphics and double the world dimensions | Blake, 2026-12-03 | In review | Branch `cw1-world-expansion`; new and corrected strings unapproved |

### Status

The board is four times the visible row and column count, wraps at its
edges, and can be panned by dragging, wheel, arrow keys or the floating
directional pad. Native document scrolling remains disabled. Blake's review is
pending for toroidal edge behavior and the new accessible labels.
The unboxed directional arrows are at the upper right; holding them pans
continuously, while taps animate a short movement. Canvas arrow keys, dragging
and wheel input also move the view at fractional-cell resolution.
CW1.4 moves discoveries below the upper-left controls and uses non-selectable
arrow graphics on the D-pad. Selecting a discovery pauses the simulation and
centers and outlines a current match of that type, or its last-seen location if
no current match exists. Matches are not tracked individuals. The notice offers
Resume when it paused the simulation. The Info dialog describes wrapping edges.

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
- CW1.3 extends those checks to directional backing shapes, notice placement and
  status-panel separation, including a 320-pixel viewport.
- CW1.4 checks notice placement and navigation, mobile tap behavior and the
  four-viewport wrap distance in both axes. It also checks keyboard pause/resume,
  resizing during navigation, reset, and current-match highlighting.

### New on-screen strings (unapproved)

- Canvas accessible label: “Game of Life board. Drag or use the arrow keys to
  move around the wrapping grid.”
- Navigation group: “Move around the grid”.
- Button labels and titles: “Move view up”, “Move view left”, “Move view right”,
  “Move view down”.
- Info dialog correction: “Here, the grid is finite and wraps: cells at opposite
  edges are neighbors.”
- Discovery action: “Show on board” and “Resume”; after activation: “current
  match, generation”, “last seen in generation”, or “last-seen location
  unavailable after resize”.

### Decision for Blake

The visible world now wraps toroidally, including Life neighbor checks at the
board edges; confirm this edge behavior when trying the batch.
