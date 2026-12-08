# TM3: half and quarter cycle changes in the Timing Diagram

## Blake's request (2026-12-08, added during TM2)

> Also make it so i can make signals values change for half and quarter cycles.

Starts after TM2 is merged (same files). Deploy without review, as for TM2.

> Make sure waveDROM supports quarter cycles. It might only do half cycles. I want full wavedrom compatiblity, remember.

## Steward check (2026-12-08, WaveDrom source `lib/parse-wave-lane.js`, `gen-brick.js`, trunk; not yet rendered)

- WaveDrom draws in half-cycle bricks per `hscale` unit. Each wave character is `2 * period * hscale` bricks.
- Half cycles: signal `period: 0.5`. Quarter cycles: `period: 0.25` needs `config.hscale` of at least 2 (4 for clean transitions).
- Saved source must render the same in WaveDrom itself (test against the pinned 3.7.0), so use only standard keys (`period`, `phase`, `hscale`), never a private extension.
- WaveDrom's `<...>` sub-cycle syntax must load and draw correctly too, or be reported.
