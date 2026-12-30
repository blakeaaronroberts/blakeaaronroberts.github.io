# Timing Diagram: `test/`

Deno tests, no Node. Parent: [../README.md](../README.md).

```
quarto run tools/timing/test/run.js
```

`run.js` starts Quarto's Deno test runner with read access to the tests and `src/` only:

```js
args: ["test", "--no-config", "--no-lock", "--no-remote", `--allow-read=${path},${src}`, path]
```

| Area | Files |
|---|---|
| Model and edits | `model.test.js`, `edits.test.js`, `changes.test.js`, `fill.test.js`, `barends.test.js`, `labels.test.js`, `lanes.test.js` |
| Cycles and levels | `subcycle.test.js` (TM3 half and quarter cycles), `steps.test.js`, `grid.test.js`, `transitions.test.js` |
| Drawing and size | `fit.test.js`, `sizes.test.js`, `tm7a.test.js` (whole-diagram fit, per-text sizes and colours), `tm7b.test.js` |
| Draw-the-diagram editing | `hit.test.js`, `commands.test.js`, `touch.test.js` (375 px layout and grips) |
| Source and trace | `wave.test.js`, `trace.test.js` (fixtures in `traces/*.trace.json`) |
| Export | `stepexport.test.js` |
| Mount and shell | `shell.test.js`, `mount-options.test.js` (BUG2: a comment in `mount`'s parameter list once swallowed four options), `themewatch.test.js`, `shell-props.test.js` (the right-docked pane re-measures once), `listener-leak.test.js` (`destroy()` gives back every listener) |
| Look and controls | `picker.test.js`, `ux2t.test.js`, `ux2t2.test.js`, `ux2t3.test.js` (focus ring, floating labels) |

`fixtures.js` holds the diagrams the save-identical tests run over: WaveDrom source using every wave character, data labels,
groups, spacers, period, phase, delay, hidden lanes, nodes, edges, head and foot, calculated cells and non-compact waves.
`traces/` holds simulator traces (`counter_4bit`, `d_latch_transparent`, `half_adder`). Expected values in the hit and touch
tests are worked by hand from `draw.js` (one-letter names give `x0 = 28`; steps are 40 wide; lane `i` spans `5 + 30i` to
`35 + 30i`).

To add a test, create `test/<name>.test.js` with `Deno.test`. Everything under test must be DOM-free: the browser parts
(`app.js`, `canvas.js`) are covered by the Workbench's browser checks.
