# Simulator

The circuit's simulation with a terminal-style log, a stimulus grid and transport controls (run, pause, step, back,
reset, speed, run to time, breakpoints). A module in the suite's tool interface (`tools/shared/src/tool.js`, interface 1).
It runs the pinned engine (`tools/shared/src/sim/`, never edited here) and plays back the finished `trace/0.1`; it is
separate from the Timing Diagram and draws no waveform. Plan: [proposals/sim1-simulator-plan.md](../../proposals/sim1-simulator-plan.md).

- **One circuit.** The pane keeps no circuit of its own: its host hands it the circuit with `load("circuit", text)`
  after each edit. The Workbench shows it as the Simulator section; `tools/simulator/index.qmd` mounts it alone.
- **Dock (SHELL2.13).** `mount(element, { dock: "host" })` leaves out the stimulus column; `panes()` returns `{ id, title, element }`
  for Stimulus, Start state and forces, and Breakpoints (`<details class="fe-pane sim-pane" data-pane data-title>`) for the host's
  flyout. The host adds `data-views`. The default, `own`, is unchanged and `panes()` is empty. There is no shell of its own.
- **Embed.** When disconnected (`isDisconnected`, `shared/src/embed.js`) storage goes under `embed/` and the automatic trace handoff to Timing is left out.
- **State.** The page holds UI state only (cursor, speed, filter, breakpoints). The trace is the single source, so any edit
  of the circuit or the scenario simulates again and the cursor stays at the same time.
- **Coverage.** Whatever `describe(circuit)` lists as not simulated is named in the log ("has no simulation model"),
  never skipped silently. The pane also keeps one standing line (`notYetText`, `NOT_YET` in `log.js`; a test checks it against `describe()`).
- **Words (SIM1.5, model-v0.18.0).** The engine simulates one signal per bit (`net.0`, `U1.S_0`; the scenario drives one-bit ports).
  `words.js` finds each run of bits, and ports or nets named `X_0`, `X_1` ..., and the log shows it as one line,
  `t=4  sum[3:0]  0011 -> 0101  (0x3 -> 0x5)`; the grid adds a word column after a run of input bits. Display only: the trace and the
  scenario stay per bit. A memory's words are in the trace only with `params.trace: "words"`.

## How to run

1. Open the Simulator page (`tools/simulator/`), or the Simulator section of the Workbench (it uses the circuit you drew).
2. Standalone: pick a circuit from the **Circuit...** list, or press **Open circuit** and choose a circuit `.json`. An example brings its own stimulus.
   The page opens on the first example, so Run works at once. If that load fails, Run says no circuit is loaded in the status line.
3. Edit the stimulus grid (one row per step, one column per input) or use a generator (clock, hold, count). Each edit simulates again at once.
4. Press **Run** to play the finished trace one step at a time into the log. **Pause** stops, **Step** and **Back** move one step, **Reset** returns to the start, **Go** jumps to a time. **Speed** sets the pace; breakpoints stop the run.

**Inputs:** a circuit (`.json`, from the Schematic Editor) and a scenario (the stimulus grid; saved as JSON).
**Outputs:** the log, the waveform view, a scenario and a `trace/0.1` (copy or export as text, LaTeX, Markdown, SVG, PNG). Inside the Workbench every good run also goes to the Timing Diagram.

| File | What | DOM |
|---|---|---|
| `src/playback.js` | Cursor over a trace: step, back, reset, seek, run to a time, step by scenario step, breakpoints | none |
| `src/log.js` | Trace to terminal-style lines (a word's bits as one line); filter; the bug report (scenario and trace as JSON); what does not simulate | none |
| `src/words.js` | Finding words among signals and inputs; binary and hex text | none |
| `src/scenario.js` | Stimulus grid model: new scenario, cells, steps, generators (clock, hold, count), start state (`initial`), forces (`force`), poking an input, fit to a circuit, run | none |
| `src/history.js` | Undo and redo of whole scenarios for the grid (bounded) | none |
| `src/pane.js` | The pane: transport, stimulus grid, log view | browser |
| `src/index.js` | `meta` and `mount` (formats read: circuit, scenario; written: scenario, trace) | none at import |
| `src/simulator.css` | Theme roles only | |
| `examples/` | Example circuits (drawn with the editor's own edit functions, so the Workbench opens them laid out), a scenario for each, and `index.json` (the list) | data |
| `scripts/build-examples.js` | The only writer of `examples/*.json` except the two scenarios for pinned-model circuits | script |

Word examples (`ripple_adder_4bit`, `register_4bit_enable_reset`, `counter_4bit`, `rom_squares_lookup`) gather one-bit ports with `bus_concat` and read the result with one `bus_slice` per bit.
Examples are named by what they are ("XNOR equality check", "2:1 multiplexer"), not by a textbook figure. The standalone page
lists them in its circuit picker (a circuit and its scenario load together) and links each to the Workbench
(`workbench/?open=sim-examples/<id>`). The pane also prints which element types in the circuit have no model
(`coverageText`, from `describe()`).

**Commands** (repository root, Quarto's bundled Deno)

```
quarto run tools/simulator/test/run.js
quarto run tools/simulator/scripts/build-examples.js     # after the symbol pack or the pinned model changes
```

**Start state, forces, poking, undo (SIM1.4).** The grid header sets `initial` (the stored state of a flip-flop or latch before step 0)
and `force` (a net held at a level over steps); the engine judges them, and the pane drops ones whose element or net has left the
circuit. The Poke row shows each input's level at the playhead; clicking one appends a step that holds those values with that
input flipped, and moves the playhead to it. Every scenario edit is one undo step (Undo, Redo, Ctrl+Z, Ctrl+Y); changing the circuit clears the history.
The Workbench opens an example's scenario with its circuit (`?open=sim-examples/<id>`; the editor's `openScenario` option).

Not yet: export to the Timing Diagram,
elements the engine does not model (see the plan's coverage audit).

## Copy and export (EX1C)

`src/output.js` builds LaTeX, Markdown, SVG and PNG for the whole-run log and the stimulus grid, read at each click, for the shared `mountOutputActions`. Test: `test/output.test.js`. Log LaTeX/Markdown are verbatim/fenced text; the grid is a `tabular`/pipe table. The simulator draws no waveform, so there is no trace image.
