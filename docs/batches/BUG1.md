# BUG1: timing theme, rail stuck state, shared step count

Status: review. Branch `bug1`. Approved by Blake 2026-12-09.

## Bug 3: one step count
- `model.js`: `drawnSteps`, `charCount`, `stepCount` (period-aware, the drawn count). `setSteps` pads or cuts every lane to the count and drops nodes, arrows, data and calculated steps past the end.
- The end handle (`steps` op), the Edit view's Steps buttons, the grid, the drawing (`draw.js`) and the frames (`steplevels`) all use it.
- Tests: `tools/timing/test/steps.test.js`.
- Known limit: the Edit grid shows wave characters per lane, so a lane with period other than 1 has fewer cells than steps.

## Bug 1: light and dark
- Timing standalone rendered at the first body-class change, before the stylesheet swap, so it drew the old roles. New `tools/timing/src/themewatch.js`: one debounced watch of head, body class, html class and the docked `data-canvas`. Test: `themewatch.test.js`.
- Schematic editor's head observer now also redraws the docked timing pane.
- Scan: no hard-coded colours in my paths (only shadows and `var()` fallbacks).
- For the Steward (outside my paths): `tools/slides/src/app.js` ~121 `copyRoles` watches only the body class, so it has the same stale-roles fault; use the same debounced head watch.

## Bug 2: stuck side controls
Could not reproduce without a browser; fixed by reading the code.
- `rail.js openFor`: coming back to a module opens one document pane only, and unknown keys are dropped; `railShow` records the result so the saved list and the rail agree (the browser's accordion closed panes silently). Test: `railopen.test.js`.
- Resizer: `lostpointercapture` ends a drag (a lost pointer left it following the mouse).
- `pageshow` with `persisted` (Back/Forward cache) redraws the rail from saved state.

## Checks
timing 170, schematic-editor 527, figure-editor 102, shared 232 passed; privacy scan clean.
Not run: browser check (no screenshots allowed). Bug 2 needs Blake's eyes.
