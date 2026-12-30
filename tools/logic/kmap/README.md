# K-map (`tools/logic/kmap`)

Karnaugh map for up to 4 variables: enter a function as an expression or by clicking cells, see the groups, minimal SOP and POS (with don't cares), and the steps. Page: `tools/logic/kmap/` (`index.qmd`; not in the Tools menu).

## Position in the hierarchy

```mermaid
flowchart TD
  FE["figure-editor (Workbench)"] --> IDX
  FL["function-lab (lazy mountView)"] --> IDX
  subgraph KM["tools/logic/kmap/src"]
    IDX["index.js: meta, formats, mount"]
    APP["app.js: page"]
    K["kmap.js = re-export"]
    L["latex.js = re-export"]
    STR["strings.js"]
  end
  IDX -->|lazy| APP
  IDX --> K
  K --> SK["shared/logic/kmapmap.js<br/>MAX_VARS = 4, mapOf"]
  L --> SL["shared/logic/kmaplatex.js"]
  IDX --> T["shared/logic/table.js (state, CAP = 8)"]
  APP --> SH["shared/logic/* + stepsview + model"]
```

`src/kmap.js` and `src/latex.js` are one-line re-exports (`export * from "../../../shared/src/logic/kmapmap.js"` and `kmaplatex.js`). The map code moved to `shared` so the Workbench and Slides draw maps without importing this tool.

## Public interface

```js
export const meta = {
  id: "kmap", name: S.name, interface: 1,
  reads: ["function"], writes: ["function"],
  options: ["initial", "params", "schemaUrl", "features", "links", "chrome", "embedded", "storage", "exportSlot"],
  cannotShow: ["too-many-inputs"],
};
```

- `load("function", text)`: held as the shared table state. More than `CAP` (8) inputs: `cannotShow("too-many-inputs")`, nothing held. 5 to 8 inputs: the function is held and can be saved, but no map is drawn; `cannotShow("too-many-inputs", ..., { inputs, most: 4 })`.
- `save("function")`: `functionText(toFunctions(state, schema))`. `await app.ready` first (the schema is fetched).
- `change` event: after each edit, format `function`. A load does not echo.
- `tool.names({ id: { text, tex } })`: display names.
- `params`: `?expr=<text>` fills the expression; `?kind=pos` draws POS groups.
- `features`: module `kmap`; names `expression`, `files`, `samples`, `clear`, `group`, `steps`, `export`.
- DOM-free: `formats.read(format, text, { schema })`, `formats.write(format, state, { schema })`.

## Data flow

```mermaid
flowchart LR
  E["expression"] -->|fromExpressions| ST["table state"]
  C["cell click: setCell"] --> ST
  F["function file"] -->|fromFunctions| ST
  ST -->|"mapOf(state, outputIndex)"| MAP["map cells, groups"]
  MAP --> STEPS["stepsView"]
  ST -->|toFunctions| OUT["function file, LaTeX (kmaplatex)"]
```

## Files

| File | Role |
|---|---|
| `src/index.js` | `meta`, `formats`, `mount` |
| `src/app.js` | Page |
| `src/kmap.js`, `src/latex.js` | Re-exports of shared map code |
| `src/strings.js`, `strings.md`, `strings.json`, `strings.state.json` | Strings (edit `strings.md`) |
| `src/kmap.css` | Map layout CSS |

## Tests

`quarto run tools/logic/kmap/test/run.js`: `kmap.test.js` (maps, groups, errors over 4 variables), `latex.test.js`, `steps.test.js`, `chrome.test.js`, `css-overflow.test.js` (static check that the layout can shrink to a 375 px phone). In CI.

## Extend

Map logic: edit `tools/shared/src/logic/kmapmap.js` (tests here import it through `src/kmap.js`). New export item: `exportItems()` in `app.js`.
