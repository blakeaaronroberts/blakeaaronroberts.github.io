---
title: BUG35
---

# BUG35

Blake, 2026-12-16: "Ok, now everything is in its right place, but they are not all linked anymore. FSM doesn't populate function or schematic editor. We need to bring back the cross-population. Every tool in a workbench is working on the same project and should autopopulate all tabs."

## Plan
1. Audit: matrix of tab x tab (what feeds what today, what should). Write it here.
2. Restore: FSM edits reach the schematic editor and Function Lab; every other missing link, through one shared project model and its change events (no per-tab patches, no "send to" buttons; BUG28 removed those on purpose).
3. Tests per link (tool tests plus a Workbench browser scenario). No screenshots.

Cards: roles/builder-editor/workbench, skills/workbench/host, skills/fsm-editor/editor, skills/shared/tool-interface, skills/shared/project-zip, skills/checks.
Stop and report at 40 turns with the audit matrix and what is left.

## Audit matrix (builder, 2026-12-16)
Shared model = the Workbench circuit (`app.js` doc) plus its change flow (`commit`/`load` -> `followFunction`). Rows feed columns.

| from \ to | Schematic | Timing | Sim | Function Lab | FSM | SV | Slide | Blocks/Interface | Req / Doc gen |
|---|---|---|---|---|---|---|---|---|---|
| Schematic | - | OK (frames, `populateFromTiming`/setCircuit) | OK (150 ms push) | OK (refresh; written function kept) | OK (`fsmFollow`, circuit read as machine) | OK (refresh) | on tab show only (`feed`) | none (separate model) | none |
| Timing | OK (frames) | - | n/a | n/a | n/a | n/a | on tab show | n/a | n/a |
| Sim | n/a | OK (trace, debounced) | - | n/a | n/a | n/a | n/a | n/a | n/a |
| Function Lab | OK (Build, one undo step) | via circuit | via circuit | - | via circuit | via circuit | via circuit | n/a | n/a |
| FSM | **BROKEN -> FIXED** (`pushFsm`) | via circuit | via circuit | **BROKEN -> FIXED** via circuit | - | via circuit | via circuit | n/a | n/a |
| SV | OK (import `replaceCircuit`) | via circuit | via circuit | via circuit | via circuit | - | via circuit | n/a | n/a |
| Blocks <-> Interface | n/a | n/a | n/a | n/a | n/a | n/a | n/a | OK (`relay`) | n/a |

Cause: BUG28b made FSM follow the circuit (one way) and removed the buttons; nothing took a machine edit back to the circuit, and a machine edit also stopped the circuit following.

Fix (BUG35): `app.js` `pushFsm()`: on an FSM change (not a load) the machine is built into a circuit through `parts.fsm.toCircuit` (`tofsm.js` `circuitOfFsmText`) and replaces the circuit as one undo step (id, title, style, slide kept; a written function is dropped, the circuit is followed). Function, SV, Sim, Timing and Slide follow through the existing circuit change flow. `fsmFollow.pushed()` marks the circuit's own reading as shown (no echo). A machine that cannot be built (incomplete, JK/T/SR, async reset...) leaves the circuit alone and stops circuit->FSM overwriting until a build works.

Left (not fixed, listed): Slide gets the circuit only when its tab is shown (stale if left open in a split); Requirements and Doc Generator have no live link to the circuit; Timing<->Function and Sim have no direct links, only via the circuit.

Tests: `tools/schematic-editor/test/fsmfollow.test.js` (pushed, no echo, unbuildable stays edited), `tools/figure-editor/test/tofsm.test.js` (circuitOfFsmText, round trip), browser scenario `fsmlink` (`quarto run tools/figure-editor/test/browser/check.js fsmlink`): FSM edit -> 2 flip-flops in the circuit -> Function Lab shows the machine's functions. Suites: schematic-editor 576 ok, figure-editor 166 ok.

## BUG35b (approved by Blake 2026-12-16)
Three open links from the audit above: (1) Slide follows the circuit live, not only when its tab is shown; (2) Requirements and Doc Generator follow the shared project; (3) unbuildable FSMs (incomplete, JK/T/SR, async reset): extend the builder or show a notice, whichever the audit favours.

BUG35b result (builder, 2026-12-16):
1. Slide: `app.js` `feedModule(key)`; `followFunction` re-feeds every mounted module with `feed` after each circuit change (shown or not).
2. Doc Generator: it read bare storage keys, so in the Workbench it saw nothing. `modules.js` `mountDocgen` reads the host-prefixed keys (`prefixedStorage`) and exposes `follow()`; module specs carry `follows: [requirements, interface, blocks]`; the host calls `follow` (1 s after the source's change, after its 800 ms autosave) and the tool refreshes only when a source really changed. Requirements has no input from the project (it is a source), so it needs no follow; project open already loads it (BUG18d).
3. Unbuildable machines: builder not extended (no JK/T/SR symbols, async reset would need new parts). `pushFsm` leaves the circuit alone and shows `The circuit is unchanged: <reason>` in the FSM tab (`.fe-fsm-note`, `unbuiltNote`), cleared on the next successful build.
Tests: hosted.test.js (2 new), fsmfollow.test.js, tofsm.test.js; schematic-editor 577 ok, figure-editor 169 ok. Browser `fsmlink` gained a JK step; not run (needs a rendered `_site`; render once, then `quarto run tools/figure-editor/test/browser/check.js fsmlink`).
