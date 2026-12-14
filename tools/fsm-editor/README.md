# FSM Editor

Draw a finite-state machine: states as circles, arcs as transitions. A configuration of the shared editor core
(`tools/shared/src/editor/`), like the Block Diagram.

**Run:** open `tools/fsm-editor/index.qmd` (quarto preview), or `mount(element, { storage })` from `src/index.js`.
**Test:** `deno run -A tools/fsm-editor/test/run.js`.

- **Reads and writes:** `fsm` (fsm/0.1 JSON). Positions are not in fsm/0.1; they go in `fsm-layout.json` (`fsm-layout/0.2`, with arc corners; 0.1 still read;,
  `{ schema, states: { <id>: [x, y] } }`) inside the project ZIP. A machine without positions is laid out by `fsmdiagram.js`.
- **Moore or Mealy** is the machine's `kind`. Moore outputs sit on states, Mealy outputs on arcs.
- **Arcs** store no ports: rims, bends for two-way pairs and loops are worked out when drawn (`src/arcs.js`).
- **Exports:** SVG, PNG, LaTeX (figure plus state-encoding and transition tables), project ZIP
  (`fsm.json`, `fsm-layout.json`, `<name>_fsm.svg`, and `<name>_fsm.tex` when the machine is complete).
- **Files:** `doc.js` (document and edits), `arcs.js` (geometry), `draw.js` (SVG), `tables.js` (LaTeX), `config.js`, `index.js`.

## fsm-diagram/0.3 and tables (FSM2.1, FSM2.2; logic only)
- `doc.js`: format `fsm-diagram/0.3` (reads 0.1 with defaults, and 0.2; arcs may carry corners `via`). `machine.options` (clockEdge, resetStyle, resetLevel, unused, registeredOutputs) and `source` live here, not in fsm/0.1 (`optionsText` gives `fsm-options.json`). Edits: `setOptions`, `setSource`, `setLabelMode`, `setArcDontCare`.
- `analysis.js`: `analyze(doc)` (cached per document): overlaps, unspecified, problems; `flagText`.
- `tabled.js`: `stateTable`, `transitionTable` (equals the model's `toTable` when complete), `tableToDoc`.
- Tests: `quarto run tools/fsm-editor/test/run.js`.

## Logic modules (FSM2, no UI yet)
- `excitation.js`: D, JK, T, SR excitation rules and tables. `equations.js`: next-state and output equations (raw and minimized). `fromeq.js`: equations back into a document. `sv.js`: SystemVerilog out (`toSv`) and back in (`fromSv`, reads only text `toSv` wrote).
- A state's `dontCares` (input patterns such as `0-`) mark unspecified rows as don't cares: no flag, `dontcare` status in the table.
- Tests: `quarto run tools/fsm-editor/test/run.js`.
- Export window (SHELL1.5): Export button or Ctrl+Enter; Figures (`<id>_fsm.svg|png`, slide frame `_slide`) and Project (ZIP). Provider: shared `editor/shell/export-provider.js`; test `test/export.test.js`.

## Output pane and exports (FSM2.10, FSM2.11)
- `output.js`: the Output rail pane. Each output has Copy and Download (PNG too for the two images); the circuit opens in the schematic page through the shared hand-off store (`handoff.js`); the timing source (WaveDrom, from an input sequence) is written to `timing-diagram/source` and the Timing Diagram opens. Export all downloads the project ZIP.
- `files.js`: the outputs as text: circuit JSON, SystemVerilog, worked steps (Markdown), equations and tables as LaTeX, state and transition tables as CSV, equations and tables as SVG, timing JSON. Inputs: the document. Outputs: text or a sentence saying why not.
- Project ZIP adds `fsm-options.json` and, for a complete machine, `<name>_fsm.sv`, `_fsm_circuit.json` (when D flip-flops and default options allow), `_fsm_steps.md`, `_fsm_equations.tex|svg`, `_fsm_tables.tex|svg`, `_fsm_state_table.csv`, `_fsm_transition_table.csv`.
- Downloads and Export all wait for the typeset queue and refuse while a label is untypeset (core rule). Copy does not.
- Core change (additive): a rail pane's `onAction` gets a fourth argument `{ say, download, settled, exportAll, name }`; `createExports` returns `settled`.
