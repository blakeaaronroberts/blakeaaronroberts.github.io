# Schematic Editor

The drawing pane of the suite. Place elements from the pinned symbol pack, wire them, label them with TeX, set or
calculate logic levels in named frames, and export the figure. It is a tool on the shared mount interface
(`tools/shared/src/tool.js`, interface 1). It has its own page (`tools/schematic-editor/index.qmd`) and is the base of
the Workbench (`tools/figure-editor/`), which mounts it and lends it the other tools.

Status: draft. Written from the source on 2026-12-16; where this page and the code disagree, the code wins.

## Position in the hierarchy

Other tools import **only** `src/index.js`. A test (`tools/shared/test/boundary.test.js`) fails if one tool imports another
tool's internals.

```mermaid
flowchart TD
  FE["figure-editor (Workbench)<br/>mounts the editor, injects parts"]
  TD["timing, slides, logic/function-lab<br/>(import index.js)"]
  SIMB["simulator/scripts/build-examples.js<br/>(imports pack.js, doc.js: known violation, E4)"]
  subgraph SE["tools/schematic-editor"]
    IDX["src/index.js<br/>meta, mount, DOM-free exports"]
    APP["src/app.js<br/>browser wiring (about 3700 lines)"]
    DOC["doc.js, export.js, simlevels.js, ...<br/>DOM-free modules"]
    PACK["symbol-pack/<br/>pinned copy, never edited"]
  end
  SH["tools/shared/src<br/>tool.js, editor/, sim/, logic/, sv/"]
  FE --> IDX
  TD --> IDX
  SIMB -.-> DOC
  IDX -->|"dynamic import"| APP
  IDX --> DOC
  APP --> DOC
  APP --> SH
  DOC --> SH
  DOC --> PACK
```

- **Depends on:** `tools/shared/src` (mount interface, shared editor parts, the pinned simulator `sim/`, the SystemVerilog
  code `sv/`, logic libraries `logic/`) and the pinned `symbol-pack/`.
- **Depended on by:** `tools/figure-editor` (host), `tools/timing` (`editorDataOf`), `tools/slides` (`figureSvg`) and
  `tools/logic/function-lab` (`figureSvg`, `loadPack`). The Block Diagram takes its router from `tools/shared` directly.
- **Does not import** the Timing Diagram, Simulator, FSM Editor or Block Diagram. A host hands them in as `options.parts`,
  so the editor never imports its own host.

## Mount contract

```js
export const meta = {
  id: "schematic-editor",
  name: "Schematic Editor",
  interface: 1,
  reads: ["circuit"],
  writes: ["circuit"],
  options: ["embedded", "links", "storage", "pack", "open", "openScenario", "host", "parts", "timingStorage", "migrate", "view"],
  cannotShow: [],
};

const tool = await mount(element, { pack, open, storage, host, parts })
```

| Member | Behaviour |
|---|---|
| `load("circuit", text)` | Loads circuit text. Returns `{ shown: true }`. Emits no `change` of `circuit` (no echo). Any other format throws. |
| `save("circuit")` | Returns the circuit as text (`app.save()`). |
| `on(event, fn)` / `off` | Events `change` (`{ format: "circuit", text, origin: "schematic-editor" }`, text read on demand), `status`, `frame`. |
| `command(name, args)` / `commands()` | Toolbar commands by name (the keys of `commands` in `app.js`). |
| `panes()` | The palette and side `<details>` panes in the element: `[{ id, title, element }]`. |
| `destroy()` | Calls `app.destroy()` and empties the element. |
| `app` | The editor's own API (document, `exportSvg`, `png`, typesetting) for the page and tests. Not part of interface 1. |

| Option | Meaning |
|---|---|
| `pack` | URL of the symbol pack folder (default `./symbol-pack/`). |
| `open` | Address to open at start. Only this site's files or a `blob:` made by this site (`../shared/src/openurl.js`). |
| `openScenario` | URL of a scenario to hand the Simulator section (Workbench). |
| `storage` | Key prefix (default `"schematic-editor/"`; the Workbench passes `"figure-editor/"`). In an embed (`isDisconnected`) it goes through `embedStorage`. |
| `timingStorage` | Prefix of the Timing Diagram's keys (default `<storage>timing-`). |
| `host` | A host built the shell (the Workbench). The editor appends its parts and does not wipe the root. |
| `parts` | Tools and helpers a host injects: `tabs`, `timing`, `sim`, `fsm`, `blocks`, `interface`, `func`, `slide`, `zip`, `latex`, `report`, `sv`, `figures`, `modules`, `placeholders`, `project`, `find`, `onProject`. |
| `migrate` | Copy the beta editor's old storage keys once (`migrate.js`). |
| `view` | Initial view (also read from `?view=`). |
| `embedded`, `links` | Common options. |

### Storage keys

All under the `storage` prefix: the page uses `schematic-editor/`, the Workbench `figure-editor/`.

| Key | Holds |
|---|---|
| `autosave` | The current circuit text. |
| `saves` | The saved list. |
| `options` | Editor options. |
| `private-theme` | The private theme (stays in the browser, never saved in a figure; format below). |
| `pane-layout` | The rail's floating panes: positions, sizes, docks, locks. |
| `truth-table:<circuit id>` | The truth-table grid of one circuit. |
| `report-author` | Remembered author for the Export window. |
| `tour-seen` | The first-run tour has been shown. |
| `<timingStorage>source`, `<timingStorage>send` | Hand-off with the Timing Diagram. |
| `block-diagram/`, `fsm-editor/`, `simulator/` | Sub-prefixes handed to the mounted parts. |

### DOM-free exports of `src/index.js`

Used by other tools. They need a browser only when a label has to be typeset.

```js
export { exportSvg, drawing } from "./export.js";
export { applyFrame, framesOf } from "./levelframes.js";
export { fmt, MODULE_CM } from "./geometry.js";
export { editorDataOf } from "./annotations.js";
export async function figureSvg(text, pack)   // a circuit file as a standalone SVG, no editor mounted (tools/slides)
export { loadPack } from "./pack.js";
export { route } from "./router.js";          // the Block Diagram routes its edges with this
export { loadMathJax } from "./mathjax.js";
export { parse as parseCircuit } from "./doc.js";
export { convertHandLevels } from "./scenario.js";
export { resolveLogic } from "./simlevels.js";
export { ensureFrameZero } from "./levelframes.js";
export { levelRoles } from "./levelcolours.js";
export { texNeeded } from "./labels.js";
export { typesetAll } from "./mathjax.js";
export { portsOf, sweep, vectorOfFrame } from "./sweep.js";
export { shownTex } from "./names.js";
export { slideTiming, timingNames } from "./slideopts.js";
```

## File formats

| Format | Direction | Notes |
|---|---|---|
| `circuit/0.2`, `0.3`, `0.4` | read | `0.2` is the legacy schema. |
| `circuit/0.2`, `0.3` | write | `serialize` writes 0.3 when the file needs it (straight wire legs, editor data, buses kept apart), else 0.2. |
| `circuit/0.4` | write | When the figure has hierarchy (`modules`). |
| `scenario/0.2` | derived | A level set by hand on a driven net is recorded as `initial` or `force` (`scenario.js`). |
| SVG | read | The editor's own SVG (circuit in `<metadata>`) reopens exactly; any other SVG becomes a sanitised backdrop (`svgimport.js`, capped by `MAX_SVG_BYTES`). |
| SystemVerilog | read, write | In: `svpanel.js` over `shared/src/svjob.js` (Worker, 20 s, 200 KB; slang, Yosys on request). Out: `svexport.js` (module and testbench). |
| Project ZIP | read, write | `projectfiles.js`, `projectimport.js`. |

`doc.js` reads and writes the file. `parse` refuses a schema outside the three, a `grid_cm` other than `0.25`, unknown fields
and non-integer grid points.

```js
export const SCHEMA = "circuit/0.3";
export const SCHEMA_04 = "circuit/0.4";   // adds `modules` (hierarchy) and a block's params.module
export function newDoc(id = "figure") {
  return { schema: LEGACY_SCHEMA, id, grid_cm: 0.25, elements: [], ports: [], wires: [], junctions: [], labels: [] };
}
export function serialize(doc, pack)   // the same figure always gives the same bytes
export function parse(text)            // throws "not JSON: ...", "schema is ...; this editor reads ..."
```

Editor data (frames, label placement, slide, port taps, levels) sits in `annotations["schematic-editor"]`, and the slide and
function in `annotations["figure-editor"]` (`annotations.js`, `OWNER`). `circuit/0.2` files kept it in `groups`; they still
open and are saved as 0.3.

Pins (`MODEL_PIN.json` is written only by `tools/shared/scripts/copy-model.js`; `test/manifests.test.js` checks the copies):

| Pin | Value |
|---|---|
| Model tag (editors) | `model-v0.19.0` |
| Logic tag | `model-v0.20.0` |
| Schema | `circuit/0.4`; reads `0.2`, `0.3`, `0.4` |
| Symbol pack | `symbols-v0.6.1` (`symbol-pack/MANIFEST.json`, `VERSION`; written only by `scripts/copy-symbol-pack.js`) |

### Private theme file

A private theme recolours the canvas and the export in this browser only. The Theme pane loads it ("Private theme...") and
removes it ("Default theme"). The file is JSON with one object, `roles`; every other field is ignored:

```json
{ "roles": { "ink": "#112233", "high": "#D55E00" } }
```

- A role name is lower case and matches the pack's `symbol-pack/theme.json` (`ink`, `background`, `low`, `high`, `flow`,
  `accent`, `highlight`, ...). Roles left out keep the pack's colour.
- Every value is `#RRGGBB`. A named colour, a short hex value or an empty `roles` is refused with a message
  (`parsePrivateTheme` in `tools/shared/src/editor/symbols/`).
- Level colours saved in the figure itself (`style.levels`) win over the private theme.
- A project ZIP never carries it (`NEVER_EXPORTED` in `tools/shared/src/project.js`).

## Working in the editor

The full key list is the `KEYS` table in `src/app.js`; `?` shows it on the page. `src/hotkeys.js` holds the letter keys only.

| Tool or key | What it does |
|---|---|
| `W` | Wire tool. Each click adds a corner; legs are horizontal or vertical. Click a pin, junction or wire to finish. `D` switches to 45-degree legs |
| `P` | Port tool. Click a point, a pin tip or a wire end to put an input or output port there |
| `T` | Label tool. Click a point, then type the label in the panel. TeX goes between `$` signs |
| `E`, `R`, `M`, `V` | Open Elements; rotate; mirror left to right; mirror top to bottom |
| `0`, `1`, `X`, `Z` | Set the level of the selected wires and elements: low, high, unknown, floating |

- **Block presets** (`src/presets.js`) place an ordinary block with its shape, size and pins filled in: adders, comparator,
  shifter, multiplier, ALU, register file and others. Nothing about the preset is remembered afterwards, so every field can
  be changed. Pin names follow Harris and Harris, *Digital Design and Computer Architecture*, chapter 5.
- **Frames** are named snapshots of the levels on the drawing. Frame 0 is the initial state and always exists. Each timing
  step adds one frame after it. Frames are saved in the circuit file and drive slides and the per-step export.
- **Level tags** print `0`, `1`, `X` or `Z` beside a wire, so a level is never shown by colour alone. They are on by default
  (`src/options.js`); the Export pane sets their size and colour.

### Calculate timing

In the Workbench's Timing Diagram tab, the button **Calculate timing from schematic** (Calculate pane) runs the circuit
over the diagram's steps and writes the results into the diagram and into the frames (`calculateTiming` in `src/app.js`).
Flip-flops and latches keep their state from step to step; a clock pulse is simulated as low, then high.

| It stops when | Because |
|---|---|
| "Calculate logic levels" is off | The levels on the drawing are then set by hand |
| The diagram has no signals | There is nothing to drive |
| A signal's level changes inside a step (a fractional period, phase or delay) | A frame holds one level per step |
| A calculated signal has a period other than 1, or a phase or delay | Its calculated cells are its own wave characters |

Feedback that does not settle is reported and its outputs read `X`. A level typed by hand on a driven net is kept as a force.

## Data flow

```mermaid
flowchart LR
  IN["load('circuit', text)<br/>?open= address<br/>SVG, SystemVerilog, project ZIP"] --> P["doc.parse<br/>migrate, normalize"]
  P --> D[("document<br/>(circuit-schema object)")]
  UI["pointer, keys, panes"] --> E["pure edits in doc.js<br/>each returns a new document"]
  E --> D
  D -->|"snapshot"| H["shared createHistory<br/>(undo, redo)"]
  D --> R["export.js drawing()<br/>SVG modules, y down"]
  R --> V["view.js canvas"]
  D --> S["simlevels.js<br/>pinned simulator"]
  S -->|"levels per frame"| D
  D --> X["exportSvg, PNG, project ZIP,<br/>slide, SystemVerilog"]
  D -->|"autosave"| ST[("localStorage<br/>prefix + autosave")]
  D -->|"change event"| HOST["host (Workbench)"]
```

- Every edit takes a document and returns a new one; the input is never changed, so snapshot undo is safe.
- The canvas (`view.js`) and the export both draw from `drawing()`, so screen and file agree.
- The export is real size in cm times the scale option, has no external references and no text (labels are outlined MathJax
  paths), and carries the circuit in `<metadata>`. Copy as PNG is 300 dpi, transparent.
- Calculated levels: `simlevels.js` adapts the editor's nets (joined by net labels) to the pinned four-valued simulator.
  Frame 0 is the first scenario step; each timing step is one step; a clock pulse is two steps.

```mermaid
sequenceDiagram
  participant U as User
  participant A as app.js
  participant D as doc.js
  participant B as changes bus
  participant H as Host (Workbench)
  participant T as Timing tool
  U->>A: drag a wire end
  A->>D: moveWireEnd(doc, pack, id, side, target)
  D-->>A: new document
  A->>A: history push, redraw, autosave
  A->>B: report change (text read on demand)
  B->>H: change { format: circuit, origin }
  H->>T: setCircuit(text) (sendtiming.js debounces 300 ms)
```

## Folders

| Folder | README | Holds |
|---|---|---|
| `src/` | [src/README.md](src/README.md) | The modules, grouped by role |
| `test/` | [test/README.md](test/README.md) | Deno tests, fixtures, how to run |
| `scripts/` | [scripts/README.md](scripts/README.md) | Pack copy, sample builder, TeX list |
| `examples/` | this page | Four sample figures: `full-adder`, `full-adder-levels`, `ripple-carry-blocks`, `cla-chevron`, each as `.js` (builder), `.json`, `.svg` |
| `symbol-pack/` | none (pinned copy) | `MANIFEST.json`, `VERSION`, one SVG and JSON per element. Never hand-edited. |

Other files: `index.qmd` (the page), `editor.css` (theme roles only), `MODEL_PIN.json`, `APPROVED.json` (the approved element
list, written from the pack's `index.json`).

## Run and test

From the repository root, with Quarto's bundled Deno:

```
quarto run tools/schematic-editor/test/run.js
quarto run tools/schematic-editor/scripts/copy-symbol-pack.js [--ref symbols-v0.6.1]
quarto run tools/schematic-editor/scripts/build-sample.js
quarto run tools/schematic-editor/scripts/tex-needed.js
```

`?open=examples/<file>.json` opens a sample. Labels need the network the first time: MathJax 4 and its STIX2 font data load
from jsDelivr (the pinned version). Browser checks live in `tools/figure-editor/test/browser/`. A `quarto render` ends a
running `quarto preview`.

**Selection pane (SHELL5).** The Selection pane (`.fe-selection-pane`, content `.fe-props`) is the shared shell's right-docked props pane (`.fe-right`), closed by default. Toggle: rail button or Ctrl+Alt+B; drag its left edge to resize. A selection updates it but never opens it.

## How to extend

| To add | Do |
|---|---|
| An element | Not here. Add it to the toolbox (`manimations`), regenerate the pack, re-pin with `copy-symbol-pack.js`. List its section in `src/categories.js` (one line; an unlisted type falls into "Other"). |
| A block preset | A line in `src/presets.js` (pre-filled params for the built-in block). |
| An edit | A pure function in `src/doc.js` (document in, document out) with a test; call it from `app.js`. |
| A letter key | `LETTER_KEYS` in `src/hotkeys.js` and the `KEYS` table in `app.js` (the `?` panel shows it). |
| An export | `export-dialog.js` takes a provider from `app.js` (`describe`, `files`, `run`). |
| A part a host lends | A new name under `options.parts`, mounted in `app.js` like the others. The import stays in the host. |

Rules: never edit `symbol-pack/` or the pinned `tools/shared/src/sim/` by hand. No drawing constants live here (the pack
supplies them). Colours and fonts come only from `themes/`.

## Known drift and size

- `src/app.js` is about 3700 lines and `src/doc.js` about 1400 (engineer review REV1, A1, A2).
- `parse`, `newDoc`, `serialize` exist in three tools (this one, FSM Editor, Block Diagram) as separate document models.
- `simulator/scripts/build-examples.js` imports `pack.js` and `doc.js` from here; the boundary test does not scan `scripts/`
  (REV1 E4).
- `newDoc` makes a `circuit/0.2` document, while `SCHEMA` is `circuit/0.3`; `serialize` writes the newer schema.
