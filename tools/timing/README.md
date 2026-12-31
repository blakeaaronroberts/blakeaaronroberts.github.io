# Timing Diagram (tool)

A timing diagram kept as WaveDrom-format data, with a step editor, a drawn-diagram editor (an overlay on the SVG) and its
own vector drawing. One copy of the code, used in two places: the standalone page
([`tools/timing-diagram/`](../timing-diagram/README.md), which holds only `index.qmd`) and the pane docked in the Workbench
(`tools/figure-editor/`). Its tool id is `timing-diagram`; its code folder is `tools/timing/`.

Status: draft. Written from the source on 2026-12-16; where this page and the code disagree, the code wins.

## Position in the hierarchy

```mermaid
flowchart TD
  WB["figure-editor (Workbench)<br/>docks it: mount(el, { embedded, docked, onSend, ... })"] --> IDX
  PAGE["timing-diagram/index.qmd"] --> IDX
  SIMT["simulator<br/>(host calls load('trace', text) via sendToTiming)"] -.-> WB
  FSMT["fsm-editor Output pane<br/>writes timing-diagram/source"] -.-> LS
  subgraph TIM["tools/timing"]
    IDX["src/index.js<br/>meta, mount, fitsCircuit, exports"]
    APP["src/app.js<br/>wiring, history, storage"]
    MODEL["model.js, wave.js, trace.js,<br/>nodes.js, fit.js, steplevels.js"]
    DRAW["draw.js, figure.js, stepexport.js"]
    INTER["hit.js, commands.js, canvas.js<br/>(draw-the-diagram editing)"]
    SHELL["shell.js<br/>pageShell, dockShell"]
  end
  SE["schematic-editor<br/>index.js: editorDataOf"]
  SH["shared: tool.js, history.js, editor/shell,<br/>embed.js, frame.js, output-actions.js"]
  LS[("localStorage<br/>timing-diagram/source")]
  IDX --> APP --> MODEL
  APP --> DRAW
  APP --> INTER
  APP --> SHELL
  IDX --> MODEL
  MODEL --> SH
  SHELL --> SH
  MODEL --> SE
  APP --> LS
```

- **Depends on:** `tools/shared` (mount interface, `history.js`, shell, embed, frame, output actions, `svlabels.js`) and the
  Schematic Editor **only through** `tools/schematic-editor/src/index.js` (`nodes.js` imports `editorDataOf`). The page also
  loads the Schematic Editor's `editor.css`.
- **Depended on by:** the Workbench (docks it), the Schematic Editor (hand-off keys), the FSM Editor (writes `timing-diagram/source`), the Figure Editor's figures and slides (`timingSvg`, `drawTiming`), and project files (read the `source` key).
- It imports no simulator code. A simulator trace arrives as text through `load("trace", ...)`.

## Mount contract

```js
export const meta = {
  id: "timing-diagram",
  name: "Timing Diagram",
  interface: 1,
  reads: ["wavedrom", "trace"],
  writes: ["wavedrom"],
  options: ["embedded", "links", "storage", "docked", "onSend", "onStatus", "onChange", "onFrameChange", "betaFeatures", "controlsRoot", "viewTabsRoot", "storageKey", "sendKey", "editorKey", "mergeConnectedNodes", "allowTexSignalNames", "typesetSignalNames", "texSignalName", "signalLabel", "onSignalLabel", "onRenameNode", "onLinkedUndo", "onLinkedRedo"],
  cannotShow: [],
};

const tool = await mount(element, { storage, embedded, ...the module's own options })
```

| Member | Behaviour |
|---|---|
| `load("wavedrom", text)` | `parseSource` (WaveDrom is read as data, never evaluated). Throws the parser's error on bad text. No `change` echo. |
| `load("trace", trace)` | A `trace/0.1` as JSON text or object; `fromTrace` makes lanes. The look starts from defaults. |
| `save("wavedrom")` | The tidy WaveDrom text (`raw.source`). |
| `on` / `off` | `change` (`{ format: "wavedrom", text, origin }`), `status` (`{ text, error }`), `frame` (`{ index }`). |
| `command(name)` | `new`, `export` (SVG), `exportPng`, `fit`. Others throw. |
| `commands()` | `["new", "export", "exportPng", "fit"]` |
| `panes()` | `[]` |
| `destroy()` | Empties the element (and disposes listeners through the module's `destroy`). |
| Module methods | Kept on the returned object for the host: `render`, `setCircuit(text)`, `clear`, `fit`, `showView`, `exportSvg`, `exportFrame`, `exportAssets()`, `exportPng`, `setFrame(i)`, `setSelectedNodes(names)`, `setSignalLevels`, `getSignals`, `setCalculatedLevels(updates)`, `refreshNames()`, `frame`, `source` (get and set), `value`. |

Options beyond the common ones: `docked` (the compact layout inside a host; `embedded` sets it), `onSend`, `onStatus`,
`onChange`, `onFrameChange` (callbacks, called alongside the events), `controlsRoot` and `viewTabsRoot` (host bars that hold the
controls and the Diagram and Source tabs), `storageKey`, `sendKey`, `editorKey` (see Storage), `mergeConnectedNodes`,
`allowTexSignalNames`, `typesetSignalNames`, `texSignalName`, `signalLabel`, `onSignalLabel`, `onRenameNode`, `onLinkedUndo`,
`onLinkedRedo` (the host's circuit side of a signal label or net rename, W3 and FX2, FX3), `betaFeatures` (default `true`).
`siteLinks` is `false` in an embed (`isDisconnected`): no link out, and the Workbench's figure is neither read nor cleared.

DOM-free exports from `src/index.js`:

```js
export function fitsCircuit(source, circuitText, { mergeConnected = true, allowTexNames = true } = {})
export { drawTiming, parseEdge } from "./draw.js";
export { arrowHeadSizeOf, arrowLabelSizeOf, edgeLineWidthOf, edgeStylesFor, lineWidthOf, signalNameSizeOf, textSizeOf } from "./model.js";
export { labelsOf, timingSvg } from "./figure.js";
export { fromTrace, traceSignals } from "./trace.js";
```

`fitsCircuit` answers "does this diagram belong to this circuit": true when every named signal is a node of the circuit, or the
diagram names none.

### Storage keys

| Key | Holds |
|---|---|
| `<storage>source` (default `timing-diagram/source`) | The diagram as tidy WaveDrom text. Every change (edit, import, load, undo, clear) writes it; Slides, projects and exports read it. |
| `<storage>send` (default `timing-diagram/send`) | `{ svg, w, h, signals, source, at }` written by the docked pane for the Workbench's slide. |
| `<storage>rail` | The open rail pane (page only). |
| `figure-editor/autosave` (`editorKey`) | **Read only.** The Workbench's circuit, to take node names; in an embed it is `embed/schematic-editor/autosave`. |

## File formats

| Format | Direction | Notes |
|---|---|---|
| WaveDrom JSON (`wavedrom`) | in, out | Only the standard `period`, `phase` and `hscale` keys are used, so the saved source renders the same in WaveDrom. Source may be a JS object literal; it is read as data. |
| `trace/0.1` | in | One character per trace step, repeats as dots, `X` and `Z` as `x` and `z`. Nets and ports become lanes; element outputs such as `U1.Q` are left out; a word's bits are separate lanes; step labels go to the head's tock row. |
| SVG, PNG | out | `drawTiming` SVG; PNG at 300 dpi. Per-step export: `stem-01.svg`, `stem-01.png`, ... (`stepexport.js`). |

The diagram is a WaveDrom value `{ signal: [...], config: {...}, edge: [...] }`. Size and look settings sit in `config` and
survive a load (Reset look clears them): `tickSize`, `dataSize`, `signalNameSize`, `arrowLabelSize`, `headSize`, `footSize`,
`imageScale` (0.25 to 4), `grid` (a line at each step boundary), `tickAbove`, `lineWidth`, `textColours`, and colours.

### Spacers, data colours, labels and tags

- **Spacer lane.** `+ Spacer` adds an empty lane, `{}` in the source: a gap between groups of signals. It has no name and
  takes no steps.
- **Data colours.** WaveDrom has seven filled data styles, the wave characters `3` to `9`. The Colours controls set each one
  (`config.dataColours`, seven `#RRGGBB` values or empty for the theme's colour). A data value's text is in the lane's `data`.
- **LaTeX labels.** Signal names, tick labels, data labels and arrow labels may hold TeX between `$` signs. MathJax typesets
  them; an export waits until every label is set.
- **Level tags.** The schematic's level tags show the level of the frame in view. Selecting a step here selects that frame.
- **Calculated cells.** The rules and limits of "Calculate timing from schematic" are in the
  [Schematic Editor README](../schematic-editor/README.md#calculate-timing).

### Half and quarter cycles

Set a signal's Period to 0.5 or 0.25. WaveDrom draws `2 x period x hscale` 20 px bricks per wave character, so a period that
would leave a part brick raises `config.hscale` (never lowers it); 0.25 sets hscale 2. WaveDrom's `<...>` syntax loads and
draws as period 0.5 (`expandSubCycle` in `model.js` rewrites the lane as plain characters). Editing steps of a lane that still
holds `<...>` is not supported.

## Data flow

```mermaid
flowchart LR
  A["load('wavedrom')"] --> PS["wave.parseSource<br/>fromWaveDrom"]
  B["load('trace')"] --> FT["trace.fromTrace"]
  C["Source view: Use this source"] --> PS
  D["Workbench: setCircuit(text)<br/>setFrame(i)"] --> NOD["nodes.nodesOf<br/>steplevels.stepLevels"]
  PS --> V[("value<br/>WaveDrom object")]
  FT --> V
  NOD -->|"calculated cells"| V
  ED["step editor, canvas overlay<br/>(commands.apply)"] -->|"pure edits in model.js"| V
  V -->|"history.record"| H["shared history"]
  V --> DR["draw.drawTiming<br/>fit.fitSize"]
  DR --> SVG["Diagram view, SVG, PNG,<br/>step export, slide"]
  V -->|"waveText on every commit"| LS[("localStorage<br/>source")]
  V -->|"change"| HOST["host"]
```

- Every edit is a pure function on the value (`model.js`); undo is the shared `history.js`; every edit is one Undo step and a
  load clears the history (except Use this source in the Workbench dock, which is one Undo step).
- **Size is a layout input** (`fit.js`): steps and lanes are re-spaced to the window, text keeps its size, lines keep their
  weight. Steps narrow to 40% of natural width and lanes to 60% of height; below that the view scrolls.
- **Calculated cells.** A cell filled from the schematic's frames or from "Calculate timing" is marked calculated
  (`isCalculatedCell`); a hand edit makes it a hand cell. `steplevels.js` reads a lane's level in each step, with `period`,
  `phase` and `delay`; a pulse character is high for the first half of its width.
- **Draw-the-diagram editing (E3, beta features, default on).** `hit.js` maps a point to a target from `drawTiming`'s geometry
  so hit testing cannot drift from the drawing. `commands.js` turns targets and keys into intents; `apply()` gives the next
  value and a status line; `perform()` adds history. `canvas.js` is the overlay; it is never inside the SVG, so exports are
  unchanged. Blake's click rule (2026-12-03): a left click cycles a step's level (0, 1, X, Z, data); a right click or
  Shift+F10 opens a menu where any WaveDrom character can be picked.
- **Theme.** `themewatch.js` calls `onChange` once, 60 ms after the last light or dark change, because the site's toggle swaps
  the body class and the stylesheets one after the other (BUG1).

```mermaid
sequenceDiagram
  participant H as Host (Workbench)
  participant I as index.js
  participant A as app.js
  participant T as trace.js
  participant L as localStorage
  H->>I: load("trace", traceText)
  I->>T: fromTrace(JSON.parse(text))
  T-->>I: { signal, head? }
  I->>A: raw.source = JSON.stringify(value)
  A->>A: parseSource, resetTimingLook(keepSizes), load(value)
  A->>L: set source = waveText(value)
  A-->>H: change { format: wavedrom } (not emitted for this load)
```

## Page and dock

One `app.js` serves the standalone page and the Workbench dock; only the shell (`shell.js`) differs. The page is drawn by the
shared shell (`createShell`, `mountPage`): tabs and cycles in the toolbar, Appearance (size first), Slide and About as rail
panes (open pane saved under `<storage>rail`). The dock offers the same edit options, with Export in the host's menu and the
Edit tab retired in the Workbench. Dock additions: `+ Spacer`; in the Source view the shared button row
(`tools/shared/src/source-buttons.js`: Use this source, Upload source, Clear, Save source, Copy), New, and Open trace; in the
Size pane Fit, Natural size and Fit to slide. On a touch screen each change and the end carry a 44 px grip. Needs
`shared/editor-shell.css`.

## Folders

| Folder | README |
|---|---|
| `src/` | [src/README.md](src/README.md) |
| `test/` | [test/README.md](test/README.md) |

## Run and test

```
quarto run tools/timing/test/run.js
quarto preview            # then open tools/timing-diagram/
```

## How to extend

| To add | Do |
|---|---|
| An edit | A pure function in `model.js` with a test; an intent in `commands.js` (`apply`) if it is on the drawing; a control in `app.js`. |
| A look setting | A getter (`xOf`), a setter (`setX`) in `model.js` stored in `config`; read it in `draw.js`; clear it in `resetTimingLook`. |
| A key or click rule | `KEYMAP` and `intentForKey` / `intentForPointer` in `commands.js`; add a test in `commands.test.js`. |
| An import format | A DOM-free reader like `trace.js` (returns a WaveDrom value), a branch in `index.js` `load`, and `meta.reads`. |
| A hosted option | Add the name to `meta.options` and read it in `app.js`'s `mount` parameters. |

Rules: WaveDrom source is data and is never evaluated. The tool imports the Schematic Editor only through its `index.js`.
Colours and fonts from `themes/` (roles `--fig-*`).

## Known drift


- Two near-copies of the drawing exist by design: `app.js` draws for the screen (roles from CSS, size from its window) and
  `figure.js` draws the Workbench's SVG export; the Figure Editor's figures test compares them.
- `themewatch.js` duplicates `tools/slides/src/themewatch.js` (engineer review REV1).
