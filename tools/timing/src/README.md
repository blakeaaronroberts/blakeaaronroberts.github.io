# Timing Diagram: `src/`

ES modules. `app.js`, `canvas.js`, `shell.js` and `themewatch.js` touch the browser; the rest is DOM-free. Parent:
[../README.md](../README.md).

```mermaid
flowchart TD
  IDX["index.js<br/>meta, mount, fitsCircuit"] -->|"import() on demand"| APP["app.js<br/>mount(root, options)"]
  IDX --> WAV["wave.js"]
  IDX --> NOD["nodes.js"]
  IDX --> TRC["trace.js"]
  APP --> MOD["model.js<br/>value and every edit"]
  APP --> DRW["draw.js<br/>drawTiming, naturalSize"]
  APP --> FIT["fit.js"]
  APP --> STL["steplevels.js"]
  APP --> SEX["stepexport.js"]
  APP --> SHL["shell.js<br/>pageShell, dockShell"]
  APP --> CAN["canvas.js<br/>mountCanvas overlay"]
  APP --> THM["themewatch.js"]
  CAN --> CMD["commands.js<br/>intents, apply, perform"]
  CAN --> HIT["hit.js<br/>hitTest, arrowGuide"]
  CMD --> MOD
  HIT --> DRW
  FIG["figure.js<br/>timingSvg (no page)"] --> DRW
  FIG --> WAV
  NOD --> SEI["schematic-editor/src/index.js<br/>editorDataOf"]
```

| File | Role | DOM |
|---|---|---|
| `index.js` | `meta`, `mount` (interface wrapper), `fitsCircuit`, DOM-free exports | none at import |
| `app.js` | Wiring: storage, history, views, controls, frames, export, host methods | yes |
| `model.js` | The WaveDrom value and every edit (`addSignal`, `setCell`, `setSteps`, `paintRange`, `moveTransition`, `insertSteps`, `connect`, size and colour setters, `resetTimingLook`, `expandSubCycle`) | none |
| `wave.js` | Read WaveDrom source without eval (`parseSource`), tidy, `waveText`, `signalNames`, `SAMPLE`, `stepColumn` | none |
| `draw.js` | SVG of a diagram and its geometry (`drawTiming`, `parseEdge`, `naturalSize`, `lanesOf`) | none |
| `figure.js` | A WaveDrom text as a standalone SVG, no page (`timingSvg`, `labelsOf`): the Workbench's docked SVG export | none |
| `fit.js` | Drawn size in the editor's window (`fitSize`, `fitScale`, `MIN_STEP_SHARE`, `MIN_HEIGHT_SHARE`, `MIN_DIAGRAM_W`) | none |
| `nodes.js` | Labelled nodes of a circuit file (`nodesOf`, `starterLines`, `unknownNames`, `framesIn`); the file is untrusted, parsed as data, names matched by a safe pattern, count capped | none |
| `steplevels.js` | A lane's level in each step, honouring `period`, `phase`, `delay` (`stepLevels`) | none |
| `trace.js` | A `trace/0.1` as a WaveDrom value (`fromTrace`, `traceSignals`) | none |
| `stepexport.js` | Per-step export plan and captions (`stepExportPlan`, `stepCaption`, `withStepCaption`, `untypesetLabels`) | none |
| `hit.js` | What a point on the drawing is over (`hitTest`, `arrowGuide`) | none |
| `commands.js` | Intents for the drawn diagram: `KEYMAP`, `intentForKey`, `intentForPointer`, `apply`, `perform`, grips, menus | none |
| `canvas.js` | The overlay on the Diagram view: click, drag, keyboard grid, name editing, lane moves, arrows | yes |
| `shell.js` | The two layouts: `pageShell`, `mountPage`, `dockShell`, `dockSettings`, `viewTabs` | yes |
| `floatfields.js` | Puts the shared floating label on every `<input data-float="...">` | yes |
| `picker.js` | The value a colour input shows: a hex colour, else the page's ink | none |
| `themewatch.js` | `watchTheme(doc, onChange, { wait: 60, scopes })` | yes |
| `timing.css` | Theme roles only | |

Every layout carries the same hooks (classes, `data-do`, `data-size`), so `app.js` drives either. The hit test reads only
`drawTiming`'s geometry; the overlay never changes the value itself, it asks the host's `show`.
