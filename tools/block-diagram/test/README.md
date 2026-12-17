# Block Diagram: `test/`

Deno tests, no Node. Parent: [../README.md](../README.md).

```
quarto run tools/block-diagram/test/run.js
```

`run.js` starts Quarto's Deno test runner with read access to the tests, `src/`, `tools/shared/src`,
`tools/schematic-editor/src` and `symbol-pack`, and `tools/shared/test`.

| File | Covers |
|---|---|
| `doc.test.js` | Document edits, shapes and sizes, ports (grid marks, pins), edges and labels, `fillFields`, migration from 0.1 to 0.5, round trip |
| `ports.test.js` | Grid ports `@<side><k>` and drag from a border |
| `config.test.js`, `symbols-pane.test.js`, `dock.test.js` | The core config (connect, Undo steps, Keys panel), the Symbols pane, the docked panes |
| `draw.test.js`, `export.test.js` | SVG against `golden/two_blocks.svg`; label typesetting; exports refuse while a label is untypeset |
| `views.test.js` | The naming rule and the three views |
| `link.test.js` | The interface set key follows the host prefix; `#<id>` selects a block or edge |
| `smoke.mjs` | Headless Chromium end to end (`node tools/block-diagram/test/smoke.mjs`; needs playwright; not run by `run.js`) |

Helpers: `dom.js` re-exports the shell's DOM stand-in from `tools/shared/test/editor-page.js`; `sample.js` builds a three-block
model from `src/index.js`. To add a test, create `test/<name>.test.js` with `Deno.test`.
