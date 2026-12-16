# UI strings awaiting approval

**Status: all 36 rows approved as written by Blake, 2026-12-10.** FSM1 and IF1 strings accepted as defaults.

**Update 2026-12-16: Blake approved all UI strings in the tree, including every string added since 2026-12-10.**

Checked by grep in the tree on branch `claude/modest-pascal-p1c5x3`, 2026-12-10. Sources: `docs/batches/EC1.md`, `docs/batches/EMB1.md`, `docs/STEWARD_HANDOFF.md`. Duplicates merged. Strings with `{...}` are built at run time; the literal is shown.

## Block Diagram (tools/block-diagram)

| # | Batch | String (exact text) | Where | Default taken |
|---|-------|---------------------|-------|---------------|
| 1 | EC1.8 | `<Shape> placed.` (Square, Circle, Triangle, Rounded box, Diamond) | tools/block-diagram/src/config.js:99 | none recorded |
| 2 | EC1.8 | `Port removed.` | tools/block-diagram/src/config.js:262 | none recorded |
| 3 | EC1.8 | `Place <Shape>` (place-mode hint) | tools/block-diagram/src/config.js:15 (`STRINGS.place`), used at config.js:251 | none recorded |
| 4 | EC1.8 | `Could not save to this browser.` | tools/block-diagram/src/config.js:278 (same text also in tools/fsm-editor/src/config.js:234 and the shared fallback tools/shared/src/editor/editor.js:141) | none recorded |
| 5 | EC1.8 | `Tool` (bar group label) | tools/block-diagram/src/config.js:106 | none recorded |
| 6 | EC1.8 | `Shapes` (bar group label) | tools/block-diagram/src/config.js:95 | none recorded |
| 7 | EC1.8 | `Edit` (bar group label) | tools/block-diagram/src/config.js:202 | none recorded |
| 8 | EC1.8 | `File` (bar group label) | tools/block-diagram/src/config.js:206 | none recorded |
| 9 | EC1.8 | `Drop the edge on another port.` (now also an error when dropped on the same port) | tools/block-diagram/src/config.js:241 (error), :277 (`connectMiss`) | none recorded |

## Workbench / figure editor (tools/figure-editor)

| # | Batch | String (exact text) | Where | Default taken |
|---|-------|---------------------|-------|---------------|
| 10 | EMB1.5 | `Mode` (selector's accessible name) | tools/figure-editor/src/index.js:151 | none recorded |
| 11 | EMB1.5 | `Combinational` (selector option) | tools/figure-editor/src/domains.js:94 | none recorded |
| 12 | EMB1.5 | `Sequential` (selector option) | tools/figure-editor/src/domains.js:94 | none recorded |
| 13 | EMB1.5 | `Multi-module`, note `later` (selector option, disabled) | tools/figure-editor/src/domains.js:91, :94 | shown disabled ("decision D6") |
| 14 | EMB1.5 | `Switch to Sequential` (offer button) | tools/figure-editor/src/index.js:153 | none recorded |
| 15 | EMB1.6 | `Add an input and an output in the Schematic, or write a function here.` | tools/figure-editor/src/domains.js:126 | none recorded |
| 16 | EMB1.6 | `Add an input and an output in the Schematic to draw the truth table.` | tools/figure-editor/src/domains.js:132 | none recorded |
| 17 | EMB1.6, EMB1.7 | `This circuit stores state. Switch to Sequential to see its state and outputs.` | tools/figure-editor/src/domains.js:127; tools/logic/analyze/src/analyze.js:28 | none recorded |
| 18 | EMB1.6 | `This circuit stores state. See State machine for its next-state and output functions.` (reserved) | tools/figure-editor/src/domains.js:127 | reserved; Sequential shows the functions |
| 19 | EMB1.6, EMB1.7 | `Add a flip-flop in the Schematic to start a state machine.` | tools/figure-editor/src/domains.js:128; tools/logic/analyze/src/analyze.js:36 | none recorded |
| 20 | EMB1.6, EMB1.8 | `This circuit stores state. Switch to Sequential to draw its state table.` | tools/figure-editor/src/domains.js:129; tools/schematic-editor/src/sweep.js:41 | none recorded |
| 21 | EMB1.6 | `This part is drawn in Combinational mode only.` | tools/figure-editor/src/domains.js:130 | none recorded |
| 22 | EMB1.6 | `Add a component in the Schematic to draw the circuit.` | tools/figure-editor/src/domains.js:131 | none recorded |
| 23 | EMB1.6 | `Choose one of the design's outputs to draw its K-map.` | tools/figure-editor/src/domains.js:133 | none recorded |
| 24 | EMB1.8s | `Coming with SPICE simulation.` (Analog stub page) | tools/figure-editor/src/domains.js:150 (`STUB_TEXT`) | none recorded |
| 25 | EMB1.9 | `Get embed code` (button) | tools/figure-editor/src/index.js:170 | none recorded |
| 26 | EMB1.9 | `Embed code` (text box's accessible name) | tools/figure-editor/src/index.js:172 | none recorded |
| 27 | EMB1.9 | `Copied.` (status after the button; `Copied.` also exists at tools/simulator/src/pane.js:28) | tools/figure-editor/src/index.js:182 | none recorded |
| 28 | EMB1.9 | `Copy the text above.` (status when copy fails) | tools/figure-editor/src/index.js:182 | none recorded |
| 29 | EMB1.9 | Snippet title: `<Domain name>, <mode>` (e.g. "Digital Workbench, combinational") | tools/figure-editor/src/domains.js, `embedSnippet()` (built at run time; not a literal) | none recorded |

## Simulator (tools/simulator)

| # | Batch | String (exact text) | Where | Default taken |
|---|-------|---------------------|-------|---------------|
| 30 | EMB1.7 | `Add an input port in the Schematic to drive the circuit.` | tools/simulator/src/modes.js:6 | none recorded |
| 31 | EMB1.7 | `Add a flip-flop or latch in the Schematic to give the circuit stored state.` | tools/simulator/src/modes.js:7 | none recorded |

Note: the EMB1 reference to tools/simulator/src/pane.js:25,30 points at existing strings (Open in the Workbench, Undo, Redo, Start state and similar). No new strings there. Left out.

## Schematic editor (tools/schematic-editor)

| # | Batch | String (exact text) | Where | Default taken |
|---|-------|---------------------|-------|---------------|
| 32 | EMB1.8 | `The circuit can store a level (a flip-flop, a latch or feedback).` (Sequential; clause "so it has no truth table" dropped) | tools/schematic-editor/src/sweep.js:43 | kept (per EMB1.md) |

## Logic analyzer (tools/logic/analyze)

| # | Batch | String (exact text) | Where | Default taken |
|---|-------|---------------------|-------|---------------|
| 33 | EMB1.7 | `This circuit stores state (<element> is a <type>), so it has no truth table.` (Combinational/no-mode form; in a domain mode the clause ", so it has no truth table" is dropped) | tools/logic/analyze/src/analyze.js:24 | clause dropped in domain mode |
| 34 | EMB1.7 | `This circuit stores no state, so it is not a state machine. The Function tab shows its truth table.` | tools/logic/analyze/src/analyze.js:37 | in domain mode, replaced by row 19 |
| 35 | EMB1.7 | `Not combinational: <reason>` ("Not combinational: " prefix; without it when a mode is set) | tools/logic/analyze/src/index.js:40 | prefix dropped in domain mode |

## Shared

| # | Batch | String (exact text) | Where | Default taken |
|---|-------|---------------------|-------|---------------|
| 36 | EMB1.2, EMB1.10 | `Your edits are not kept.` (note in an embed when the browser blocks storage) | tools/shared/src/embed.js:26 | none recorded |

## Gone or unresolved

- Gone (not found in tree): none of rows 1 to 36.
- No batch file: FSM1, IF1, REG1, SCH1 (partial), SL1.1. Their strings are not listed in any repo file. The only pointer is the IF1 hand-back in `docs/STEWARD_HANDOFF.md` (row for IF1, "listed in the hand-back"), which is not in the tree. `docs/STRINGS_TO_APPROVE.md` says "Nothing waiting", which conflicts with `docs/STEWARD_HANDOFF.md` (about 40 strings unapproved).

How Blake answers: reply with row numbers to approve (e.g. "1-9, 14, 17"), or give the new wording as "row N: new text".
