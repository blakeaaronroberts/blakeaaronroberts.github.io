# E3 plan: the Timing Diagram as a WYSIWYG editor

Plan only, no code. Written against `main` 1dde927 (branch `e3-plan`). Read from: `tools/timing/` (src and tests),
`tools/timing-diagram/index.qmd`, `tools/simulator/src/history.js`, `tools/shared/src/sim/simulate.mjs` (`trace/0.1`),
`docs/vision/_core.md`, `docs/vision/editor.md`, `docs/skills/workbench-ui.md`. Everything here is a draft.

## Why it is hard today

Editing happens away from the drawing (a step grid, a 22-brush palette, per-row number fields, `window.prompt` for data
labels, arrows from drop-downs after placing node letters by hand); the drawing is a separate read-only tab; there is
no undo. The look panel writes literal hex colours, against the roles rule (`resetTimingLook` already drops them on
load). Seam: `drawTiming` already returns `geometry` (`x0`, `stepW`, `laneH`, `top`), so the drawing can be hit-tested.

## What the user does

The drawn diagram becomes the editor (one canvas). A context strip above it shows only what the selection needs.
Source and the beta Truth table tabs stay.

| Gesture (pointer / touch) | Keyboard | Effect (each is one Undo step) |
|---|---|---|
| Click or tap the upper half of a step / lower half | `1` / `0` on the focused step | Set high / low (decision 1) |
| Drag along a lane | Shift+arrow to extend, then a level key | Paint that level over the steps passed |
| Drag a transition sideways | `[` / `]` move the focused transition | Move the change to another step boundary (snaps) |
| Context strip, or keys | `x` `z` `=` `h` `l` `u` `d` `3`-`9` `p` `n` `.` `\|` | Every WaveDrom character stays reachable |
| Double-click a data segment | Enter | Type its label in place (inline field, MathJax as now) |
| Double-click a name | F2 | Rename in place; Enter keeps, Escape cancels |
| Drag a name's grip up or down | Alt+Up / Alt+Down | Reorder lanes |
| Alt-drag (touch: Arrow, then drag) from a step to a step on another lane | `a` on a step, move, Enter | Draw an arrow; node letters are assigned for you |
| Click an arrow, then the strip | Tab to it, Enter | Shape (straight, curved, square), heads, label in place |
| Drag the end handle / ruler | Ctrl+Insert / Ctrl+Delete at the focus | Add or remove steps (at the end, or inserted) |
| Shift-drag a lane's wave | Shift+Alt+Left/Right | Delay, snapped to 0.05 step (also a field in the strip) |
| Long-press or right-click | Shift+F10 | Opens the context strip for the target (no browser menu) |
| Undo / Redo buttons | Ctrl+Z / Ctrl+Y and Ctrl+Shift+Z | Undo and redo; Escape cancels a drag or a field |

Keyboard: the canvas is one `role="grid"` (lanes are rows, steps cells) with roving focus; Ctrl+arrows jump to the
next transition; each cell is named ("D, step 4, high, held"); results go to the status line (`aria-live`). Selection
is a hairline `--role-accent` outline plus a dashed inset, so colour is never the only carrier. At 375 px: sticky name
column, the wave scrolls sideways, steps at least 32 px, one-finger pan scrolls, a tap sets, and drags start only from a
transition's or the end handle's grip (44 px hit area). Exports are unchanged: the editing layer is an overlay that
never enters `drawTiming`'s SVG.

## Data model

The file format stays WaveDrom JSON (`wavedrom`); no key is added or renamed, so every saved diagram loads and
WaveDrom still reads ours. New edits are pure functions in `model.js` that rewrite wave strings: `paintRange`,
`moveTransition`, `insertSteps`, `deleteSteps`, `renameSignal`, `setDataLabel`, `connect` (reuses a node letter
already on that step, else `nextLetter`; the 52-letter limit stays and is reported), and `transitionsOf` for hit
testing. Paint writes compact waves (`1...` not `1111`) so an unchanged diagram saves byte-identical (tested on every
fixture). The hex colour keys: no pickers any more, colours come from `--fig-*` roles (data 3 to 9 already map to
roles); old keys are ignored on load, as today, and dropped on save (decision 3). Hand edits clear `calculated` on the
cells they touch, as `setCell` does now.

## Module boundaries

| File | Kind | Job |
|---|---|---|
| `model.js` | DOM-free | The data and every edit (grows the functions above) |
| `draw.js` | DOM-free | SVG as now; `geometry` gains per-lane `y` and each step's `x` after period, phase and delay |
| `hit.js` (new) | DOM-free | Point and geometry to a target: cell (with upper or lower half), transition, name, data, arrow, ruler, end |
| `commands.js` (new) | DOM-free | Intent `{op, args}` to the next value; the key map as a table; one intent is one history entry |
| `canvas.js` (new) | DOM | Overlay, pointer and key handlers, inline fields, selection; emits intents, never edits the value |
| `history.js` | DOM-free | Undo and redo of whole values (the SIM1.4 pattern); `load()` clears it (decision 4: where it lives) |
| `trace.js` (E3.6) | DOM-free | `fromTrace(trace, options)` to a WaveDrom value |
| `shell.js`, `app.js`, `timing.css` | DOM | Lose the Edit tab, brushes and look forms; gain the strip; roles only |

`index.js` keeps interface 1: `load`/`save` `wavedrom`, the same events and commands, so the Figure Editor dock and the
Workbench need no change. Trace seam: the canvas renders only from a WaveDrom value and never asks where it came from,
so E3.6 adds `"trace/0.1"` to `meta.reads` and a `load` branch that calls `fromTrace` (one character per trace step from
`steps[].values`, `X`/`Z` to `x`/`z`, repeats to `.`, `steps[].label` to the head). An export button in the simulator is
a builder-sim batch that calls this `load`; nothing here imports simulator code.

## Batches (each one builder session, tests first)

| Step | Scope | Tests | Stop |
|---|---|---|---|
| E3.1 | Model functions, `transitionsOf`, per-lane geometry in `draw.js`, `hit.js`, `commands.js`, `history.js`; no UI change | Unit tests for each function; save-identical round trip on every fixture; hit tests at hscale 1 and 2, slant 0 and 5, period 2, delay 0.5 | Review |
| E3.2 | Canvas overlay: click and paint levels, keyboard grid, Undo and Redo (buttons and keys), status messages; behind `betaFeatures`, old Edit tab kept | Command and key-map tests; a CDP browser test (click, paint, undo) | Blake tries it |
| E3.3 | In-place text (names, data labels), add signal (circuit node chips move to a "+ Signal" menu), reorder, remove, the context strip for lane options | Rename and label round trips; strip markup tests | Review |
| E3.4 | Transition drag, ruler and end handle (insert and remove steps), arrows by drag, arrow select, shape and label | Model tests for move and connect; browser drag tests | Review |
| E3.5 | 375 px layout and touch, accessibility pass, docked layout in the Figure Editor, retire the Edit tab (decision 2), README | Shell tests; light and dark at 1280 and 375 px; keyboard-only walk-through | Blake approves strings |
| E3.6 | Stretch: `trace.js`, `load("trace/0.1")` | Fixture traces from `tools/simulator/examples/` to expected waves | Review |

## Unapproved UI strings

Undo, Redo, + Signal, Add step, Remove step, Clock, Period, Phase, Group, Delay, Hide wave, Hide name, Arrow, Straight,
Curved, Square, Label; status lines "Set D to 1 at step 4.", "Moved the change on D to step 5.", "Painted D low over
steps 2 to 5.", "Nothing to undo.", "Nothing to redo.", "No node letters left (52 in use)."; cell names "D, step 4,
high" and "held"; the canvas name "Timing diagram editor"; the hint "Click a step to set it, drag a change to move it,
double-click to type."

## Risks

- Hit-testing drifting from the drawing (period, phase, delay, hscale, slant): `draw.js` computes positions once for both.
- Typeset names widen the name column after the first draw: geometry is re-read then and frozen during a drag.
- Touch: drag against scroll, long-press against iOS text selection; the 32 px step minimum applies on screen only.
- Docked in the Figure Editor, Ctrl+Z must reach only the focused pane; each pane keeps its own history.
- E2 plans shared controls (`tools/shared/ui.css`); the strip adopts them if E2 lands first, else moves later.

## Decisions for Blake

1. Click sets the level by position (upper half high, lower half low; keys for X, Z, data), or click cycles 0, 1, X,
   Z, data as today? Recommended: by position.
2. Retire the step-grid Edit tab after E3.5, or keep it as a "Grid" view? Recommended: retire; Source stays.
3. Drop the literal colour pickers and the hex keys on save, so the diagram uses roles only? Recommended: yes.
4. Undo history in a new shared `tools/shared/src/history.js` (the simulator could adopt it in its own batch), or a
   copy inside `tools/timing/`? Recommended: shared.
5. Is E3.6 (trace import, one character per trace step, word buses as per-bit lanes for now) in scope for E3, or wait
   for the simulator's export batch?

## Blake's decisions (2026-12-03)

1. Click: left click cycles levels; right click opens a menu to pick any level.
2. The step-grid Edit tab is retired once the canvas is done (E3.5).
3. Literal colour pickers and hex colour keys are dropped (theme roles only).
4. History is a shared module, `tools/shared/src/history.js`.
5. E3.6 (simulator trace import) is a later stretch batch.
