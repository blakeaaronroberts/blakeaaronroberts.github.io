# Function Lab (`tools/logic/function-lab`)

One Boolean function, shown four ways: truth table, Karnaugh map, gate circuit and algebra steps. The function is typed once (or opened from a `function` or `circuit` file); each view is another tool mounted inside the lab. Page: `tools/logic/function-lab/` (`index.qmd`). Listed in the Tools menu.

## Position in the hierarchy

```mermaid
flowchart TD
  PAGE["index.qmd"] --> IDX
  subgraph FL["tools/logic/function-lab/src"]
    IDX["index.js: meta, functionOfCircuit, mount, re-exports mountView"]
    APP["app.js: the lab page"]
    VW["views.js: mountView, FEATURES, VIEW_NAMES, circuitText"]
    STR["strings.js"]
  end
  IDX -->|lazy| APP
  APP --> VW
  IDX -->|"formats (analyzer)"| AN["analyze/src/index.js"]
  VW -->|"lazy import"| TT["truth-table/src/index.js"]
  VW -->|"lazy import"| KM["kmap/src/index.js"]
  VW -->|"lazy import"| SOL["solver/src/index.js"]
  VW -->|"circuit view"| AN
  VW -->|"drawing only"| SE["schematic-editor/src/index.js<br/>figureSvg, loadPack"]
  VW --> BUILD["shared/logic/build.js: buildCircuit"]
```

Function Lab is the only tool in this folder that depends on sibling tools. It uses only their `src/index.js` files (boundary test). It also depends on the Schematic Editor for drawing the gate picture.

## Public interface

```js
export const meta = {
  id: "function-lab", name: S.name, interface: 1,
  reads: ["function", "circuit"], writes: ["function"],
  options: ["initial", "params", "schemaUrl", "features", "links", "chrome", "embedded", "storage", "views"],
  cannotShow: ["sequential", "not-combinational", "too-many-inputs"],
};
const tool = await mount(element, { params, initial, schemaUrl, views });
```

- `views`: which of `"truth-table"`, `"kmap"`, `"circuit"`, `"steps"` to offer (all by default; filtered again by `features`).
- `params`: `?expr=<text>` (starting expressions), `?view=<name>` (view on show).
- `load("function", text)`: a function file (checked with `functionsOf`). `load("circuit", text)`: the circuit's function through the analyzer; if the analyzer refuses (sequential, not combinational, too many inputs) that `{ shown: false, code, message }` is returned and nothing changes.
- `save("function")`: the function file of what is shown.
- `change` event: format `function`, when the function changes (typed, or edited in a view's table or map). What the page opened with is the starting point, not a change; a load does not echo.
- DOM-free export: `functionOfCircuit(text)` returns `{ text }` or `{ result }`.

One view alone, with no input of the lab's:

```js
// views.js
const view = await mountView("kmap", element, { schemaUrl });
view.load(functionText)   // { shown: true } or { shown: false, message }
view.destroy()
```

`FEATURES` fixes what each hosted view shows (its own input controls are left out, since the function comes from outside):

```js
export const FEATURES = {
  "truth-table": ["truth-table.forms", "truth-table.export"],
  kmap: ["kmap.group", "kmap.steps", "kmap.export"],
  circuit: ["analyze.export"],
  steps: ["solver.goal", "solver.turn", "solver.export"],
};
```

The circuit view builds a circuit file with `buildCircuit(functions, { style })` (`sop`, `pos` or `nand`), loads it into the analyzer and draws it with the Schematic Editor's `figureSvg`. `options.drawing === false` skips the drawing (tests).

## Data flow

```mermaid
flowchart LR
  TXT["expressions typed once"] -->|functionsFromExpressions| FN["function text (state)"]
  FILE["function / circuit file"] -->|"functionOfCircuit (analyzer)"| FN
  FN -->|"load(function)"| V1["truth-table"] & V2["kmap"] & V3["circuit"] & V4["steps (solver)"]
  V1 -->|"change (cell click)"| FN
  V2 -->|"change (cell click)"| FN
  FN -->|"onState -> change event"| HOST["host"]
```

The lab keeps one `state` (function-file text). A view that edits the function reports it through `onEdit`; the lab marks that view as already showing it (`loaded`) and reloads the others.

## Files

| File | Role |
|---|---|
| `src/index.js` | `meta`, `functionOfCircuit`, `mount`; re-exports `mountView`, `VIEW_NAMES`, `FEATURES` |
| `src/app.js` | The page: input box, Output picker, view tabs, Results-pane slots per view |
| `src/views.js` | `mountView`, per-view features, `circuitText` |
| `src/strings.js`, `strings.md`, `strings.json`, `strings.state.json` | Strings (edit `strings.md`) |
| `src/lab.css` | Page CSS |

## Tests

`quarto run tools/logic/function-lab/test/run.js` (one file, `lab.test.js`, 8 tests): meta is complete; a function goes to a circuit in each style and back; each view mounts alone; one input feeds every view and a view edit comes back; a circuit file gives its function with no echo; Results-pane controls; label CSS. **Not run in CI** (engineer review E1). Run it by hand before changing this folder.

## Extend

New view: add its name to `FEATURES`, a loader to `MODULES` (or a view function like `circuitView`) in `views.js`, a label in `LABELS` in `app.js`, and a test. The module must be mountable through its own `src/index.js` with `load("function", text)`.
