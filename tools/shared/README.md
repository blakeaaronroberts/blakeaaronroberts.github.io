# tools/shared

The foundation layer of every browser tool in this repository. It holds the mount contract each tool offers, the shared editor core and shell, the logic-tool helpers, the project file, the SystemVerilog import path, the pinned copies of circuit-model, and the stylesheets the tool pages load. It imports no tool.

Status: draft. Written from the code; where an older document disagrees, the code wins.

## Position in the hierarchy

```mermaid
flowchart TD
  subgraph tools["tools/ (modules)"]
    ML[md-to-latex]
    SE[schematic-editor]
    TD[timing]
    FSM[fsm-editor]
    BD[block-diagram]
    IF[interface-definition]
    RQ[requirements]
    DG[doc-generator]
    SL[slides]
    SIM[simulator]
    LG["logic/* (truth-table, kmap, solver, analyze, number-systems, function-lab, adder-delay, setup-hold)"]
    FE["figure-editor (Workbench host)"]
  end
  SH["tools/shared (this folder)"]
  PIN[["pinned copies of circuit-model:<br/>src/sim, src/sv, src/logic/model, test/model"]]
  CM[("circuit-model git, by tag")]
  FE --> SE & TD & SIM & FSM & BD & IF & RQ & DG & SL & LG
  SE & TD & FSM & BD & IF & RQ & DG & SL & SIM & LG & ML & FE --> SH
  SH --> PIN
  CM -.->|"scripts/copy-model.js, copy-yowasp.js (git show tag:path)"| PIN
```

- Parent: `tools/`. Children: the folders below. Siblings: every other module under `tools/`.
- Rule enforced by `test/boundary.test.js`: a module imports only its own folder, `tools/shared/`, or another module's `src/index.js`; `tools/shared/src` imports nothing outside `tools/shared/`.
- Shared is a leaf: everything depends on it, it depends on nothing but its own pinned copies.

## Folder map

| Path | What it is | README |
|---|---|---|
| `src/` | The JavaScript modules: mount contract, event bus, project file, embed, SV import, output actions, theme | [src/README.md](src/README.md) |
| `src/editor/` | The shared editor core: `createEditor` with camera, selection, gesture, hit, pane, store, exports | [src/editor/README.md](src/editor/README.md) |
| `src/editor/shell/` | The page every editor wears: toolbar, rail, flyout, status bar, Keys panel, export window | [src/editor/shell/README.md](src/editor/shell/README.md) |
| `src/editor/symbols/` | Symbol pack loading, block shapes, grid geometry, drawing | [src/editor/symbols/README.md](src/editor/symbols/README.md) |
| `src/design/` | The design-flow data contract (requirements, interfaces, blocks) | [src/design/README.md](src/design/README.md) |
| `src/logic/` | What more than one logic tool uses: tables, forms, exports, numbers, FSM views, page chrome | [src/logic/README.md](src/logic/README.md) |
| `src/logic/model/` | Pinned circuit-model copy for the logic tools (`model-v0.20.0`) | [src/logic/model/README.md](src/logic/model/README.md) |
| `src/sim/` | Pinned copy of the four-valued simulator (`model-v0.19.0`). Its README is itself a pinned file from circuit-model: do not edit it | [src/sim/README.md](src/sim/README.md) (circuit-model's) |
| `src/sv/` | Pinned SystemVerilog importer, exporter, slang and Yosys engines | [src/sv/README.md](src/sv/README.md) |
| `scripts/` | The only writers of the pinned copies | [scripts/README.md](scripts/README.md) |
| `test/` | Deno tests for all of the above | [test/README.md](test/README.md) |
| `*.css` | Stylesheets the tool pages load (table below) | this file |

## The mount contract (`src/tool.js`, interface version 1)

Every tool's `src/index.js` offers the same shape. `src/tool.js` defines it, the helpers to build it, and `metaProblems`, which `test/contract.test.js` runs against each module.

```js
import { meta, mount } from "<tool>/src/index.js"
const tool = await mount(element, options)
```

`meta` is exported before anything mounts:

```js
{ id, name, interface: 1, reads: [formats], writes: [formats], options: [names], cannotShow: [codes] }
```

Constants, verbatim:

```js
export const INTERFACE = 1;
export const EVENTS = ["change", "status", "frame", "levels", "nodes", "selection"];
export const FORMATS = ["circuit", "scenario", "trace", "function", "fsm", "wavedrom", "block-diagram"];
export const COMMON_OPTIONS = ["embedded", "storage", "theme", "readonly", "initial", "features", "links"];
export const CANNOT_SHOW = ["sequential", "not-combinational", "not-a-state-machine", "too-many-inputs", "source-errors", "dont-care-rows"];
```

The object `mount` returns always has:

| Member | Meaning |
|---|---|
| `load(format, text)` | One of `meta.reads`. Returns `{ shown: true }` or `{ shown: false, code, message, detail }`. Throws for an unlisted format or text that cannot be read at all. |
| `save(format)` | One of `meta.writes`, as text. |
| `on(event, fn)` / `off(event, fn)` | `change` carries `{ format, text, origin }`; `origin` is `meta.id`. A load never echoes a change of its own format. |
| `command(name, args)` / `commands()` | Toolbar actions a host may forward, and their names. |
| `panes()` | Side panes the tool contributes (`[{ id, title, element }]` in the contract; the shared editor returns `{ key, title }`). |
| `destroy()` | Removes the tool with every listener and timer it added. |

Options: `storage` (key prefix, or null for none), `embedded` (inside a composite: no page chrome), `theme`, `readonly`, `initial` (`{ format, text }`, loaded once mounted), `features`, `links`, plus the tool's own.

Helpers exported by `tool.js`: `emitter({ origin })` (the bus; refuses unknown events; `listening(event)`), `changeEvent(format, text, origin)` (text may be a function, read lazily once), `changes(bus, origin)` with `loading(format, fn)` and `report(format, key, text)` (no echo, no change when `key` is unchanged), `shown()`, `cannotShow(code, message, detail)`, `unsupported(...)`, `requireFormat(meta, verb, format)`, `metaProblems(meta)`, `shows(features, module)`.

```mermaid
sequenceDiagram
  participant Page as page (index.qmd)
  participant Tool as tool index.js
  participant Bus as emitter (tool.js)
  participant Host as host (e.g. Workbench)
  Page->>Tool: mount(element, { storage, embedded, initial, ... })
  Tool-->>Page: tool { load, save, on, off, command, panes, destroy }
  Host->>Tool: on("change", fn)
  Host->>Tool: load("circuit", text)
  Note over Tool,Bus: changes.loading("circuit") suppresses the echo
  Tool->>Bus: report("circuit", key, text) after an edit
  Bus-->>Host: change { format, text, origin: meta.id }
  Host->>Tool: destroy()
```

The page, not the tool, reads the address bar and passes what it found. `?embed` is read by `src/embed.js` ([src/README.md](src/README.md)).

## Browser storage keys owned here

| Key | Where | Content |
|---|---|---|
| `ts-handoff/v1` | `src/handoff.js` | One `{ format, text, at }` hand-off (`circuit` or `function`); taken once, dropped after 5 minutes |
| `<autosave key>` plus a suffix (`setAside`) | `src/editor/store.js` | A copy of saved work that would not open, so nothing is overwritten |
| `fe-rail/<format id>` | `src/editor/editor.js` | The rail and pane layout; under `embed/` in an embed |
| `fe-copy-format` | `src/output-actions.js` | The site-wide Copy format; under `embed/` in an embed |
| `quarto-color-scheme` | read by `src/theme.js` | Quarto's own value (`alternate` is dark); never written here |
| `STORAGE_KEYS` | `src/project.js` | The keys a project ZIP carries (table in [src/README.md](src/README.md)) |

An embed keeps its own copies under `embed/`.

## Stylesheets

All use roles and tokens only (`--role-*`, `--ui-*`, `--fig-*`); no literal colour or font (`.claude/rules/themes.md`).

| File | Loaded by | Holds |
|---|---|---|
| `ui.css` | pages; `logic.css` imports it | The shared component sheet: `.ui-btn` and the other controls, with `.st-*` classes that force a state for the specimen |
| `shell.css` | every tool page | The toolbar (`.fe-toolbar`), the logic tools' page (`.ts`), and the `html.ts-embed` rules |
| `editor-shell.css` | editor pages, after `schematic-editor/editor.css` | What the shared editor core adds so Block, Interface and FSM wear the same chrome |
| `form-card.css` | Interface Definition, Doc Generator, Markdown to LaTeX; after `ui.css`, before the page's own sheet | The form page look: a centred column of cards (`.ui-form`, `.ui-form-card`, `.ui-chips`, `.ui-form-more`) |
| `logic.css` | logic pages | Shared layout (`an-*`) of the logic tools |
| `svinput.css` | pages that mount the SV panel | The panel's look (`.svin*`) |
| `frame.css` | pages (from `_metadata.yml`) | The compact site navbar; the offset `--ui-top` is written by `src/frame.js` |

## Data flow

```mermaid
flowchart LR
  SVTXT["SystemVerilog text"] -->|"svjob.js, Worker"| CIRC["circuit (circuit/0.3 or 0.4)"]
  FN["function / expression"] -->|"logic/build.js"| CIRC
  CIRC -->|"sim/simulate.mjs"| TRACE["trace/0.1"]
  CIRC -->|"model analyze"| FN
  CIRC -->|"handoff.js stash/take"| WB["Workbench"]
  FN -->|"handoff.js stash/take"| WB
  CIRC -->|"project.js buildProject"| ZIP["project/0.1 ZIP"]
  ZIP -->|"openProject"| WB
```

## Run the tests

From the repository root, with Quarto's bundled Deno:

```
quarto run tools/shared/test/run.js
```

CI runs this (`.github/workflows/publish.yml`). Details: [test/README.md](test/README.md).

## How to extend

- A new shared helper: add it to `src/`, import nothing outside `tools/shared/`, add `test/<name>.test.js`.
- A new tool: export `meta` and `mount` from its `src/index.js` per the contract; `boundary.test.js` finds any folder under `tools/` or `tools/logic/` that has a `src/` folder. Add it to `TOOLS` in `src/tools.js` so the shell title and the navbar test see it.
- A new editor on the shared core: write a config for `createEditor` ([src/editor/README.md](src/editor/README.md)).
- Never edit `src/sim/`, `src/sv/`, `src/logic/model/` or `test/model/` by hand. Change the pin in `tools/schematic-editor/MODEL_PIN.json` and run the script ([scripts/README.md](scripts/README.md)).
