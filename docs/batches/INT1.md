# INT1: Function section brick, and a circuit built from a function

Top priority from Blake (2026-12-03). Branch `int1`, worktree `site-int1`. Builder: builder-editor.

## Status (2026-12-03)

In review on `int1` (bc617d5), not merged.

**Root cause.** WB1.1 (fdef852) set `tabs.hidden = body.hidden = !shownList` in
`tools/figure-editor/src/function.js`. A circuit with no function (an empty figure, a
sequential circuit, or any part the Analyzer does not model: mux, decoder, adder, ROM,
tristate, block) hid every view and disabled Build. No console errors and no freeze: the
section opened to one line of text with nothing to type in, so no function could be written
and no circuit built. Reproduced in headless Chrome on an empty figure, `counter_4bit`,
`d_latch_transparent`, `mux_4to1_enable`, `cla-chevron` and six other examples.

**Fix.** The views always show. With no function from the circuit and none written they
hold a starter table (`STARTER`: F of A, B, all 0); the state line still says why the
circuit has no function. Writing a function there (rows, or "From expressions") is then
the written function, and Build replaces the circuit.

**Build circuit from function.**
- A select beside Build picks the gates: AND-OR from the minimal sum of products
  (default), NAND only (2-input NANDs, NAND-NAND for two-level forms), OR-AND from the
  minimal product of sums. `buildCircuit(list, { style })` in `tools/shared/src/logic/build.js`;
  AND-OR and OR-AND use the pinned model's `toCircuit`, NAND only is built in build.js.
- One Undo step per build (the host's `replaceCircuit`); building twice replaces the
  circuit, so no part is doubled.
- Build uses the function written last (`host.written()`), so a click right after an edit
  no longer builds the starter (found by the scenario: the host refreshes 150 ms later).
- Analyzer round trip: after each build the Function section reads "Circuit matches the
  function" and `circuitFunctions` of the saved circuit gives the same table.
- Constant outputs still refuse: "F is constant, so it has no gates to build."

**Files.** `tools/figure-editor/src/function.js`, `tools/shared/src/logic/build.js`
(generate path), `tools/schematic-editor/src/app.js` (`buildFromFunction` takes the
status text), `tools/schematic-editor/editor.css` (one rule), tests.

**Tests.** Unit: figure-editor 84 (new: three styles on five functions incl. a
don't-care, two outputs, determinism, `A&B | ~C` in each style read back by the Analyzer,
unknown style, starter). Every unit suite passes (schematic-editor 434, timing 130, shared
167, simulator 60, number-systems 52, truth-table 17, analyze 32, kmap 18, solver 19, toys
22). Browser: new scenario `fnbuild` (light 1280 empty figure, dark 375 `counter_4bit`)
failed before the fix (views hidden, nothing to type in) and passes after; `labels` and
`menus` pass. Privacy scan clean, `sri.js --check` clean, one full render. Screenshots of
light 1280 and dark 375 taken by the scenario.

**New strings (unapproved).**
- "Gates to build with" (select's accessible name)
- "AND-OR (sum of products)", "NAND only", "OR-AND (product of sums)"
- "Built the circuit from the function: N gates, <style>. Undo (Ctrl+Z) brings the figure back."
- "There is no gate style called <style>." (error, not normally reachable)

**Remainder, ranked.**
1. INT2's auto-build-on-write (INT2 adds it in the view `change` handler, on top of bc617d5).
2. Constant outputs (tie to VDD or ground instead of refusing): a decision for Blake.
3. Remember the chosen gate style across sessions.
4. Dark 1280 and light 375 screenshots were not taken separately (time).

**Decision for Blake.** Should a constant output build as a wire to VDD or ground,
or keep refusing with the message?
