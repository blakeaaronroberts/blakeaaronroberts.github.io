# Figure Editor (the Workbench host)

The code behind the Workbench page. The tool's id stays `figure-editor` so saved work keeps its storage keys; its page is [`tools/workbench/`](../workbench/README.md). It is the composite host: it owns the page shell (tab bar, toolbar, section stack) and mounts the Schematic Editor embedded inside it, handing that editor the parts it lends (slide, timing, ZIP, LaTeX, report, Function Lab, SystemVerilog, Simulator, FSM). Other tools get a tab of their own through `src/modules.js`.

Parent: `tools/`. Reaches other tools only through their `src/index.js`. Architecture: [docs/ARCHITECTURE.md](../../docs/ARCHITECTURE.md) (its module map predates this layout; this README and the code win).

## Position in the hierarchy

```mermaid
flowchart TD
  PG["tools/workbench/index.qmd (page)"] --> FE["figure-editor/src/index.js mount"]
  FE --> SE["schematic-editor/src/index.js (embedded, host: true)"]
  FE --> TD["timing/src/index.js"]
  FE --> SIM[simulator/src/index.js]
  FE --> FSM[fsm-editor/src/index.js]
  FE --> MOD["modules.js: tabs mounted whole"]
  MOD --> RQ[requirements]
  MOD --> IF[interface-definition]
  MOD --> BD[block-diagram]
  MOD --> DG[doc-generator]
  MOD --> SOL[logic/solver]
  MOD --> NS[logic/number-systems]
  MOD -.->|"import() on first use"| SL[slides]
  FE --> FN["function.js: logic/analyze, truth-table, kmap, solver"]
  FE --> SH["shared/src (tool.js, editor/lifetime.js, ...)"]
  X["figure-editor-beta (redirect page)"] -.-> PG
```

The Workbench is a hub: `index.js`, `modules.js` and `function.js` import the `index.js` of many tools. The tools in `modules.js`, the Simulator and the FSM Editor's mount load with `import()` when their tab is first opened (PERF2), so the page paints before their code arrives. The Schematic Editor, Timing Diagram, the four Function Lab tools and the FSM Editor's DOM-free code (through `tofsm.js` and `fsmcodec.js`) are static imports. A tool that fails to load breaks only its own tab, which shows the error.

## Mount contract

`mount(element, options)` from `src/index.js`. It returns the Schematic Editor's tool object (interface 1, `tools/shared/src/tool.js`) extended with `wavedrom` load and save.

```js
export const meta = { ...schematic.meta, id: "figure-editor", name: "Workbench", reads: ["circuit", "wavedrom"], writes: ["circuit", "wavedrom"], options: ["pack", "open", "openScenario", "view"] };

const tool = await mount(element, { pack, open, openScenario, view, storage, timingStorage, migrate })
```

| Option | Meaning |
|---|---|
| `pack` | URL of the symbol pack folder (the page passes `../schematic-editor/symbol-pack/`) |
| `open` | A circuit address to open (`blob:` or a same-site URL; `openableUrl` rules) |
| `openScenario` | A simulator scenario URL opened with the circuit |
| `view` | The tab to open first (as `?view=`) |
| `storage` | Saved-work prefix; default `figure-editor/`; an embed uses `embed/figure-editor/` |
| `timingStorage` | The timing diagram's prefix (`timing-diagram/`; `embed/timing-diagram/` in an embed) |
| `migrate` | Carry over saved work of the old Systems and analog Workbenches (default true; false in an embed) |

Extras on the returned object: `app` (the editor's own API, for the page and browser checks), `load("wavedrom", text)` and `save("wavedrom")` (the timing diagram's source), and a `destroy()` that gives back the host's listeners then the editor's.

`parts` (also exported) is what the host lends the embedded Schematic Editor:

```js
export const parts = {
  slide: { ...slide, FORMATS }, func, sv, sim: simulator,
  blocks: legacy.blocks, interface: legacy.interface,
  fsm: { ...fsmTool, codec: fsmCodec, fromCircuit: fsmOfCircuit, toCircuit: circuitOfFsmText },
  timing, zip: { zipStore }, latex: { latexTable, parseTable },
  report: { fileSafe, reportTex, texEscape, truthTableTex },
  figures, tabs, modules: MODULES,
};
```

Other exports of `index.js`: `shell(tg, tabKeys)` (the page markup), `tabsHtml(keys)`, `tabKeys(element, tool, life)`, `SECTIONS`, `figureParts`, `drawPart`, `logicFigures`. Source files and what each does: [src/README.md](src/README.md).

## Tabs and workbenches

`SECTIONS` in `src/tabs.js` lists the modules in order; `src/domains.js` `WORKBENCHES` splits them into two sets shown by the Circuits / Systems switch.

| Workbench | Tabs |
|---|---|
| Circuits | `figure` (Schematic Editor), `timing`, `sim`, `function` (Function Lab), `fsm` (State machine, the FSM Editor), `sv`, `spice` and `waveforms` (placeholders, left out of the bar), `solver`, `numbers`, `slide` |
| Systems | `requirements`, `interface`, `blocks`, `document`, `slide` |

Slide is in both sets (a Circuits tab that Systems also lists). The workbench follows the tab in view: a saved layout, `?view=`, `Alt+PageDown`, an opened project or a layout preset that lands on a Systems tab switches to Systems by itself (`workbenchForProject` picks it for an opened project).

One tab is in view; a layout preset (`Ctrl+\`) shows a second module beside it, never more. Keys: Left/Right/Home/End on the tab list, `Alt+PageDown` and `Alt+PageUp` for next and previous module, `Ctrl+\` to split or close the split.

## Storage keys

| Key | Holds |
|---|---|
| `figure-editor/` (prefix) | The circuit, truth table, simulator scenarios, saves, options; per-module folders `block-diagram/`, `interface-definition/`, `fsm-editor/`, and each tab module's `store` folder (`requirements`, `doc-generator`, `number-systems`, `solver`, `slides`) |
| `timing-diagram/` | The timing diagram, shared with the Timing Diagram page |
| `embed/figure-editor/`, `embed/timing-diagram/` | An embed's own copy; an old `?domain=` embed link reads `embed/figure-editor/<domain>/` |
| `figure-editor/adopted-system`, `figure-editor/adopted-analog` | Flags that the one-time carry-over of the old Systems diagram and analog circuits ran |

The full list a project ZIP carries is `STORAGE_KEYS` in `tools/shared/src/project.js`.

## Data flow

```mermaid
flowchart LR
  PAGE["page: ?open, ?view, ?handoff, ?embed"] --> M["mount()"]
  M --> SE[Schematic Editor]
  SE -->|"circuit text"| FN["Function Lab, SystemVerilog, Simulator, FSM"]
  SE -->|"circuit + wavedrom"| SLIDE["Slide tab (feedSlides)"]
  SE --> EXP["export: SVG, PNG, slide, ZIP (project/0.1), LaTeX report"]
  DOCS["Requirements, Interface, Block Diagram"] -->|"shared storage keys"| DG["Doc Generator (follows)"]
```

### What the export ZIP holds

The Export window's Project target writes one ZIP. `project.json` lists every other file. The parts that open again are `circuit.json`, `timing.json`, `truth-table.json`, `simulator.json`, `settings.json`, `layout.json`, `diagram.json`, `fsm.json`, `requirements.json` and `document.json`; a part with nothing in it is left out, and `history/saves.json` is written only when asked for. Figures, the LaTeX report, SystemVerilog and tables are `derived`: written for reading, never read back. Format: [docs/PROJECT_FORMAT.md](../../docs/PROJECT_FORMAT.md).

## Run and test

```
quarto render tools/workbench/index.qmd
quarto run tools/figure-editor/test/run.js
quarto run tools/figure-editor/test/browser/check.js [scenario ...] [--out <dir>] [--site <dir>] [--port <n>]
```

CI runs `test/run.js` (unit tests). `check.js` drives headless Chrome against the rendered `_site/` and is not run in CI. Details: [test/README.md](test/README.md).

## How to extend

- A tool with a tab of its own: add `module(key, store, tool, extra)` to `MODULES` in `src/modules.js` (`tool` is a function that calls `import()`; the tool is mounted with `chrome: true` and its side panes go to the host's rail), add its tab to `SECTIONS` and an icon to `TAB_ICONS` in `src/tabs.js`, its key to `WORKBENCHES` in `src/domains.js`, and its CSS to `TAB_CSS` in `tools/workbench/tab-css.js`. `lendToolbar(element, key)` moves a tool's own Tool, Edit, Clipboard, View and file buttons to the Workbench's top bar on its tab (Block Diagram only so far).
- A new on-screen string: edit `strings.md`, not `src/strings.js` (see [src/README.md](src/README.md)).
- A part the Schematic Editor should be lent: add it to `parts` in `src/index.js`.

## Plans kept here

`PLAN-sv.md` (SystemVerilog in the editor, F22) and `PLAN-sv-yosys.md` (behavioural code through the Yosys engine). Historical plans; the code is current.
