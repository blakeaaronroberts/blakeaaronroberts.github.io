---
title: "Batch BUF1"
doc-type: batch
repo: blakeaaronroberts.github.io
---

### BUF1: Buffer element, derived on the fly

Blake, 2026-12-03: "add in a buffer element symbol on the fly".

The editor derives a non-inverting `buffer` from the pinned pack's `not_gate`
(`tools/schematic-editor/src/buffer.js`): same triangle and pins, bubble removed.
It is in the Logic gates section and is saved as type `buffer`. SystemVerilog
export writes `assign Y = A;`. Simulation waits for circuit-model's `buffer`
(batch CM4) and a re-pin; until then it is drawn only.

Strings: "Buffer".
