# Simulator: `src/`

ES modules. Only `pane.js` touches the browser; `index.js` has no DOM at import. Parent: [../README.md](../README.md).

```mermaid
flowchart TD
  IDX["index.js<br/>meta, mount, storageFor"] --> PANE["pane.js<br/>createPane(element, options, hooks)"]
  IDX --> SCN
  PANE --> SCN["scenario.js<br/>grid model, run()"]
  PANE --> PB["playback.js<br/>createPlayback(trace)"]
  PANE --> LOG["log.js<br/>logLines, bugReport"]
  PANE --> HIS["history.js<br/>createHistory(limit)"]
  PANE --> WAVE["wave.js<br/>lanes, view, waveSvg"]
  PANE --> OUT["output.js<br/>logFormats, gridFormats, waveFormats"]
  PANE --> MOD["modes.js<br/>domain-mode sentences"]
  LOG --> WORDS["words.js"]
  LOG --> PB
  WAVE --> WORDS
  OUT --> WAVE
  OUT --> WORDS
  SCN --> ENG["shared/src/sim<br/>simulate, describe, MODELS"]
  VCD["vcd.js<br/>traceToVcd (unused by pane)"]
```

| File | Role | DOM | Public functions |
|---|---|---|---|
| `index.js` | `meta`, `mount`, `storageFor`; maps interface calls onto the pane | none at import | `meta`, `mount`, `storageFor` |
| `pane.js` | The pane: transport, stimulus grid, start state and forces, breakpoints, log, waves, example picker, storage | yes | `STRINGS`, `createPane(element, options, hooks)` |
| `playback.js` | Cursor over a finished trace; nothing is simulated here | none | `instantsOf(trace)`, `createPlayback(trace)`: `next`, `prev`, `reset`, `last`, `seek`, `runTo`, `nextStep`, `prevStep`, `level`, `levels`, `addBreakpoint({ signal, level? })`, `removeBreakpoint` |
| `scenario.js` | Stimulus grid model; every edit returns a new scenario | none | `inputsOf`, `newScenario`, `fit`, `toGrid`, `fromGrid`, `setCell`, `setDuration`, `setLabel`, `addStep`, `removeStep`, `generate`, `setInitial`, `setForce`, `removeForce`, `pokeInput`, `stateElements`, `forceNets`, `parse`, `stringify`, `run` |
| `log.js` | Trace to terminal-style lines; bug report; coverage text | none | `logLines`, `shownAt`, `logText`, `bugReport`, `coverageText`, `noModelNote`, `NOT_YET`, `notYetText` |
| `words.js` | Finds words among signals and inputs; binary and hex text | none | `signalWords`, `inputWords`, `wordText`, `hexOf`, `showWord`, `showChange`, `isOutputSignal` |
| `history.js` | Bounded undo and redo of whole scenarios | none | `createHistory(limit = 200)`: `push`, `undo`, `redo`, `canUndo`, `canRedo`, `clear` |
| `wave.js` | Waveform model and SVG | none | `defaultSignals`, `createSelection`, `lanesOf`, `createView`, `instantOfStep`, `waveSvg`, `THEME_PAINT`, `FIG_TOKENS`, `paintFrom` |
| `output.js` | Copy and export formats for the shared `mountOutputActions` | none (PNG via shared rasteriser on demand) | `logFormats`, `gridFormats`, `waveFormats`, `gridTable`, `logLatex`, `logMarkdown`, `logSvg`, `gridLatex`, `gridMarkdown`, `gridSvg`, `wholeRun` |
| `modes.js` | Sentences shown in a Workbench domain mode instead of the "has no ..." lines | none | `MODE_STRINGS`, `modeOf`, `modeNote` |
| `vcd.js` | A `trace/0.1` as VCD text (ns, or ps when a time is fractional) | none | `traceToVcd` |
| `simulator.css` | Theme roles only | | |

## Contracts worth knowing

```js
// playback.js: an instant is a time at which something happens
{ t, step, stepStart, changes: [{ signal, value, prev }] }

// scenario.js: the grid the pane edits
toGrid(scenario)    // { inputs, rows: [{ label, duration, cells }] }
fromGrid(grid, base) // back to a scenario, compressed (only changed inputs per step)

// log.js: a log line
{ kind, index, t, text }   // index -1 = header or note, always shown
```

- The pane takes a `hooks` object: `{ scenario(s), trace(t) }`. `index.js` turns each call into a `change` event with
  `gate.report`, so nothing is emitted during a `load`.
- `pane.js` holds a `store` wrapper over `localStorage` that never throws and does nothing without a prefix.
- The pinned engine is read through `scenario.js` only (`simulate`, `describe`, `MODELS`).
