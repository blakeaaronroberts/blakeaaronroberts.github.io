# Simulator

The circuit's simulation with a terminal-style log, a stimulus grid and transport controls (run, pause, step, back,
reset, speed, run to time, breakpoints). A module in the suite's tool interface (`tools/shared/src/tool.js`, interface 1).
It runs the pinned engine (`tools/shared/src/sim/`, never edited here) and plays back the finished `trace/0.1`; it is
separate from the Timing Diagram and draws no waveform. Plan: [proposals/sim1-simulator-plan.md](../../proposals/sim1-simulator-plan.md).

- **One circuit.** The pane keeps no circuit of its own: its host hands it the circuit with `load("circuit", text)`
  after each edit. The Workbench shows it as the Simulator section; `tools/simulator/index.qmd` mounts it alone.
- **State.** The page holds UI state only (cursor, speed, filter, breakpoints). The trace is the single source, so any edit
  of the circuit or the scenario simulates again and the cursor stays at the same time.
- **Coverage.** Whatever `describe(circuit)` lists as not simulated is named in the log ("has no simulation model"),
  never skipped silently. Wide (`bits`) pins need a word model in circuit-model first (see the plan).

| File | What | DOM |
|---|---|---|
| `src/playback.js` | Cursor over a trace: step, back, reset, seek, run to a time, step by scenario step, breakpoints | none |
| `src/log.js` | Trace to terminal-style lines; filter; the bug report (scenario and trace as JSON) | none |
| `src/scenario.js` | Stimulus grid model: new scenario, cells, steps, generators (clock, hold, count), fit to a circuit, run | none |
| `src/pane.js` | The pane: transport, stimulus grid, log view | browser |
| `src/index.js` | `meta` and `mount` (formats read: circuit, scenario; written: scenario, trace) | none at import |
| `src/simulator.css` | Theme roles only | |
| `examples/` | Example circuits (drawn with the editor's own edit functions, so the Workbench opens them laid out), a scenario for each, and `index.json` (the list) | data |
| `scripts/build-examples.js` | The only writer of `examples/*.json` except the two scenarios for pinned-model circuits | script |

Examples are named by what they are ("XNOR equality check", "2:1 multiplexer"), not by a textbook figure. The standalone page
lists them in its circuit picker (a circuit and its scenario load together) and links each to the Workbench
(`workbench/?open=sim-examples/<id>`). The pane also prints which element types in the circuit have no model
(`coverageText`, from `describe()`).

**Commands** (repository root, Quarto's bundled Deno)

```
quarto run tools/simulator/test/run.js
quarto run tools/simulator/scripts/build-examples.js     # after the symbol pack or the pinned model changes
```

Not yet: initial state and forces in the grid, poking an input to append a step, export to the Timing Diagram,
elements the engine does not model (see the plan's coverage audit).
