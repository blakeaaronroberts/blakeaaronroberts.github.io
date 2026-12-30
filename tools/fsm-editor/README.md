# FSM Editor

Draw a finite-state machine: states as circles, arcs as transitions. A tool on the shared mount interface
(`tools/shared/src/tool.js`, interface 1) and a **configuration of the shared editor core**
(`tools/shared/src/editor/`, `createEditor`), like the Block Diagram. Beyond drawing it derives tables, equations,
SystemVerilog, a worked solution, a circuit and a timing diagram from the machine.

Status: draft. Written from the source on 2026-12-16; where this page and the code disagree, the code wins.

## Position in the hierarchy

```mermaid
flowchart TD
  WB["figure-editor (Workbench)<br/>FSM tab: mount(el, { embedded, storage })"] --> IDX
  PAGE["tools/fsm-editor/index.qmd"] --> IDX
  subgraph FSM["tools/fsm-editor"]
    IDX["src/index.js<br/>meta, mount, DOM-free exports"]
    CFG["src/config.js<br/>createConfig(pack) for the core"]
    DOC["src/doc.js<br/>document and edits"]
    DER["tabled, equations, sv, steps, timing,<br/>circuit, files, reverse (derived outputs)"]
  end
  CORE["shared/src/editor<br/>createEditor, history, store, typeset, exports, shell"]
  LOGIC["shared/src/logic/model/fsm<br/>fsm.mjs, circuit.mjs (pinned circuit-model)"]
  HAND["shared/src/handoff.js<br/>(store for Schematic and Timing)"]
  SCH["schematic-editor<br/>symbol-pack (drawing constants)"]
  IDX --> CFG
  IDX -->|"import() on demand"| CORE
  CFG --> DOC
  CFG --> DER
  DER --> LOGIC
  DER --> HAND
  PAGE -.->|"pack: ../schematic-editor/symbol-pack/"| SCH
```

- **Depends on:** `tools/shared/src/editor/` (core), `shared/src/logic/model/fsm/` and `.../logic/` (pinned `circuit-model`
  libraries: `fsm.mjs`, `circuit.mjs`, `logic/index.mjs`), `shared/src/logic/machine.js` and `fsmdiagram.js`,
  `shared/src/handoff.js`, `project.js`, `projectname.js`, `svg-png.js`, `embed.js`. It reads the **symbol pack** through
  `readPackOption` (a URL, a loaded pack, or none); the page passes the Schematic Editor's pack folder as a path, not an import.
- **Depended on by:** `tools/figure-editor` (FSM tab; `fsmcodec.js`), `tools/doc-generator` (via the Workbench), the
  Schematic Editor's `fsmfollow.js` (the tab follows the circuit).
- It imports no other tool's `src`.

## Mount contract

```js
export const meta = {
  id: "fsm-editor",
  name: "FSM Editor",
  interface: 1,
  reads: ["fsm"],
  writes: ["fsm"],
  options: ["storage", "embedded", "links", "pack"],
  cannotShow: ["not-a-state-machine"],
};

const tool = await mount(element, { storage })   // storage: key prefix for the autosave; none keeps nothing
```

| Member | Behaviour |
|---|---|
| `load("fsm", text)` | Reads `fsm/0.1` JSON. A state already shown keeps its place; any other is laid out by `fsmdiagram.js`. Arc corners and the tool's own options are kept. Returns `{ shown: true }` or `{ shown: false, code: "not-a-state-machine", message }`. |
| `save("fsm")` | `D.toFsmText(doc)`: `fsm/0.1`, two-space JSON, trailing newline. Positions are not in it. |
| `on("change", fn)` | `change` carries `{ format: "fsm", text, origin }`. An edit that only moves a state (same `fsm` text) emits nothing; none while a load runs. Other events pass through to the core. |
| `command(name)` | `new`, `export` (SVG), `exportPng`, `undo`, `redo`. Any other name throws. |
| `commands()` | `["new", "export", "exportPng", "undo", "redo"]` |
| Everything else | The core's `createEditor` object (`panes`, `destroy`, `doc`, `commit`, `select`, `exports`, `say`): the tool is `Object.assign(raw, {...})`. |

| Option | Meaning |
|---|---|
| `storage` | Key prefix. The document autosaves to `<storage>fsm` (`format.storageName: "fsm"`). In an embed it goes through `embedStorage`. |
| `pack` | Symbol pack (URL, loaded pack or read function) for line weights; without it a plain pack is used (`plainPack`). |
| `actions` | Extra actions handed to `createEditor`. |
| `embedded` | Class `fsm fsm-embedded` (compact). |
| `links` | Common option. In an embed the tool is cut off from the rest of the site. |

### DOM-free exports

```js
export { addArc, addState, fromFsm, newDoc, problems, toFsm, toLayout } from "./doc.js";
export { readAny } from "./doc.js";
export { diagramSvg, typesetNeeded } from "./draw.js";
export { typesetAll } from "../../shared/src/editor/typeset.js";
export { docOfCircuit, docOfSv } from "./reverse.js";
export { circuitOf } from "./circuit.js";
export { toFsmText } from "./doc.js";
```

## File formats

| Format | Role |
|---|---|
| `fsm/0.1` | The machine alone (`load`, `save`). Positions, options and source are **not** in it. |
| `fsm-diagram/0.3` | The editor's document (autosave): machine, source, states with positions, arcs with optional corners `via`. Reads `0.1` and `0.2` with defaults. |
| `fsm-layout/0.2` | `{ schema, states: { <id>: [x, y] } }` plus arc corners; `0.1` still read. Inside the project ZIP as `fsm-layout.json`. |
| `fsm-options/0.1`, `0.2` | The options the model does not carry (`fsm-options.json`): `clockEdge`, `resetStyle`, `resetLevel`, `unused`, `registeredOutputs`. `0.2` is written only when there is more to keep, under `editor`: SR flip-flops, don't cares, curves, label modes. Opening the project ZIP reads it back. |

```js
export const newDoc = (title = "Machine") => ({
  format: FORMAT, seq: 0,
  machine: { schema: "fsm/0.1", id: "machine", title: text(title, 80), kind: "moore", inputs: ["x"], outputs: ["z"], reset: "S0", options: defaultOptions() },
  source: defaultSource(),
  states: [{ id: "S0", x: 120, y: 120, outputs: { z: "0" } }],
  arcs: [],
});
```

- **Moore or Mealy** is the machine's `kind`: Moore outputs sit on states, Mealy outputs on arcs.
- **Arcs store no ports.** Rims, bends for two-way pairs and loops are worked out when drawn (`arcs.js`). An arc cannot be
  moved; its states move it.
- `machine.source` (`diagram`, `table` or `equations`) records which view the machine was last typed in; an edit of the
  diagram after a typed table asks first.
- A state's `dontCares` (input patterns such as `0-`) mark unspecified rows as don't cares: no flag, `dontcare` status in the
  table. The minimizer gets them; the circuit stays in its state there (`toCompleteFsm`).
- The Run pane steps through an input sequence and marks the current state. The run is never saved, exported or on Undo.
- `flipflop` is `d`, `jk`, `t` or `sr`. `sr` is the editor's own until `fsm/0.2`; `toFsm` leaves it out. Circuits are D only.

## Data flow

```mermaid
flowchart LR
  IN["load('fsm', text)<br/>Open, project ZIP,<br/>?handoff=1 (circuit or SystemVerilog)"] --> D[("fsm-diagram document")]
  UI["modes: select, state, arc<br/>panes: Machine, Encoding, Tables, Equations"] --> ED["pure edits in doc.js"]
  ED --> D
  D --> AN["analysis.js<br/>overlaps, unspecified, problems"]
  D --> TB["tabled.js, tables.js<br/>state and transition tables"]
  TB --> EQ["equations.js, excitation.js<br/>D, JK, T, SR"]
  D --> SV["sv.js toSv"]
  D --> ST["steps.js worked solution"]
  D --> TI["timing.js<br/>parseSequence, runSequence, WaveDrom"]
  D --> CI["circuit.js<br/>toCircuit (D flip-flops)"]
  TB -.->|"tableToDoc (typed table)"| D
  EQ -.->|"fromEquations (typed equations)"| D
  SV -.->|"fromSv (text toSv wrote)"| D
  CI -->|"hand-off store"| SCH["Schematic Editor"]
  TI -->|"timing-diagram/source"| TIM["Timing Diagram"]
  D --> EX["draw.js diagramSvg<br/>SVG, PNG, LaTeX, project ZIP"]
```

- The core owns the page, pointer handling, history, autosave, typeset queue and Copy/Export. This tool supplies a config
  (`createConfig`): `format`, `units`, `kinds` (`state`, `arc`), `connect`, `modes`, `buttons`, `pane`, `onField`, `draw`,
  `texNeeded`, `exports`, `strings`.
- Downloads and Export all wait for the typeset queue and refuse while a label is untypeset. Copy does not.
- The circuit refuses, with a plain sentence, any option it cannot draw: a JK, T or SR flip-flop, a falling clock edge, an
  asynchronous reset, an active-low reset, registered outputs.

### Outputs (Output pane)

| Output | File | Made by |
|---|---|---|
| Figure | `<stem>_fsm.svg`, `.png` (slide frame `_slide`) | `draw.js` `diagramSvg` |
| LaTeX | `<stem>_fsm.tex` (figure, state-encoding and transition tables) | `tables.js` `latexOf` |
| SystemVerilog | `<stem>_fsm.sv` | `sv.js` `toSv` |
| Circuit | `<stem>_fsm_circuit.json` (D flip-flops, default options) | `circuit.js` |
| Worked steps | `<stem>_fsm_steps.md` | `steps.js` |
| Equations | `<stem>_fsm_equations.tex`, `.svg` | `equations.js`, `files.js` |
| Tables | `<stem>_fsm_tables.tex`, `.svg`, `_state_table.csv`, `_transition_table.csv` | `files.js` |
| Project ZIP | `fsm.json`, `fsm-layout.json`, `fsm-options.json`, `<stem>_fsm.svg`, and the rest when the machine is complete | `config.js` `exports.projectFiles` |
| Timing | WaveDrom written to `timing-diagram/source`, Timing Diagram opens | `files.js` `timingWave`, `output.js` |
| To Schematic | circuit through the hand-off store, `/tools/schematic-editor/?handoff=1` | `output.js` `circuitHandoff` |

`files.js` returns text, or a sentence saying why not. The ZIP adds the derived files only when `D.problems(doc)` is empty.
The reverse path (`?handoff` on the page) reads a circuit or SystemVerilog back into a machine (`reverse.js`); SystemVerilog is
read only when this tool wrote it.

```mermaid
sequenceDiagram
  participant U as User
  participant O as Output pane (output.js)
  participant C as circuit.js
  participant H as shared handoff store
  participant S as Schematic Editor
  U->>O: To Schematic
  O->>C: circuitOf(doc)
  C-->>O: circuit/0.2 (or throws a sentence)
  O->>H: store { format: "circuit", text }
  O->>S: location.assign(.../schematic-editor/?handoff=1)
  S->>H: take()
```

## Folders

| Folder | README |
|---|---|
| `src/` | [src/README.md](src/README.md) |
| `test/` | [test/README.md](test/README.md) |

## Run and test

```
quarto preview                                  # open tools/fsm-editor/
quarto run tools/fsm-editor/test/run.js         # tests
```

Mount from another page: `mount(element, { storage })` from `src/index.js`. The page adds `?embed` for its own storage prefix
(`embed/fsm-editor/`) and `?handoff` to open a circuit or SystemVerilog sent by another tool.

## How to extend

| To add | Do |
|---|---|
| An edit | A pure function in `src/doc.js` (document in, document out) and a field or button in `config.js` or `panes.js`. One edit is one Undo step. |
| A pane | An object with `title`, `html(doc)`, and `onAction` in `panes.js`, listed in the config's `pane`. |
| An output | A function in `files.js`, a line in `exportItems`, and its tests in `fsm2d.test.js`. |
| A flip-flop type | `excitation.js` (`FLIPFLOPS`, `PINS`, `excite`), then `equations.js`. A circuit needs a symbol first (`circuit.js` refuses until then). |
| A new `fsm-diagram` version | Raise `FORMAT`, add the old one to `FORMATS`, keep `parse` reading it. |

Rules: no drawing constants (the pack supplies them); colours and fonts from `themes/`; no import of another tool's `src`.

## Known drift

- The earlier page gave the test command as `deno run -A tools/fsm-editor/test/run.js`. `run.js` calls `Deno.Command`, so the
  command is `quarto run tools/fsm-editor/test/run.js`.
- The earlier page headed the logic modules "no UI yet". Machine, Encoding, Tables and Equations panes exist in `panes.js`.
- `setStateTitle` (`doc.js`) and `openHandoff` (`reverse.js`, used by the page) are noted by engineer review REV1 as unused
  outside their file or tests.
