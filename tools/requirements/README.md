# Engineering Requirements tool (`tools/requirements`)

A form tool for writing engineering requirements (ERs) and the customer requirements (CRs) they answer. The student builds each ER from typed parts (opener, action, object, measure, tolerance, condition, time, state or mode, environment, reference). A live checker gives hints against nine ISO/IEC/IEEE 29148 properties. It never blocks and never says "proved". Exports Markdown, LaTeX and JSON. Page: `tools/requirements/` (`index.qmd`; storage prefix `requirements/`). Mounted as a tab in the Workbench through `figure-editor/src/modules.js`; the page and the tab run the same `src/index.js`, there is no second copy.

> **Two requirements models exist.** This folder is the v2 model (`VERSION = 2`; customers plus ERs; `parts`, `customerIds`, `approval`). The older v1 model lives in [tools/logic/requirements](../logic/requirements/README.md) and is still imported through `src/core.js` for the v1 reader and `migrateToV2`. Engineer review E3. The v2 `model.js` validates; the v1 model only reads and migrates.

## Position in the hierarchy

```mermaid
flowchart TD
  FE["figure-editor/src/modules.js (Workbench tab)"] --> IDX
  PAGE["index.qmd"] --> IDX
  DG["doc-generator sources"] -.->|"reads autosave key, not code"| STORE[("localStorage requirements/requirements")]
  IF["interface-definition"] -.->|"reads autosave key"| STORE
  subgraph R["tools/requirements/src"]
    IDX["index.js: meta, mount"]
    ST["state.js: createSession"]
    VW["view.js: createView"]
    MOD["model.js"]
    PT["parts.js"]
    CK["check.js + rules.js"]
    MG["migrate.js"]
    CORE["core.js"]
    EX["exports.js (lazy via exports-loader.js)"]
    EP["export-provider.js"]
    STR["strings.js"]
  end
  IDX -->|lazy| ST & VW
  ST --> MOD & PT & CK & MG
  MG --> CORE
  VW --> EP --> EX
  EX --> MOD & CK & MG
  CORE --> LRQ["tools/logic/requirements/src/index.js (v1)"]
  ST & VW --> SH["shared: history.js, editor/store.js, editor/shell/*, design/nav.js, embed.js, output-actions.js"]
```

`src/core.js` is one re-export, `export * from "../../logic/requirements/src/index.js"`.

## Public interface

```js
export const meta = {
  id: "requirements", name: "Engineering Requirement", interface: 1,
  reads: [], writes: [],
  options: ["storage", "embedded", "links"],
  cannotShow: [],
};
const tool = await mount(element, { storage, embedded, links });
// tool: { meta, session, panes, load(text), save(), on, off, undo(), redo(), destroy() }
```

- No shared format: `reads` and `writes` are empty. `load(text)` and `save()` take and return this tool's own JSON directly (one argument, not `load(format, text)`: a known deviation from `tool.js`).
- `storage` is a key prefix. The autosave key is `${prefix}requirements` (the page passes `"requirements/"`, so `requirements/requirements`); the rail state is `${key}-rail`. `storage: null` keeps nothing. A disconnected tool (`?embed`, or `embedded` without `links: true`) uses `embed/` plus the prefix and reads nothing of other tools.
- Event `change`, no payload: `session.subscribe` fires it on every document change. Read `save()` on demand.
- `panes`: the Inputs and Results `.fe-pane` elements for a host to dock.
- Opened as `#<id>` from another tool, the view scrolls to and focuses the element with that `data-id` (`focusTarget` in `shared/src/design/nav.js`).

### Document (v2, `src/model.js`)

```js
// { version: 2, title, customers: [{ id, text }],
//   requirements: [{ id, customerId|null, statement, opener, verification?, type?,
//                    customerIds?, parts?, approval?: { by, date } }] }
export const VERSION = 2;
export const newDocument = (title = "") => ({ version: VERSION, title, customers: [], requirements: [] });
export const crIdsOf = (r) => ...   // customerIds, else [customerId], else []
export function problems(d)         // [] when valid; checks ids, unknown customer, parts, approval, opener
export function groupsOf(d)         // [{ customer|null, ers }]: customers in order, then the ungrouped bucket
export const OPENERS = [ { id: "shall", text: "The system shall" }, { id: "must", ... }, { id: "users", text: "9 out of 10 users" } ];
```

`customerId` stays the first of `customerIds`, so older readers keep working. `src/parts.js` (pure): part kinds `text, opener, action, object, measure, tolerance, condition, time, mode, environment, reference`; `statementOf(parts)` derives the statement; old ERs have no `parts` and read as free text.

### Autosave

`{ version: 2, doc }` (`STORE_VERSION`). A version 1 envelope is read and migrated (`migrate.js`, keeping `_legacy`). `migrate(obj)` accepts v1 or v2 and returns a valid v2 document or throws; `parseDocument(text)` is the one entry point that reads saved text.

### Session (`src/state.js`, no DOM)

```js
const s = createSession({ storage, key, onFail });
s.doc;  s.groups();  s.check(statement);
s.addCustomer(text) -> id;  s.editCustomer(id, text);  s.removeCustomer(id)      // its ERs become ungrouped
s.addER({ customerId, statement, opener, verification, type }) -> id | null
s.editER(id, patch) -> bool;  s.removeER(id) -> bool
s.setTitle(t);  s.undo();  s.redo();  s.load(text);  s.save();  s.subscribe(fn) -> unsubscribe
```

Every document change is one Undo step (`shared/src/history.js`, limit 200); autosave is scheduled through `shared/src/editor/store.js`.

### Checker (`src/check.js`, `src/rules.js`)

```js
check(statement, { crCount }) -> { empty, opener, flags, properties, sections: { site, student } }
```

`sections.site` is what the site checks (auto properties and flags); `sections.student` is the questions only the student can judge (`STUDENT_ITEMS`). Rules in `rules.js` (`RULES`, `VAGUE`, `COMPARATIVES`, `HOW_TERMS`, `UNITS`, ...) are hints. Property ids follow ISO/IEC/IEEE 29148:2018 (`PROPERTIES` in `model.js`); IEEE Std 1233-1998 is cited as predecessor only.

### Exports (`src/exports.js`, pure)

```js
export function toMarkdown(doc)   export function toLatex(doc)   // longtable; customer as a spanning row
export const toJson = (doc) => modelToJson({ ...doc, version: VERSION });
export const fromJson = (text) => parseDocument(text);
export const texEscape = (s) => ...   // one of three differing texEscape copies (E6)
```

Grouped by customer requirement, ungrouped ERs last; flags are marked, never block. CSV is removed. The Export window gets `dataProvider({ doc, download })` from `export-provider.js`: three items (`requirements.md`, `requirements.tex`, `requirements.json`), loaded lazily through `exports-loader.js` (`loadExports`).

## Data flow

```mermaid
sequenceDiagram
  participant U as User
  participant V as view.js
  participant S as state.js session
  participant C as check.js
  participant L as localStorage
  U->>V: type / chip edit
  V->>S: editER / addER (patch with parts)
  S->>S: derive statement + opener, history.push, new doc
  S->>C: check(statement, { crCount })
  S->>L: store.schedule(JSON { version: 2, doc })
  S-->>V: subscribe callback (redraw)
  S-->>U: "change" event on the tool bus
```

## Files

| File | Role |
|---|---|
| `src/index.js` | `meta`, `mount` |
| `src/state.js`, `src/view.js` | Session (Undo, autosave) and DOM form on the shared shell (`formSpec`): Inputs pane, work area (builder, checker, list), Results pane |
| `src/model.js`, `src/model-openers.js`, `src/parts.js` | Document shape, validation, grouping; openers split out to avoid an import loop |
| `src/parts-editor.js`, `src/units.js` | The sentence editor (see "Parts editor") and the unit and lead-word lists its menus offer |
| `src/check.js`, `src/rules.js` | Live checker |
| `src/migrate.js`, `src/core.js` | v1 to v2 and the one import of the v1 core |
| `src/exports.js`, `src/exports-loader.js`, `src/export-provider.js` | Export formats and Export window target |
| `src/strings.js`, `strings.md`, `strings.json`, `strings.state.json` | Strings (edit `strings.md`) |
| `src/requirements.css` | Page CSS |

## Tests

`quarto run tools/requirements/test/run.js` (8 files plus the `dom.js` helper: `check`, `export-provider`, `exports`, `migrate`, `parts`, `parts-editor`, `state`, `view`). In CI.

## Extend

New part kind: add it to `PART_KINDS` and `newPart`/`partText` in `parts.js`, a chip in `view.js`, `PART` strings in `strings.md`. New checker rule: add an entry to `RULES` in `rules.js` (id, property, `reason(ctx)`) and an example in `strings.md` `EXAMPLES`. New export: add an item to `ITEMS` in `export-provider.js` and a function in `exports.js`.

## Parts editor

`src/parts-editor.js` holds the freeform sentence editor (insert bar, chips, move, remove); `view.js` mounts it with `createPartsEditor({ h, get, set, change })`. Components: opener, action, object, measure (comparator, value, unit), condition, time, environment, reference, plus free text.
