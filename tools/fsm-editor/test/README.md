# FSM Editor: `test/`

Deno tests, no Node. Parent: [../README.md](../README.md).

```
quarto run tools/fsm-editor/test/run.js
```

`run.js` starts Quarto's Deno test runner with read access to the tests, `src/`, `tools/shared/src`,
`tools/schematic-editor/src` and `symbol-pack`, and `tools/shared/test`:

```js
args: ["test", "--no-config", "--no-lock", "--no-remote", `--allow-read=${path},${src},${shared},${schem},${pack},${sharedTest}`, path]
```

| File | Covers |
|---|---|
| `doc.test.js`, `arcs.test.js`, `draw.test.js` | Document edits, arc geometry, the SVG (against `golden/traffic_light.svg`) |
| `config.test.js`, `index.test.js`, `dock.test.js` | The core config, the mount contract and `fsm` load and save, the docked panes |
| `export.test.js` | The Export window and project files |
| `fsm2.test.js` | FSM2.1, FSM2.2: `fsm-diagram` versions, options, source, analysis, tables equal the model's `toTable` |
| `fsm2b.test.js` | FSM2.6, FSM2.7: timing sequence, worked steps, circuit |
| `fsm2c.test.js` | FSM2.8, FSM2.9: Machine and Encoding panes, flags, label modes, curve handle, Tables and Equations as entry points |
| `fsm2d.test.js` | FSM2.10, FSM2.11: Output pane, hand-off, copy and download, export all |
| `files.test.js` | The table and equation images take the page's ink |
| `layout.test.js` | The crossing-free layout and an arc's default input |
| `rail2.test.js`, `ux2f.test.js` | Selects in the top rail; floating labels, focus ring (static checks) |

`dom.js` re-exports the shell's DOM stand-in from `tools/shared/test/editor-page.js`, so the pane tests run with no browser and
no MathJax. The tests also check the machine against the pinned model (`simulateSteps`, `toTable`) on fixtures. To add a test,
create `test/<name>.test.js` with `Deno.test` and import `dom.js` for anything that needs a page.
