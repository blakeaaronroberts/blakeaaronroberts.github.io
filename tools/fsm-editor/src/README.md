# FSM Editor: `src/`

ES modules; every file except `config.js` (file picker in Open), `panes.js`, `output.js` (clipboard, location) and
`index.js` `mount` is DOM-free. Parent: [../README.md](../README.md).

```mermaid
flowchart TD
  IDX["index.js"] --> CFG["config.js<br/>createConfig(pack)"]
  CFG --> DOC["doc.js"]
  CFG --> ARC["arcs.js"]
  CFG --> DRAW["draw.js"]
  CFG --> PAN["panes.js<br/>Machine, Encoding, Tables, Equations"]
  CFG --> OUT["output.js<br/>Output pane"]
  CFG --> FIL["files.js<br/>outputs as text"]
  CFG --> TAB["tables.js (LaTeX)"]
  PAN --> TBD["tabled.js"]
  PAN --> EQ["equations.js"]
  EQ --> EXC["excitation.js"]
  EQ --> TBD
  TBD --> ANA["analysis.js"]
  FIL --> CIR["circuit.js"]
  FIL --> SV["sv.js"]
  FIL --> STP["steps.js"]
  FIL --> TIM["timing.js"]
  CIR --> ANA
  CFG --> LBL["labels.js"]
  CFG --> LAY["layout.js"]
  IDX -.-> REV["reverse.js"]
  REV --> SV
  EQ -.-> FRE["fromeq.js"]
```

| File | Role |
|---|---|
| `index.js` | `meta`, `mount`, DOM-free exports. Wraps the core editor with the `fsm` format. |
| `config.js` | The editor core's config: `STRINGS`, `STATE_PICK = 4`, `ARC_PICK = 6`, `createConfig(pack)`, `config`. State and arc kinds, modes, buttons, copy and paste, exports. |
| `doc.js` | Document and every edit (`addState`, `moveState`, `removeState`, `renameState`, `addArc`, `setWhen`, `setMachine`, `setOptions`, `setSource`, `setEncoding`, `setCode`), `toFsm`, `fromFsm`, `parse`, `serialize`, `problems`, layout and options text. `FORMAT = "fsm-diagram/0.3"`, `GRID = 10`, `RADIUS = 70`. |
| `arcs.js` | Arc geometry worked out at draw time (`geometry`, `entryArrow`, `distToArc`, `arrowAt`). |
| `draw.js` | SVG of the diagram (`diagramSvg`, `diagramBody`), `typesetNeeded`, `labelBox`, `plainPack`. |
| `layout.js` | `untangle(doc)`: moves as few states as it can so that no two arcs cross and no arc runs through a state. |
| `labels.js` | Arc label modes: `expression` or `vector` (`patternsOf`, `expressionOf`, `convertLabel`). |
| `analysis.js` | `analyze(doc)` (overlaps, unspecified inputs, problems), `flags`, `flagText`, `conditionOf`. |
| `tabled.js` | State and transition tables as data (`stateTable`, `transitionTable`), and `tableToDoc` for a typed table. |
| `tables.js` | The same tables as LaTeX (`tablesOf`, `tablesLatex`, `latexOf`). |
| `excitation.js` | D, JK, T, SR rules and tables (`FLIPFLOPS`, `PINS`, `excite`, `apply`, `excitationTable`). |
| `equations.js` | Next-state and output equations, raw and minimised (`toEquations`, `expressions`, `equationTexts`). |
| `fromeq.js` | Typed equations back into a document (`fromEquations`). |
| `sv.js` | SystemVerilog out (`toSv`) and back in (`fromSv`, text `toSv` wrote only). |
| `steps.js` | Worked solution (`stepsOf`, `stepsMarkdown`). |
| `timing.js` | A machine run on an input sequence (`parseSequence`, `runSequence`, `timingData`; `MAX_CYCLES = 256`). |
| `run.js` | The Run pane (`createRun`): steps through a sequence, marks the current state; one session per mounted editor. |
| `gaps.js` | `fixGaps(doc, state, how)` closes a state's unspecified inputs; `changeKind(doc, kind)` carries outputs between Moore and Mealy. |
| `circuit.js` | `circuitOf(doc, options)`: D flip-flops and gates via the suite's `toCircuit`. Throws a sentence when it cannot. |
| `files.js` | Every derived output as text (`exportItems`, `extraFiles`, `timingWave`, `circuitText`, `stateCsv`, ...). |
| `reverse.js` | A circuit or SystemVerilog read into a document (`docOfCircuit`, `docOfSv`, `docOfText`, `docOfHandoff`, `openHandoff`). |
| `panes.js` | Rail panes: `machinePane`, `encodingPane`, `tablesPane`, `equationsPane`, and `guard` (ask before overwriting a typed source). |
| `output.js` | The Output pane: Copy, Download, hand-off to Schematic and Timing (`createOutputPane`, `circuitHandoff`, `timingHandoff`). |
| `fsm-editor.css` | Theme roles only. |

Rules: every edit returns a new document; one edit is one Undo step. The pinned logic (`shared/src/logic/model/`) is
read-only here.
