# tools/shared/src/sv

The pinned copy of circuit-model's SystemVerilog importer for the browser, its exporter, the parts of the Boolean and simulator libraries they import, and the two WebAssembly engines (slang, Yosys). Tag `model-v0.19.0` (see `MANIFEST.json`); the Yosys files are written by `copy-yowasp.js` (see `third_party/yowasp/MANIFEST.json`). Written only by `tools/shared/scripts/`; never edit by hand. A bug here goes to circuit-model.

Parent: [tools/shared/src](../README.md). Its only runtime importer is `../sv-worker.js`; the exporter `export/sv.mjs` is imported by `tools/schematic-editor/src/svexport.js`, which the Workbench's SystemVerilog tab uses.

## Layout

| Path | What it is |
|---|---|
| `import/sv/index.mjs` | `importSystemVerilog(files, { top, engines })` and `importTestbench(...)` |
| `import/sv/engines-browser.mjs` | `createBrowserEngines({ slangModule, slangWasm, yosysModule })`: engines for a Worker; slang is fetched from `third_party/slang/` by default |
| `import/sv/engine-core.mjs`, `map.mjs`, `races.mjs`, `stimulus.mjs` | The mapping from slang's AST (and Yosys output) to a circuit; race detection; testbench stimulus |
| `import/layout.mjs` | Default layouts for imported circuits (`array` for combinational bodies, `flow` otherwise); `PINS` tips of the element types the importers produce |
| `export/sv.mjs` | `exportModule(circuit)`, `exportTestbench(circuit, scenario)` |
| `analyze/combinational.mjs`, `logic/{expr,function,qm}.mjs`, `sim/*.mjs`, `validate/jsonschema.mjs` | Copies of what the importer imports; the simulator here is a third copy beside `../sim/` and `../logic/model/sim/` |
| `third_party/slang/` | slang v12.1 (MIT) WebAssembly build: `slang.mjs`, `slang.wasm.gz`, with its own README (a pinned file) |
| `third_party/yowasp/` | `@yowasp/yosys` 0.71.1284: `bundle.js`, four `yosys.core*.wasm.gz`, `yosys-resources.0.tar.gz`, `MANIFEST.json` |
| `third_party/NOTICES.md` | Licence texts shipped beside the engines |

## Public interface

```js
const { circuit, problems } = await importSystemVerilog({ "adder.sv": text }, { top: "adder" });
const { circuit, scenario, trace, problems, notes } =
  await importTestbench({ "adder.sv": text, "adder_tb.sv": text }, { top: "adder_tb", circuitPath: "examples/adder.json" });
```

- `problems` lists `{ file, line, column, construct, message }`; when it is not empty, everything else is `null`.
- `engines` is `{ runSlang, runYosys? }`. Without `runYosys`, a module with `always` blocks is reported as a problem. Slang elaborates (parameters, generate, hierarchy); `map.mjs` maps the result and sends behavioural modules through Yosys.

## Data flow

```mermaid
flowchart LR
  SRC["SV files { name: text }"] --> IDX["import/sv/index.mjs"]
  IDX --> SLANG["third_party/slang (always)"]
  SLANG --> MAP["map.mjs"]
  MAP -->|"always_comb / always_ff / always_latch"| YOSYS["third_party/yowasp (on demand, gz)"]
  YOSYS --> MAP
  MAP --> CIRC["circuit"]
  CIRC --> LAY["import/layout.mjs (via ../svlayout.js)"]
  CIRC --> EXP["export/sv.mjs exportModule"]
  EXP --> SV2["SystemVerilog text"]
```

Page side: [../svjob.js](../README.md) (limits, Worker protocol), `../yowasp-fetch.js` (answers the Yosys bundle's five fixed file requests from pre-gzipped files), `../yowasp-cache.js` (Cache Storage keyed `yowasp-<version>-<12 hex of SHA-256 of the five .gz hashes>`).

## Tests

`tools/shared/test/svinput.test.js` with the inputs in `tools/shared/test/sv/*.sv`; manifest checks in `tools/schematic-editor/test/manifests.test.js`; the Yosys `.gz` bytes and gunzip hashes are checked against `third_party/yowasp/MANIFEST.json`.

## Update

[scripts/README.md](../../scripts/README.md): `copy-model.js` for everything but `third_party/yowasp/`; `copy-yowasp.js` for that.
