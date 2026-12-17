# Simulator: `scripts/`

One script. Parent: [../README.md](../README.md).

```
quarto run tools/simulator/scripts/build-examples.js
```

`build-examples.js` writes the example circuits and scenarios (SIM1.3). Each circuit is built through the Schematic Editor's own
edit functions from the pinned symbol pack, so the Workbench opens it with a drawn layout.

| | |
|---|---|
| Reads | `tools/schematic-editor/symbol-pack/`, and `loadPack` and edit functions from `tools/schematic-editor/src/pack.js` and `doc.js` |
| Writes | `examples/<id>.json`, `examples/<id>.scenario.json`, `examples/index.json` |
| Does not write | Scenarios for circuits that come from the pinned model (`d_flipflop`, `full_adder_gates`, `nand_sr_latch`) |
| Run it | After the symbol pack or the pinned model changes |

It imports the Schematic Editor's internals (`pack.js`, `doc.js`) rather than its `index.js`. The boundary test scans `src/`
only, so it does not catch this (engineer review REV1, E4).
