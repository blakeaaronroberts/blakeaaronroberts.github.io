---
title: "Batch SE1"
doc-type: batch
repo: blakeaaronroberts.github.io
---

Moved from docs/STEWARD_HANDOFF.md on 2026-12-03 (handoff slimming). The text below is verbatim from the Batches row. Builders write detail here and keep one line in the row.

### SE1: intent (row, verbatim)

Schematic Editor connections: ports, element pins and wire ends connect when they touch; wires follow when a port or element is moved; a four-way crossing does not connect

### SE1: status as recorded 2026-12-03 (row, verbatim)

In review on `se1-schematic` (5fb3949). `src/connect.js`: a wire free end on a pin, port or junction is anchored (follows when it moves); on another wire's run it taps it (T junction); a tap that makes a four-way is created unconnected (solder-dot state), so a crossing does not join by itself. A port or element placed or moved with a pin on a wire run is tapped onto it (editor data `port_taps`, new `pin_taps`, no format change); moved off, released. Wired into place, port, wire, move, arrow keys, rotate, mirror, paste, wire-end drag; each is one Undo step. Pin-to-pin and pin-to-port at one point were already one net; same-name ports unchanged. Tests first for each rule (connect.test.js). Not done: free end to free end is connected but not anchored; paste of pin taps.

Approved by Blake: 2026-12-02
