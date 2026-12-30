# Truth Table (`tools/logic/truth-table`)

Builds a truth table from Boolean expressions (one `name = expression` per line) or by hand entry of rows, with several outputs, don't cares, and the canonical and minimal forms of each output. Page: `tools/logic/truth-table/` (`index.qmd`; not in the Tools menu).

## Position in the hierarchy

```mermaid
flowchart TD
  FE["figure-editor (Workbench)"] --> IDX
  subgraph TT["tools/logic/truth-table/src"]
    IDX["index.js: meta, formats, mount"]
    APP["app.js: page"]
    STR["strings.js (from strings.md)"]
  end
  IDX -->|"lazy"| APP
  IDX & APP --> STR
  IDX --> TBL["shared/logic/table.js<br/>CAP, fromFunctions, toFunctions, blank, setCell ..."]
  IDX --> FN["shared/logic/functions.js<br/>functionsOf, functionText, inputsOf"]
  APP --> TF["shared/logic/termforms.js, export.js, ui.js, output.js, chrome.js"]
  TBL --> MODEL["shared/logic/model (pinned)"]
```

`kmap` and `function-lab` use the same `shared/logic/table.js` state; they do not import this folder.

## Public interface

```js
export const meta = {
  id: "truth-table", name: S.name, interface: 1,
  reads: ["function"], writes: ["function"],
  options: ["initial", "params", "schemaUrl", "features", "links", "chrome", "embedded", "storage", "exportSlot"],
  cannotShow: ["too-many-inputs"],
};
```

| Option | Meaning |
|---|---|
| `schemaUrl` | Where to fetch `function.schema.json` (default `../../shared/src/logic/model/schema/function.schema.json`). `load` throws `S.noSchema` until it is read; `await app.ready` |
| `params` | `?expr=<text>` fills the editor; `?mode=rows` starts in hand entry |
| `exportSlot` | Element that receives the export controls instead of the Results pane (used by Function Lab) |
| `features` | module `truth-table`; names `expression`, `files`, `samples`, `rows`, `mode`, `forms`, `export` |

- `load("function", text)`: one `function/0.1` object or an array (one per output, same inputs). More than `CAP` (8) inputs returns `cannotShow("too-many-inputs")`. The table opens in hand-entry (`rows`) mode. A load does not echo a `change`.
- `save("function")`: `functionText(toFunctions(state, schema))`. Throws `S.noTable` when nothing is shown.
- `change` event: after every edit, format `function`, key = `JSON.stringify(state)`.
- `tool.names({ id: { text, tex } })`: host display names for inputs and outputs. Files keep the ids.
- DOM-free: `formats.read(format, text, { schema })` returns `{ state, result }`; `formats.write(format, state, { schema })`.

State (from `shared/logic/table.js`): `{ variables: ["A","B"], outputs: [{ name: "F", table: "0110", expression?: "A ^ B" }] }`. `table` has one character per row (`0`, `1`, `-`); row r gives `variables[0]` the most significant bit.

## Data flow

```mermaid
flowchart LR
  EXPR["expressions (editor)"] -->|"fromExpressions"| ST["state"]
  ROWS["hand entry: setCell, nextCell"] --> ST
  FILE["function file (Open / load)"] -->|"fromFunctions"| ST
  ST -->|"formsForState"| FORMS["SOP/POS, minterms, maxterms"]
  ST --> DRAW["table draw"]
  ST -->|"toFunctions"| OUT["function file, Markdown, LaTeX"]
  ST -->|"onState"| EVT["change event"]
```

## Files

| File | Role |
|---|---|
| `src/index.js` | `meta`, `formats`, `mount` |
| `src/app.js` | Page (312 lines) |
| `src/strings.js`, `strings.md`, `strings.json`, `strings.state.json` | Strings: edit `strings.md`; `/updatestrings` regenerates the rest |
| `src/table.css` | Page CSS (colours only through theme roles) |

## Tests

`quarto run tools/logic/truth-table/test/run.js`: `table.test.js` (state operations, formats), `chrome.test.js` (shell wiring) and `ux2l.test.js` (static check of the floating labels and focus ring, also for the other logic pages). In CI.

## Extend

Add an output kind: extend `exportItems()` in `app.js` (items `{ id, label, files() }` are what the Export window lists). Table rules belong in `shared/src/logic/table.js`, with a test in `tools/shared/test/`.
