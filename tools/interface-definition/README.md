# Interface Definition (`tools/interface-definition`)

A form tool for the interfaces of a system: an Add bar, one builder (ends, type, linked ERs, properties) and a list of saved interfaces grouped by ends. Each property has a Value, a why (enforced by an ER, another block, or this block's components) and a how (calculation, simulation, datasheet). Laid out like the Engineering Requirements page on the shared form shell (`tools/shared/src/editor/shell/form.js`). Page: `tools/interface-definition/`. Mounted as a Workbench tab through `figure-editor/src/modules.js`.

## Position in the hierarchy

```mermaid
flowchart TD
  FE["figure-editor/src/modules.js (Workbench tab)"] --> IDX
  PAGE["index.qmd"] --> IDX
  DG["doc-generator (autofill)"] -->|"parseName, project, ..."| IDX
  subgraph IF["tools/interface-definition/src"]
    IDX["index.js: meta, mount, readContext"]
    ST["state.js: createSession"]
    VW["view.js: createView"]
    TY["types.js: TYPES, PRESETS"]
    EX["exports.js + export-provider.js"]
    STR["strings.js, fill.js"]
  end
  IDX -->|lazy| ST & VW
  ST --> TY
  VW --> EX

  ST --> DES["shared/src/design/: schema, interface, read, trace, nav"]
  VW --> DES
  ST --> SH["shared: history.js, editor/store.js"]
  VW --> SHELL["shared/editor/shell: form.js, rail.js, html.js"]
  IDX -.->|"reads, never writes"| REQ[("localStorage requirements/requirements")]
  IDX -.->|"reads, never writes"| BDS[("localStorage block-diagram/source")]
```

All rules and edits live as pure functions in `tools/shared/src/design/` (shared with Block Diagram, Requirements and Doc Generator). `state.js` holds the value, Undo and autosave; `view.js` the DOM.


## Public interface

```js
export const meta = {
  id: "interface-definition", name: "Interface Definition", interface: 1,
  reads: [], writes: [],
  options: ["storage", "embedded", "links", "sourceStorage"],
  cannotShow: [],
};
const tool = await mount(element, { storage, embedded, links, sourceStorage });
// tool: { meta, session, panes, load(text), save(), refresh(), on, off, undo(), redo(), destroy() }
```

- No shared format; `load(text)` and `save()` take and give this tool's own JSON, format `design-interfaces/0.1` (`INTERFACE_FORMAT` in `shared/src/design/schema.js`). `load` throws the first problem of a bad document. (One argument, not `load(format, text)`: a known deviation from `tool.js`.)
- `storage`: key prefix. Autosave key `${prefix}interfaces` (page prefix `interface-definition/`); rail `${key}-rail`. Disconnected (`?embed`, or `embedded` without `links: true`): prefix `embed/`, and nothing of other tools is read.
- `sourceStorage`: the Block Diagram autosave key to read (default `block-diagram/source`; the Workbench keeps the diagram under its own prefix, BUG26).
- `refresh()`: re-read the other tools' autosaves (`readContext`).
- Event `change`, no payload (`session.subscribe`).
- `#<id>` in the address focuses the list row with that `data-id`. Cross-tool links: `shared/src/design/nav.js` (standalone `../interface-definition/#IF-1`; Workbench `../workbench/?view=<tab>#<id>`). Block Diagram's "Open linked interface" opens it in a new tab, never when embedded.

### Document

```js
// { format: "design-interfaces/0.1", seq, interfaces: [{ id, type, from, to, fromLabel, toLabel, erIds, properties: [
//     { id, name, value, why: { kind: "er"|"block"|"components", ref, text } | null,
//       how: { kinds: ["calculation"|"simulation"|"datasheet"], text } | null } ] }] }
export const OUTSIDE = "outside";   // an end beyond the system
export const SYSTEM = "system";     // an end on the system, not yet given to a block
export const MIN_PROPERTIES = 3;
```

Names (`from_to_type`) are derived from the ends, never stored (`interfaceName`). System interfaces are `outside_to_type` or `from_outside_type` and need an ER. An interface with fewer than three properties is flagged in the Results pane; the list row shows one mark and word. Flag codes shown by the form: `missing-end`, `unknown-block`, `orphan-interface`, `unknown-er`, `few-properties`, `no-value`, `no-why`, `unknown-why`, `no-how`, `no-arrow` (`interfaceFlags`).

### Session (`src/state.js`, no DOM)

```js
const s = createSession({ storage, key, onFail, legacy });
s.doc;  s.message;  s.canUndo;  s.canRedo;  s.pending;   // pending: { choices } while two old autosaves differ
s.addInterface({ type, from, to, ... }) -> id;  s.commitInterface(id|null, fields) -> id   // builder Add or Save, one Undo step
  s.editInterface(id, patch);  s.removeInterface(id)
s.addProperty(id, { name }) -> id;  s.editProperty(id, pid, patch);  s.removeProperty(id, pid)
s.setContext({ requirements?, diagram? });  s.flags();  s.name(id);  s.chooseLegacy(index | null)
s.undo();  s.redo();  s.load(text);  s.save();  s.subscribe(fn(kind))   // kind: "text" | "structure"
```

A text edit tells listeners `"text"` so the form is not redrawn (focus stays). Everything else is `"structure"`. A first type fills the common properties of that type from `types.js`.

### Types (`src/types.js`)

`TYPES` (15 entries: `dcpwr`, `acpwr`, `usrin`, `usrout`, `comm`, `rf`, `asig`, `dsig`, `smech`, `dmech`, `sw`, `envin`, `envout`, `data`, `other`), each `{ code, name, description, common, possible }`; `PRESETS` (`usb`, `acwall`, `uart`); `typeInfo(code)`, `preset(id)`. Names, descriptions and property wording are Blake's (`docs/inbox/interfaces.md`). Codes marked in the file as proposed by the Steward are for Blake to confirm.

### Exports

`toJson(doc)` and `toMarkdown(doc)` (`exports.js`, pure; a Markdown table per interface). `dataProvider({ doc, download })` in `export-provider.js` gives the Export window two files: `interfaces.json`, `interfaces.md`.

## Data flow

```mermaid
flowchart LR
  OLD[("block-diagram/source<br/>interface-definition/source (old)")] -->|"legacy(): arrow props, once"| S["session"]
  OWN[("interface-definition/interfaces")] --> S
  REQ[("requirements/requirements")] -->|"readContext: ER ids"| CTX["session.setContext"]
  DIA[("block-diagram/source")] -->|"readContext: blocks"| CTX
  CTX --> FL["flags()"]
  S -->|"edit: one Undo step"| S
  S -->|"store.schedule"| OWN
  S --> VW["view.js"] --> USER
```

Old data: arrow `props` in an older Block Diagram autosave (`interface-definition/source`, `block-diagram/source`) move over once as interfaces. If the copies differ the page asks which to use (`pending`, `chooseLegacy`). Connected, the tool reads the Requirements and Block Diagram autosaves and never writes them.

## Files

| File | Role |
|---|---|
| `src/index.js` | `meta`, `mount`, `readContext` |
| `src/state.js`, `src/view.js` | Session and DOM form |
| `src/types.js` | Interface types and presets (data) |
| `src/checks.js` | The checker's rows: one per property an interface needs, from `interfaceFlags` |
| `src/exports.js`, `src/export-provider.js` | Export formats and window target |
| `src/strings.js`, `src/fill.js`, `strings.md`, `strings.json`, `strings.state.json` | Strings (edit `strings.md`); `fill` replaces `{slots}` |
| `src/interface-definition.css` | Page CSS |

## Tests

`quarto run tools/interface-definition/test/run.js` (9 files: `model`, `state`, `types`, `view`, `export`, `checks`, `context`, `ifstyle`, and `shared-set`, which edits one interface set from this tool, the Block Diagram and two browser tabs; `form-dom.js` and `sample.js` are helpers). In CI.

## Extend

New interface type: add a `type(...)` row to `TYPES` in `types.js` (code, name, description, common and possible properties). New flag: add the code in `shared/src/design/trace.js`, list it in `FORM_CODES` in `shared/src/design/interface.js`, and write its text in `strings.md`.
