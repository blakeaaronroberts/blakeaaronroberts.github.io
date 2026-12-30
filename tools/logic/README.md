# tools/logic

The Boolean-logic, number-systems and timing tools: eight small tools, one worked example (`adder-flagship/`) and one DOM-free data core (`requirements/`). Each tool is a folder with its own `src/index.js` that exports the suite's mount interface. Logic itself is not here: it lives in `tools/shared/src/logic/` and in the pinned circuit-model copy `tools/shared/src/logic/model/`.

## Position in the hierarchy

| Folder | Job | Reads (`load`) | Writes (`save`) | README |
|---|---|---|---|---|
| `analyze/` | Circuit Analyzer: verdict, truth tables, minimal forms, state machine of a clocked circuit | `circuit` | `function`, `fsm` | [analyze](analyze/README.md) |
| `truth-table/` | Truth table from expressions or hand entry | `function` | `function` | [truth-table](truth-table/README.md) |
| `kmap/` | Karnaugh map, groups, minimal SOP and POS | `function` | `function` | [kmap](kmap/README.md) |
| `solver/` | Boolean step-by-step solver and prover | `function` | nothing | [solver](solver/README.md) |
| `function-lab/` | One function in four views (table, map, circuit, steps) | `function`, `circuit` | `function` | [function-lab](function-lab/README.md) |
| `number-systems/` | Base conversion, signed integers, add/subtract, BCD, fixed and floating point, codes | nothing | nothing | [number-systems](number-systems/README.md) |
| `adder-delay/` | Ripple, block-lookahead and prefix adder delays; longest and shortest path of a small gate network | nothing | nothing | [adder-delay](adder-delay/README.md) |
| `setup-hold/` | Setup and hold slack, least clock period, highest clock rate | nothing | nothing | [setup-hold](setup-hold/README.md) |
| `adder-flagship/` | One full adder used as a ripple-carry adder and as a serial adder: example files and a page, no `src/` | n/a | n/a | [adder-flagship](adder-flagship/README.md) |
| `requirements/` | DOM-free requirements data core, model v1 (see warning below) | n/a | n/a | [requirements](requirements/README.md) |

```mermaid
flowchart TD
  subgraph logic["tools/logic"]
    AN[analyze]
    TT[truth-table]
    KM[kmap]
    SOL[solver]
    FL[function-lab]
    NS[number-systems]
    AD[adder-delay]
    SU[setup-hold]
    LR["requirements (core, no UI)"]
  end
  SH["tools/shared/src<br/>tool.js, logic/*, shell, embed, editor/shell"]
  MODEL["tools/shared/src/logic/model<br/>pinned circuit-model copy"]
  FL -->|"formats only"| AN
  FL -.->|"lazy mountView"| TT & KM & SOL
  FL -->|"drawing only"| SE["tools/schematic-editor"]
  AN & TT & KM & SOL & FL & NS & AD & SU --> SH
  SH --> MODEL
  FE["figure-editor (Workbench)"] --> AN & TT & KM & SOL & NS
  REQ["tools/requirements"] --> LR
  DG["tools/doc-generator"] --> LR
```

Dependencies that cross tool folders (checked by `tools/shared/test/boundary.test.js`, which allows another tool only through its `src/index.js`):

- `function-lab/src/index.js` imports `formats` from `analyze/src/index.js`.
- `function-lab/src/views.js` lazy-imports `truth-table`, `kmap` and `solver` through their `src/index.js`, and the Schematic Editor's to draw the gate circuit.
- `tools/requirements` and `tools/doc-generator` import `requirements/src/index.js`.
- Everything else goes to `tools/shared/src/`.

## The mount interface every logic tool offers

Contract: `tools/shared/src/tool.js` (interface 1). Each tool's `src/index.js` exports `meta`, a DOM-free `formats` object (where it has formats) and `mount`.

```js
export const meta = {
  id: "truth-table", name: S.name, interface: 1,
  reads: ["function"], writes: ["function"],
  options: ["initial", "params", "schemaUrl", "features", "links", "chrome", "embedded", "storage", "exportSlot"],
  cannotShow: ["too-many-inputs"],
};
const tool = await mount(element, options);
// tool: { load(format, text), save(format), on(event, fn), off(event, fn),
//         command(name), commands(), panes(), destroy(), app }
```

Common behaviour:

- `load` returns `{ shown: true }` or `{ shown: false, code, message, detail }` (codes in `CANNOT_SHOW`: `sequential`, `not-combinational`, `not-a-state-machine`, `too-many-inputs`). Text that cannot be read at all throws. A format not in `meta.reads` or `meta.writes` throws (`requireFormat`).
- Events: only `change` fires, with `{ format, text, origin }` (`origin` = `meta.id`). Loading a format does not echo a change of that format (`changes(bus, origin).loading`). `text` may be lazy.
- None of the logic tools has commands (`command()` throws) or Undo/Redo, and none keeps an autosave: no storage key is written. `storage` only decides whether a disconnected tool is separated (`shared/src/embed.js`).
- `app` is the page's own API, for the page and the tests.
- `params` is a `URLSearchParams` that the **page** reads from the address bar and passes in; the tool never reads `location`.
- `chrome: true` (set by the tool's own page) draws the shared shell (`shared/src/logic/chrome.js`, `mountLogicShell`): toolbar, Inputs pane, Results pane, status line, Keys and Export window. Without it, a host such as the Workbench gets the plain `mountShell` toolbar.
- `features`: a list of `"<module>.<name>"` strings. When given, only those controls are drawn (`shows(features, module)` in `tool.js`). Without it, all are drawn.

```mermaid
sequenceDiagram
  participant Page as index.qmd
  participant Idx as src/index.js
  participant App as src/app.js
  participant Shell as shared/logic/chrome.js
  participant Core as shared/logic/* + model
  Page->>Idx: mount(el, { chrome: true, params })
  Idx->>App: await import("./app.js")
  App->>Shell: mountLogicShell(root, { chrome, options, exports })
  App->>Core: parse, tables, minimise (pure)
  App-->>Idx: { ready, state/schema, destroy, ... }
  Idx-->>Page: tool { load, save, on, ... }
  Note over Idx,App: edits call options.onState; index.js turns them into change events
  Page->>Idx: tool.load("function", text)
  Idx->>App: setState / setExpression (inside events.loading: no echo)
```

Each page (`index.qmd`) also calls `startEmbed("<id>")` from `shared/src/embed.js`, which makes `?embed` disconnect the tool.

## Data flow

All tools exchange the `function/0.1` file (schema `tools/shared/src/logic/model/schema/function.schema.json`; one object, or a JSON array with one object per output, same inputs; read and written by `shared/src/logic/functions.js`). The `fsm/0.1` file (`shared/src/logic/machine.js`) leaves `analyze` only.

```mermaid
flowchart LR
  CIRC["circuit file<br/>(Schematic Editor)"] --> AN[analyze]
  AN -->|function| TT[truth-table] & KM[kmap] & SOL[solver] & FL[function-lab]
  AN -->|fsm| FSM["FSM tool (via Workbench)"]
  TT -->|function| KM & SOL
  KM -->|function| TT
```

## Run and test

- Page: `quarto preview`, open `tools/logic/<tool>/`. Do not run `quarto render` while a preview runs.
- Tests: `quarto run tools/logic/<tool>/test/run.js`. Each `run.js` starts Quarto's Deno with `deno test --no-config --no-lock --no-remote` over its `test/` folder; no network, no DOM.
- CI (`.github/workflows/publish.yml`) runs all ten suites in this folder on every push to `main`.
- `page.css` is the page-level layout every logic page loads: one centred work column that clears the floating rail.

## Extend

- New logic tool: copy the pattern of `truth-table/` (`index.qmd`, `src/index.js` with `meta`/`formats`/`mount`, `src/app.js` with `mount(root, opts)`, `src/strings.js`, `strings.md`, `test/run.js`). Use only `tools/shared/src/` and other tools' `src/index.js`. Add it to `tools/shared/src/tools.js`, the boundary test, `_quarto.yml` and `publish.yml`. See `docs/HOW_TO_add_a_tool.md`.
- Strings: edit `strings.md` (Blake's copy); `/updatestrings` regenerates `strings.js` and `strings.json`. Do not edit those by hand.
- Logic belongs in `tools/shared/src/logic/`, not here; the pinned model under `shared/src/logic/model/` is written only by `tools/shared/scripts/copy-model.js`.

