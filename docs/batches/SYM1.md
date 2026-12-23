---
title: "Batch SYM1"
doc-type: batch
repo: blakeaaronroberts.github.io
---

### SYM1: intent

Symbol pack covers every part in Blake's restored fluorescent lamp schematic (LAMP-001-SCH Rev C) and the symbols are live on the site (Blake, 2026-12-22).

### SYM1: decisions (Blake, 2026-12-22)

- Fluorescent tube: both versions: 4-pin as drawn (rounded envelope, two zigzag filaments, dashed centre line, label parameter e.g. F15T8) and 2-pin simplified.
- Iron-core inductor: a variant of `inductor` (double core line), not a separate symbol.
- Ganged switch: a dashed mechanical-link annotation that joins any two switches.
- AC1/AC2: new `terminal_open` (open circle, one pin).
- Verify `switch` (S1A, maintained) and `push_button` (S1B, momentary, normally open) fit the drawing.
- Model opus, effort low (Blake's explicit yes).

### SYM1: status 2026-12-22

Model side merged in circuit-model (b83214c) and tagged symbols-v0.6.0 locally, not pushed (Blake approved merge and tag). Shapes still draft. Editor side next: copy pack with scripts/copy-symbol-pack.js, dashed mechanical-link annotation, palette check.

### SYM2: intent (proposed)

Toolbox registry needs entries for terminal_open, fluorescent_tube, fluorescent_tube_2pin and inductor--core-iron before its next export, or the export drops them (Blake approved tracking, 2026-12-22).
