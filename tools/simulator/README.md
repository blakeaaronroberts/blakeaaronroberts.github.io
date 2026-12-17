# Simulator

The circuit's simulation with a terminal-style log, a stimulus grid, a waveform view and transport controls (run, pause,
step, back, reset, speed, run to time, breakpoints). A tool on the shared mount interface (`tools/shared/src/tool.js`,
interface 1). It runs the **pinned engine** (`tools/shared/src/sim/`, never edited here) and plays back the finished
`trace/0.1`. The Timing Diagram is a separate tool; this one's waveform view is a small SVG of its own (`src/wave.js`).

Status: draft. Written from the source on 2026-12-16; where this page and the code disagree, the code wins.

## Position in the hierarchy

```mermaid
flowchart TD
  WB["figure-editor (Workbench)<br/>Simulator section / dock"] -->|"mount(el, { dock: 'host', sendToTiming })"| IDX
  PAGE["tools/simulator/index.qmd<br/>standalone page"] --> IDX
  subgraph SIM["tools/simulator"]
    IDX["src/index.js<br/>meta, mount, storageFor"]
    PANE["src/pane.js<br/>DOM: transport, grid, log, waves"]
    PURE["playback, scenario, log, words,<br/>history, wave, vcd, output, modes"]
  end
  ENG["tools/shared/src/sim<br/>simulate(), describe()  (pinned, circuit-model tag)"]
  SHD["tools/shared: tool.js, embed.js,<br/>output-actions.js"]
  SE["tools/schematic-editor<br/>(build-examples.js only)"]
  TM["timing tool<br/>(host loads the trace)"]
  IDX --> PANE --> PURE
  PURE --> ENG
  IDX --> SHD
  SE -.->|"scripts/build-examples.js imports pack.js, doc.js"| SIM
  PANE -.->|"options.sendToTiming(traceText)"| WB
  WB -->|"load('trace', text)"| TM
```

- **Depends on:** `tools/shared/src/sim/simulate.mjs` and `logic.mjs` (pinned), `tools/shared/src/tool.js`, `embed.js`,
  `output-actions.js`. It imports no other tool.
- **Depended on by:** the Workbench mounts it; `tools/doc-generator` does not. Only `scripts/build-examples.js` reaches into
  the Schematic Editor's internals (known boundary gap, REV1 E4).
- It keeps **no circuit of its own**. The host hands it the circuit with `load("circuit", text)` after each edit.

## Mount contract

```js
export const meta = {
  id: "simulator", name: "Simulator", interface: 1,
  reads: ["circuit", "scenario"], writes: ["scenario", "trace"],
  options: ["embedded", "links", "storage", "examples", "engine", "dock"], cannotShow: [],
};

const tool = await mount(element, { embedded, links, storage, examples, dock })
export const storageFor = (search) => (isEmbed(search) ? "embed/simulator/" : "simulator/");
```

| Member | Behaviour |
|---|---|
| `load("circuit", text)` | Parses JSON (throws `not a circuit file: ...`), sets the circuit, simulates again. The cursor stays at the same time. No `trace` change event while loading. |
| `load("scenario", text)` | `scenario.parse` (accepts `scenario/0.1` and `0.2`), sets it, simulates again. |
| `save("scenario")` | `stringify(pane.scenario)`. Throws `no scenario: load a circuit first`. |
| `save("trace")` | The run's `trace/0.1` as indented JSON. Throws `no trace: ...` with the engine's reason. |
| `on` / `off` | Events `change` (formats `scenario` and `trace`, origin `simulator`). |
| `command(name, args)` | `run`, `pause`, `step`, `back`, `reset`, `goto` (args = time). Any other name throws `unknown command`. |
| `commands()` | `["run", "pause", "step", "back", "reset", "goto"]` |
| `panes()` | `pane.panes`: empty when `dock` is `own`; with `dock: "host"` three `<details class="fe-pane sim-pane" data-pane data-title>`: Stimulus, Start state and forces, Breakpoints. The host adds `data-views`. |
| `destroy()` | Stops the timer, removes the panes, empties the element. |

| Option | Meaning |
|---|---|
| `storage` | Key prefix. Scenarios are kept per circuit under `<storage>scenario/<circuit id>`. `null` or absent keeps nothing. |
| `examples` | List of `{ name, url, id, scenario }` for the Circuit picker (standalone only; not shown when `embedded`). |
| `workbench` | `(example) => href` to show a link that opens the example in the Workbench. |
| `dock` | `"own"` (default) or `"host"` (the host takes the stimulus column; SHELL2.13). |
| `sendToTiming` | `(traceText) => Promise`. Called after every good run. Failures are silent. Removed in an embed. |
| `engine` | Engine label put in the bug report. |
| `mode` | The Workbench's domain mode (EMB1.7); changes the empty-state sentences (`modes.js`). |
| `embedded`, `links` | Common options. In an embed (`isDisconnected`) storage goes under `embed/` and `sendToTiming` is dropped. |

### Storage

| Key | Holds |
|---|---|
| `<storage>scenario/<circuit id>` | The scenario as `scenario/0.2` text (`stringify`), written on every edit. |

## File formats

| Format | Direction | Source of truth |
|---|---|---|
| `circuit/0.x` | in | Schematic Editor. Held only for the run. |
| `scenario/0.1`, `0.2` | in and out | `0.2` adds `initial` (stored state of a flip-flop or latch before step 0: `{ element id: "0"\|"1"\|"X" }`) and `force` (`[{ net, level, from, to }]`). |
| `trace/0.1` | out | The pinned simulator. Every signal is `X` before time 0. |
| VCD | out (not wired to the pane) | `src/vcd.js` `traceToVcd(trace)`; tested only. |
| Text, LaTeX, Markdown, SVG, PNG | out | `src/output.js`, for the whole-run log and the stimulus grid. |

A scenario gives only the inputs that change in a step (step 0 gives all). A real file:

```json
{
  "schema": "scenario/0.2",
  "id": "half_adder_run",
  "circuit": "half_adder",
  "inputs": ["A", "B"],
  "steps": [ { "duration": 1, "values": { "A": "0", "B": "0" } } ]
}
```

`scenario.run` never throws; the engine's reason comes back as text:

```js
export function run(circuit, scenario, { delays = false } = {}) {
  try { return { ok: true, trace: simulate(circuit, scenario, delays ? { delays: true } : {}) }; }
  catch (e) { return { ok: false, error: e.message }; }
}
```

## Data flow

```mermaid
flowchart LR
  C["circuit text<br/>(host load)"] --> SC["scenario.fit(circuit, scenario)<br/>inputs added or dropped"]
  G["stimulus grid edits<br/>(generate, setCell, setInitial,<br/>setForce, pokeInput)"] --> SCN[("scenario<br/>(new object per edit)")]
  SC --> SCN
  SCN --> RUN["scenario.run()<br/>shared sim simulate()"]
  C --> RUN
  RUN --> TR[("trace/0.1")]
  TR --> PB["playback.createPlayback<br/>cursor over instants"]
  PB --> LOG["log.logLines + words<br/>terminal text"]
  TR --> WAVE["wave.lanesOf, waveSvg"]
  TR -->|"options.sendToTiming"| HOST["host to Timing Diagram"]
  SCN -->|"persist()"| LS[("localStorage<br/>scenario/id")]
  LOG --> OUT["output.js: copy, LaTeX,<br/>Markdown, SVG, PNG"]
```

- **State.** The pane holds UI state only (cursor, speed, filter, breakpoints, wave signal choice, zoom). The trace is the
  single source: any edit of the circuit or the scenario simulates again.
- **Playback** works over instants: the start of each scenario step and each change of level. Index `-1` is "before the
  run" (all signals `X`). Stepping back is an index lookup, not a re-run.
- **Words (SIM1.5, model-v0.18.0).** The engine simulates one signal per bit (`net.0`, `U1.S_0`). `words.js` finds runs of
  bits, and ports or nets named `X_0`, `X_1`, ... The log prints a word as one line,
  `t=4  sum[3:0]  0011 -> 0101  (0x3 -> 0x5)`; the grid adds a word column after a run of input bits. Display only: the
  trace and the scenario stay per bit. A memory's words are in the trace only with `params.trace: "words"`.
- **Coverage.** Whatever `describe(circuit)` lists as not simulated is named in the log ("has no simulation model"). A
  standing line (`notYetText`, `NOT_YET` in `log.js`) lists element types still without a model; a test checks it against
  `describe()`.

```mermaid
sequenceDiagram
  participant H as Host
  participant I as index.js
  participant P as pane.js
  participant S as scenario.js
  participant E as shared sim
  H->>I: load("circuit", text)
  I->>P: setCircuit(circuit)
  P->>S: fit(circuit, saved or new scenario)
  P->>S: run(circuit, scenario)
  S->>E: simulate(circuit, scenario)
  E-->>S: trace/0.1
  S-->>P: { ok: true, trace }
  P->>P: createPlayback, relog, renderWave
  P-->>H: options.sendToTiming(trace JSON)
  P-->>I: hooks.trace(trace) then change { format: trace }
```

## Folders

| Folder | README | Holds |
|---|---|---|
| `src/` | [src/README.md](src/README.md) | Modules: pure ones and the DOM pane |
| `test/` | [test/README.md](test/README.md) | Deno tests |
| `scripts/` | [scripts/README.md](scripts/README.md) | `build-examples.js` |
| `examples/` | this page | `index.json`, one circuit and one scenario per example |

### Examples

`examples/index.json` lists them as `{ id, name, circuit, scenario }`, paths relative to the file. Names say what the
circuit is ("XNOR equality check", "2:1 multiplexer"), not a textbook figure. They are drawn with the Schematic Editor's own
edit functions, so the Workbench opens them laid out (`workbench/?open=sim-examples/<id>`). The standalone page adds two
circuits from the pinned model (`bcd_to_7seg`, `comparator_2bit`). Word examples (`ripple_adder_4bit`,
`register_4bit_enable_reset`, `counter_4bit`, `rom_squares_lookup`) gather one-bit ports with `bus_concat` and read the result
with one `bus_slice` per bit. Three scenarios (`d_flipflop`, `full_adder_gates`, `nand_sr_latch`) belong to circuits from the
pinned model and are not written by the script.

## Run and test

```
quarto preview                                        # open the Simulator page
quarto run tools/simulator/test/run.js                # tests
quarto run tools/simulator/scripts/build-examples.js  # after the symbol pack or the pinned model changes
```

Standalone use: pick a circuit from **Circuit...** or press **Open circuit** and choose a circuit `.json` (an example brings
its stimulus; the page opens on the first example). Edit the grid or use a generator (clock, hold, count); each edit simulates
again. **Run** plays the trace into the log; **Pause**, **Step**, **Back**, **Reset**, **Go** (to a time), **Speed**, and
breakpoints on a signal and optional level. **Poke** appends a step that holds the inputs at the playhead with one flipped.
Every scenario edit is one undo step (Ctrl+Z, Ctrl+Y); changing the circuit clears the history.

## How to extend

| To add | Do |
|---|---|
| An example | Add a builder to `scripts/build-examples.js`, run it, commit `examples/*.json` and `index.json`. |
| A generator | `generate(scenario, kind, opts)` in `src/scenario.js`, then the button in `pane.js`. Test in `test/stimulus.test.js`. |
| An output format | A format in `src/output.js` (`logFormats`, `gridFormats`, `waveFormats`); the shared `mountOutputActions` shows it. |
| A transport command | The `command` switch in `pane.js` and the list in `index.js` `commands()`. |
| An element model | Not here. The engine is pinned: add the model to `circuit-model` and re-pin (`HOW_TO_update_a_pinned_copy.md`). |

Rules: never edit `tools/shared/src/sim/`. Colours come from theme roles (`src/simulator.css`). Every on-screen word is in
`STRINGS` in `pane.js` and `MODE_STRINGS` in `modes.js`.

## Known drift

- The earlier page said the Simulator "draws no waveform". `src/wave.js` and the waveform section of `pane.js` (WAVE2) do
  draw one.
- Said "Not yet: export to the Timing Diagram". The pane does hand every good run to the host through `sendToTiming`
  (WAVE1B).
- `src/vcd.js` is exported and tested but no pane control calls it.
