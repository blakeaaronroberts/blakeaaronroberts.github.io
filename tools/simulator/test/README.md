# Simulator: `test/`

Deno tests, no Node. Parent: [../README.md](../README.md).

```
quarto run tools/simulator/test/run.js
```

`run.js` starts Quarto's Deno test runner on this folder with read access limited to the tests and the repository:

```js
args: ["test", "--no-config", "--no-lock", "--no-remote", `--allow-read=${path},${repo}`, path]
```

| File | Covers |
|---|---|
| `playback.test.js` | The cursor: step, back, reset, seek, run to a time, breakpoints |
| `scenario.test.js`, `stimulus.test.js` | The grid model, generators, start state, forces, poking, undo, `fit`, `run` |
| `log.test.js` | Log lines, words in the log, the bug report, the "not yet" line against `describe()` |
| `words.test.js`, `wave.test.js`, `vcd.test.js` | Word finding and text, waveform lanes and SVG, VCD text |
| `output.test.js` | LaTeX, Markdown, SVG and PNG of the log, grid and waves |
| `modes.test.js` | Domain-mode sentences |
| `module.test.js`, `dock.test.js`, `embed.test.js`, `sendtiming.test.js` | The mount contract, `dock: "host"` panes, embed storage and cut-off, the hand-off to the Timing Diagram |
| `examples.test.js` | Every example in `examples/` loads, simulates and matches its scenario |

`fixtures.js` shares circuits and scenarios from the pinned model (`tools/shared/src/logic/model/examples/`,
`tools/shared/test/model/nand_latch_forced_start.json`) plus small asserts (`assert`, `assertEquals`, `assertThrows`) and
`flipflopScenario()`. To add a test, create `test/<name>.test.js` with `Deno.test` and import from `fixtures.js`.
