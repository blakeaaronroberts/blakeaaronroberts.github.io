# Circuit Analyzer (`tools/logic/analyze`)

Takes a circuit file or typed Boolean expressions. Says whether the circuit is combinational, shows one truth table per output bit with canonical and minimal forms, and for a clocked circuit shows its state machine. A "check my answer" box compares a student's answer with the circuit. Page: `tools/logic/analyze/` (`index.qmd`). Not in the Tools menu (`nav: false`).

All logic is the pinned circuit-model copy (`tools/shared/src/logic/model/analyze/` and `logic/`). This tool reshapes the output for display and checks nothing itself beyond comparing tables.

## Position in the hierarchy

```mermaid
flowchart TD
  FE["figure-editor (Workbench): State machine and Analyze tabs"] --> IDX
  FL["function-lab"] -->|"formats.read/write only"| IDX
  subgraph AN["tools/logic/analyze/src"]
    IDX["index.js<br/>meta, formats, mount"]
    APP["app.js<br/>page"]
    CORE["analyze.js<br/>analyzeText, detect"]
    CHK["check.js<br/>checkAnswer"]
    MV["machineview.js<br/>state-machine view"]
  end
  IDX -->|"lazy import"| APP
  IDX --> CORE
  APP --> CORE & CHK & MV
  CORE --> MODEL["shared/logic/model/analyze + logic<br/>(pinned circuit-model)"]
  APP --> SH["shared/logic/* (export, forms, steps, output, chrome),<br/>svinput(-panel), tool.js"]
  MV --> SH
```

## Public interface

Mount contract is in [../README.md](../README.md). This tool's `meta`:

```js
export const meta = {
  id: "analyze", name: "Circuit Analyzer", interface: 1,
  reads: ["circuit"],
  writes: ["function", "fsm"],
  options: ["initial", "params", "examples", "features", "links", "machineOnly", "chrome", "embedded", "storage"],
  cannotShow: ["sequential", "not-combinational", "not-a-state-machine", "too-many-inputs"],
};
```

| Option | Meaning |
|---|---|
| `params` | `URLSearchParams`. `?sample=<n>` opens sample n; `?expected=<text>` fills the answer box |
| `examples` | URL of the example folder (default `../../shared/src/logic/model/examples/`) |
| `machineOnly` | Workbench "State machine" tab: only state machines are shown; anything else is refused with `not-a-state-machine` |
| `mode` | `"combinational"`, `"sequential"` or a function returning one: wording of the refusal for the host's mode |
| `features` | module name `analyze`; names `export`, `check`, `files`, `input`, `samples`, `sv` |
| `chrome`, `embedded`, `links`, `storage` | as in the group README. The tool draws no link whatever `links` says |

- `load("circuit", text)`: text starting with `{` or `[` is a circuit; anything else throws `This is not a circuit file.` Returns `shown`, or `cannotShow` with `sequential` (it stores state; `detail.machine` says if it is a state machine), `not-combinational`, `too-many-inputs` (over 8 inputs), `not-a-state-machine` (`machineOnly`).
- `save("function")`: one `function/0.1` file, or an array, one per output bit. Throws when nothing is analyzed or the circuit is not combinational.
- `save("fsm")`: the state machine as an `fsm/0.1` file. Throws when the circuit is not a state machine.
- Event `change`: after every analysis that gives a function (format `function`, key = names, inputs and tables) or, with `machineOnly`, a state machine (format `fsm`). The function of a loaded circuit is a derived format, so it is emitted.
- DOM-free exports: `formats.read(format, text, { machineOnly, mode })` returns `{ state, result }`; `formats.write(format, state)`; `formats.fsm(state)`; `resultOf(r, opts)`.
- No commands, no Undo, no storage keys.

Core functions (`src/analyze.js`, `src/check.js`):

```js
export const detect = (text) => (/^\s*[{[]/.test(text) ? "circuit" : "expressions");
export function analyzeText(text, { cap = CAP, start } = {})   // never throws; { error } or { empty } or the analysis
export function checkAnswer(r, expectedText)                    // compares the circuit with a typed answer
export function parseExpected(text)                             // "Y(A,B) = 0110", "Y = A & B", one per line
```

`CAP` = `MAX_INPUTS` = 8, owned by circuit-model, not this tool. `analyzeText` returns `{ mode, verdict, functions, groups, names, machine? }`. `verdict` is `{ combinational, undecided, sequential, stateMachine, reasons[], from }`.

## Data flow

```mermaid
flowchart LR
  IN["typed text, file, sample, SystemVerilog"] --> DET{"detect()"}
  DET -->|circuit| C2F["circuitToFunctions (model)"]
  DET -->|expressions| EXP["parse + truthTable (model)"]
  C2F --> V["verdict + functions[]"]
  EXP --> V
  C2F -->|"clocked"| RM["readMachine (shared/logic/machine.js)"]
  V --> FORMS["formsOf (canonical, minimal)"]
  FORMS --> UI["tables, equations, copy bar"]
  RM --> MV["machineview.js"]
  V -->|"change: function"| BUS["emitter"]
  RM -->|"change: fsm (machineOnly)"| BUS
```

## Files

| File | Role |
|---|---|
| `src/index.js` | `meta`, `formats`, `resultOf`, `mount` (the only file others import) |
| `src/app.js` | Page: input bar, verdict, tables, per-output forms, copy bar, check box, SystemVerilog input (`svinput-panel.js`) |
| `src/analyze.js` | No DOM. `analyzeText`, messages for refusals |
| `src/check.js` | No DOM. `parseExpected`, `checkAnswer` (uses model `compareCircuit`, `compareFunctions`) |
| `src/machineview.js` | State-machine tables, equations, FSM diagram and exports |
| `PLAN.md` | The L5.1 plan (kept as history; the page now does more than it lists) |

## Tests

`quarto run tools/logic/analyze/test/run.js` (11 files, reads `tools/` for the pinned model). Files: `analyze` (verdicts, tables), `dontcare`, `functionfiles` (function files opened again), `forms`, `machine`, `fsmdiagram`, `sequential`, `modes` (`machineOnly`, `mode`), `handoff` (function out), `steps`, `chrome` (shell wiring). In CI.

## Extend

- New refusal: add the code to `CANNOT_SHOW` in `tools/shared/src/tool.js`, return it from `resultOf`, list it in `meta.cannotShow`.
- New export: add an item in `exportItems()` in `app.js` using `shared/src/logic/export.js`.
- Strings: this tool has no `strings.md` (its text is inline in `app.js`).
