# tools/shared/src/logic/model

The logic tools' pinned copy of circuit-model, tag `model-v0.20.0` (see `MANIFEST.json`). Written only by `tools/shared/scripts/copy-model.js` (set `logicFiles`). Do not edit by hand; a bug here is reported to circuit-model.

Parent: [logic](../README.md). It keeps circuit-model's folder layout because the files import each other by relative path. The editors' simulator copy is separate: [`../../sim/`](../../sim/README.md) (`model-v0.19.0`).

## Contents

| Folder | Files | What it is |
|---|---|---|
| `logic/` | `index.mjs`, `expr.mjs`, `function.mjs`, `qm.mjs`, `kmap.mjs`, `rewrite.mjs`, `circuit.mjs`, `compare.mjs` | The Boolean-function library |
| `analyze/` | `index.mjs`, `combinational.mjs`, `sequential.mjs` | Circuit analysis |
| `fsm/` | `fsm.mjs`, `circuit.mjs` | Finite-state-machine library |
| `sim/` | `simulate.mjs`, `logic.mjs`, `flatten.mjs`, `levels.mjs`, `words.mjs`, `wordmodels.mjs`, `statemodels.mjs` | The four-valued simulator |
| `validate/` | `jsonschema.mjs` | `validate(schema, value)` |
| `schema/` | `circuit.schema.json`, `fsm.schema.json`, `function.schema.json` | Formats |
| `examples/` | `full_adder_gates`, `comparator_2bit`, `bcd_to_7seg`, `nand_sr_latch`, `d_flipflop`, `fsm/detector_1011`, `fsm/traffic_light` | Sample files |

## Public interface (as exported)

```js
// logic/index.mjs
export { parse, toString, toLatex, evaluate, truthTable, variablesOf, key } from "./expr.mjs";
export { quineMcCluskey, minimize, cubeMinterms, compareCubes, literalCount, rowsOf } from "./qm.mjs";
export { fromTable, fromExpression, checkFunction, sopFromCubes, posFromCubes, cubesOfSop, cubesOfPos, sigma, /* ... */ } from "./function.mjs";
export { kmap } from "./kmap.mjs";
export { simplify, RULES } from "./rewrite.mjs";
export { toCircuit } from "./circuit.mjs";
export { compareFunctions } from "./compare.mjs";

// analyze/index.mjs
export { analyze, circuitToFunctions, MAX_INPUTS, STORAGE_TYPES, TRISTATE_TYPES } from "./combinational.mjs";
export { circuitToFsm, FLIPFLOPS, LATCHES } from "./sequential.mjs";
export function compareCircuit(circuit, fn)

// sim/simulate.mjs
export const STEP_NET_BUDGET = 1000000;
export function describe(circuit)
export function simulate(circuit, scenario, options = {})

// fsm/fsm.mjs: MAX_VARIABLES = 8, encode, checkFsm, behaviour, toTable, toEquations, fromEquations, equivalent, simulateSteps
// fsm/circuit.mjs: toCircuit(fsm, options), toScenario(fsm, cycles, options), withStates(trace, fsm, options)
```

Formats pinned here: `circuit/0.2` to `0.4`, `scenario/0.1` and `0.2`, `trace/0.1`, `function/0.1`, `fsm/0.1`.

```mermaid
flowchart LR
  EXPR["expr.mjs parse"] --> FN["function.mjs fromExpression/fromTable"]
  FN --> QM["qm.mjs minimize"]
  FN --> KM["kmap.mjs"]
  FN --> CIRC["circuit.mjs toCircuit"]
  CIRC --> SIM["sim/simulate.mjs"]
  AN["analyze/combinational.mjs"] --> FN
  SEQ["analyze/sequential.mjs circuitToFsm"] --> FSMLIB["fsm/fsm.mjs"]
  FSMLIB --> FSMC["fsm/circuit.mjs toCircuit"]
```

## Use

Import only through `../` shared modules or a tool's `src/index.js`; consumers inside `tools/shared/src/logic/` import `./model/logic/index.mjs` and friends. No DOM, no file access, so it runs in the browser, Node and Deno.

## Tests

The model's own validator-based tests live in circuit-model. Here, `tools/schematic-editor/test/manifests.test.js` checks the copy against `MANIFEST.json` and `MODEL_PIN.json`; shared logic tests under `tools/shared/test/logic/` exercise it through the wrappers.

## Update

See [scripts/README.md](../../../scripts/README.md): edit `MODEL_PIN.json` (`logic_tag`, `logic_commit`), run `copy-model.js` (optionally `--only logic`).
