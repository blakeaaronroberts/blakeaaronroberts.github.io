# WIRE1: wiring fixes (top-priority bug, Blake, 2026-12-03)

Branch `wire1` (worktree `site-wire1`), not merged. Owned paths only: `tools/schematic-editor`, plus the browser
scenarios in `tools/figure-editor/test/browser/scenarios.js`.

## Cause

Generated and imported circuits (`tools/shared/src/logic/build.js` through `svlayout.js`) give every wire
`route: ["straight", ...]`, even when every leg is horizontal or vertical. The editor treated any wire with a straight
leg as diagonal, so:

- it refused to slide a run;
- moving a part turned the straight legs into slants;
- moving a wire left the corners behind.

The segment drag also never ran the connect pass, and the canvas drew the scenario's "forced" wires with a dashed
accent halo next to the selection and hover halos.

## What changed (status of Blake's five items)

1. **Drag the middle: fixed.**
   - Any wire whose corners are all horizontal or vertical can be slid one run at a time, whatever its `route` says
     (`moveWireSegment`, `hasDiagonal`). The neighbouring runs follow.
   - Diagonal legs are drawn only while the new **D** toggle is on. It is off at the start, and Shift no longer
     draws a diagonal. Alt still gives any angle while D is on.
2. **Nothing comes apart: fixed.**
   - Moving a part, a run or a wire end keeps the wire's own corners (`keepConnected` in `doc.js`).
   - Free ends that sat on a moved wire's free end follow it, so a corner made of two wires stays joined.
3. **Wires stretch: fixed.**
   - The run at the moved end stretches or shrinks along itself, and its far corner slides across with it, so every
     run stays orthogonal.
   - A tee on that run moves across with the run.
4. **T junctions: fixed for the three cases.**
   - A wire ended on a run, a run slid onto an end, and parts moved all give a tee on the run. The nets and lint
     agree.
   - The segment drag now runs the connect pass.
   - No dot is drawn at a tee: the house rule from 9253bdd still holds. See the decision below.
5. **Highlighting: fixed.**
   - One style only (`netHighlight`): a strong halo on the selected wires and a light halo on the rest of the
     selected or hovered net.
   - Nothing is highlighted when nothing is selected or hovered.
   - The forced dashed halo is no longer drawn on the canvas.

The file format is unchanged. Each drag is still one Undo step.

Two existing unit tests were updated for the new behaviour:

- `anchoring.test.js`: the router's corners are now kept.
- `segments.test.js`: the error message now says "diagonal leg".

## Checks

| Check | Result |
|---|---|
| Unit tests: schematic-editor | 443 pass, with 9 new in `test/wire1.test.js` (hand-worked geometry) |
| Other suites | All pass: timing 130, figure-editor 84, shared 175, simulator 60, logic 145, toys 22 |
| `sri.js --check` | Every external script is pinned |
| Render and privacy scan | One render; scan clean (tracked files and `_site`) |
| Browser scenario `wire1` (new) | All pass, in light and dark at 1280 |
| Browser scenario `wires` | All pass; it now checks that Shift draws an orthogonal leg and D a diagonal one |

The new `wire1` scenario covers:

- hover and select highlight the net;
- no forced marks;
- dragging the middle slides the run;
- one Undo;
- a new tee;
- moving a part keeps every end and every run orthogonal;
- Esc clears the highlight.

Screenshots are `wire1-light-1280.png` and `wire1-dark-1280.png` (scenario `--out`).

## New on-screen strings (unapproved)

- Keys row W (changed): "Wire tool: click to add corners; every leg is horizontal or vertical. Click a pin, junction or wire to finish; Enter ends the wire where it is; Backspace removes a corner"
- Keys row D (new): "Diagonal legs on or off (off at the start): while on, the wire tool draws each leg straight at 45-degree steps (Alt for any angle)"
- Status after D: "Diagonal legs on: the wire tool draws straight legs at 45-degree steps (Alt for any angle). D turns them off." and "Diagonal legs off: every leg is horizontal or vertical."
- Wire tool status:
  - "Wire: click a pin, junction, wire or empty grid point to start; legs are horizontal and vertical (D turns diagonal legs on)."
  - The same sentence ending "diagonal legs are on (D turns them off)."
- Wire start status: "Wire: click to add corners (horizontal and vertical; D turns diagonal legs on). Click a pin, junction or wire to finish; click twice or press Enter to end here; Esc cancels."
  - While D is on, the parenthesis reads "diagonal legs on: 45-degree steps, Alt for any angle; D turns them off".

## Decision for Blake

Should a three-way (T) junction draw a solder dot?

- The Steward's 2026-11-29 house rule (9253bdd) draws dots only where four directions meet, so tees have none.
- WIRE1 keeps that rule.

## For the Steward

Generated circuits still write `route: ["straight", ...]`. The fix is on the editor side; changing the generator
(`tools/shared/src/logic/build.js`, `svlayout.js`) is outside the editor card.
