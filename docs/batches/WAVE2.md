# WAVE2: native waveform viewer in the simulator pane

Status: built on branch `wave2`, in review. Surfer code removed (surfer.js, its test, pane hooks); vcd.js kept, unused.

## What
- `tools/simulator/src/wave.js` (pure): default signals, selection (show/hide, reorder), bit and bus lanes, zoom/pan, step to instant, SVG. Tests `test/wave.test.js`.
- Pane: waveform section below the transport; click moves the step cursor; cursor follows Step/Play; Export SVG/PNG through the shared actions.
- Send to Timing: awaits the host; success text only if no throw and not `false`. Test `test/sendtiming.test.js`.

## Skipped
- Drag-to-reorder: up/down buttons instead (keyboard friendly). Wheel zoom: buttons only. `.code-entry` not used (no text entry here).
- Host: `tools/schematic-editor/src/sendtiming.js` swallows errors into its own status and resolves normally, so the pane still prints "Sent to Timing." after a host failure. Host should `return false` on its error paths (outside tools/simulator).

## New strings (unapproved)
Waveforms, Zoom in, Zoom out, Fit, Pan left, Pan right, Move up, Move down, Signals, No signals shown.

## Messages
- builder-sim: done, see above.

Strings approved by Blake 2026-12-11 (in chat, via merge approval).
