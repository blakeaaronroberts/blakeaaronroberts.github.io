# Block Diagram

A WYSIWYG block diagram editor (batch BD1): blocks with named pins, joined by edges with labels. A tool on the shared mount
interface (`tools/shared/src/tool.js`, interface 1) and a **configuration of the shared editor core**
(`tools/shared/src/editor/`, `createEditor`). The Interface Definition tool is a second configuration of the same core and
reuses this tool's config and strings.

Status: draft. Written from the source on 2026-12-16; where this page and the code disagree, the code wins.

## Position in the hierarchy

```mermaid
flowchart TD
  WB["figure-editor (Workbench)<br/>Block Diagram tab: { embedded: true, storage }"] --> IDX
  PAGE["tools/block-diagram/index.qmd"] --> IDX
  IFD["interface-definition<br/>imports config, createConfig, STRINGS"] --> IDX
  DG["doc-generator<br/>imports doc and views"] --> IDX
  subgraph BD["tools/block-diagram"]
    IDX["src/index.js<br/>meta, mount, exports"]
    CFG["src/config.js<br/>createConfig(pack, { interfaces, workbench })"]
    DOC["src/doc.js<br/>model and edits"]
    DRW["src/draw.js<br/>SVG"]
    VWS["src/views.js<br/>naming rule, three views"]
    LNK["src/links.js<br/>interface set store"]
    STR["src/strings.js"]
  end
  CORE["shared/src/editor<br/>createEditor, router, symbols/block.js"]
  DES["shared/src/design<br/>schema.js, nav.js"]
  IDX --> CFG --> DOC
  CFG --> DRW
  CFG --> STR
  IDX --> LNK
  LNK --> DES
  VWS --> DOC
  DOC --> CORE
  IDX -->|"import() on demand"| CORE
```

- **Depends on:** `tools/shared/src/editor/` (core, `router.js`, `symbols/block.js`, `symbols/pack.js`),
  `shared/src/design/` (`schema.js`, `nav.js`: the interface set and the `#<id>` address), `embed.js`, `tool.js`. It reads the
  symbol pack through the `pack` option (a URL, a loaded pack or a read function).
- **Depended on by:** `tools/figure-editor` (tab), `tools/interface-definition` (config, strings, document), `tools/doc-generator`.
- It imports no other tool's `src`. Tests do import `tools/schematic-editor/src` for the pack.

## Mount contract

```js
export const meta = {
  id: "block-diagram",
  name: STRINGS.toolName,
  interface: 1,
  reads: ["block-diagram"],
  writes: ["block-diagram"],
  options: ["storage", "embedded", "links", "pack"],
  cannotShow: [],
};

const tool = await mount(element, { storage, pack })   // storage: key prefix for the autosave; none keeps nothing
```

| Member | Behaviour |
|---|---|
| `load("block-diagram", text)` | Core `load` after `requireFormat`. Reads `block-diagram/0.7`; `0.1` to `0.6` open and migrate. |
| `save("block-diagram")` | `block-diagram/0.7` JSON text. |
| `on` / `off` | `change` (text read on demand, none while a load runs), `status`. |
| `command(name)` | `new`, `export` (SVG), `exportPng`, `undo`, `redo`. Any other name throws. |
| `commands()` | `["new", "export", "exportPng", "undo", "redo"]` |
| `destroy()` | Removes the `hashchange` listener, then the core's `destroy`. |
| Everything else | The core's object (`panes`, `doc`, `commit`, `select`, `exports`, `say`). |

| Option | Meaning |
|---|---|
| `storage` | Key prefix. The document autosaves to `<storage>source`. In an embed it goes through `embedStorage`. |
| `pack` | Symbol pack for the blocks' line weight; none uses the built-in weight (`plainPack`). |
| `embedded` | Class `bd bd-embedded`; sets `workbench: true` in the config. |
| `links` | In an embed, the interface set is not linked (`interfaces: null`). |

Address: a page opened as `#<block or arrow id>` (from another tool, `shared/src/design/nav.js`) selects that block or edge;
an id that names nothing is ignored.

### Exports of `src/index.js`

```js
export * from "./doc.js";
export { EXTERNAL, NAMES, SYSTEM_ID, VIEWS, fullName, parseName, part, project, syncNames, typeOf } from "./views.js";
export { diagramBody, diagramSvg, exportFormats, LABEL_PX, outputName, plainPack, typesetNeeded } from "./draw.js";
// For a tool that is a configuration of the same editor core (Interface Definition, IF1): this config and its strings.
export { config, createConfig, STRINGS } from "./config.js";
```

## File format

`block-diagram/0.7` (`FORMAT` in `doc.js`):

```js
// { format, title, seq, blocks: [Block], edges: [Edge] }
// Block: { id, symbol: "block", x, y, params, name, tag, desc, link }
//   x, y   top-left corner in px, on the 10 px grid
//   params { shape: rect | circle | triangle | diamond | chevron, w, h (whole modules), pins?: { left, right, top, bottom: [name | {name, label}] } }
//   name   text inside the shape   tag  free label, drawn outside   desc  a small line under the name
//   link   the file name of a child diagram (not followed in v1; no nesting)
// Edge: { id, from: { block, port }, to: { block, port }, arrows: "none" | "start" | "end" | "both",
//         label: { text, mode: "text" | "tex", t } | null, props: { <name>: <string> } }
//   port is a pin name, or a grid port "@<side><k>": the k-th 10 px grid mark along side n/e/s/w
```

| Version | Adds |
|---|---|
| 0.1, 0.2 | Free ports `{ shape, w, h in px, ports: [{ id, side, t }] }`; read by `migrateBlock` (a port becomes a pin on its side) |
| 0.3 | Not stated in the source comments; 0.3 files open and migrate |
| 0.4 | An edge's optional corners `via: [[x, y], ...]` in px |
| 0.5 | Grid ports `@<side><k>` (BUG17): every 10 px mark on a box border is a port, corners excluded |
| 0.6 | An edge's optional `interfaceId`, the link to an interface definition |
| 0.7 | One end of an edge may be free: `{ at, name }` (open arrow) |

A project ZIP holds the diagram as `diagram.json`. The Workbench carries it in its own project ZIP.

Derived fields (`w`, `h`, `ports`) are in memory for readers (the Interface Definition's views) and never saved. Fields
another tool fills go through `fillFields(doc, patch)`:

```js
// patch = { blocks: { <id>: { name, tag, desc, link } }, edges: { <id>: { label: { text, mode, t }, arrows, props } } }
export function fillFields(doc, patch = {}) { /* unknown ids and fields are skipped, never an error */ }
```

### Views and the naming rule (`views.js`)

An interface edge is named `from_to_type` (block names, then the type; the type may contain `_`). Three views are computed
on demand and never stored: `system` (the system block and the blocks tagged `external`, boundary edges only),
`architecture` (everything), `block` (one block and its neighbours). `project(doc, { view, blockId, names })` returns the
document to draw; `names: "abbreviated"` shortens labels.

### Interface links (`links.js`)

The interface set belongs to the Interface Definition tool. This tool only reads and writes its autosave so that an edge can
link to an interface: `storageInterfaces(storage, key)` gives `{ read(), write(set), fresh(), watch(fn) }`; `memoryInterfaces(set)` is the same in
memory for tests. The key is `interface-definition/interfaces`, under the diagram's own host prefix
(`interfacesKeyFor("figure-editor/block-diagram/")` gives `"figure-editor/interface-definition/interfaces"`).

## Data flow

```mermaid
flowchart LR
  IN["load('block-diagram', text)<br/>Open, project ZIP"] --> PRS["doc.parse<br/>migrate 0.1 to 0.5"]
  PRS --> D[("document")]
  UI["modes: Select, Connect<br/>pointer: drag, resize, border port"] --> ED["pure edits in doc.js"]
  ED --> D
  FILL["another tool: fillFields(doc, patch)"] --> D
  D --> DRW["draw.js diagramSvg<br/>labels typeset by shared MathJax"]
  DRW --> CAN["core canvas"]
  DRW --> EXP["SVG, PNG, LaTeX, Markdown image refs,<br/>project ZIP"]
  D -->|"autosave"| LS[("localStorage<br/>storage + 'source'")]
  D --> VW["views.project<br/>system, architecture, block"]
  LNK["links.js<br/>interface set"] --> CAN
```

- All text (names, tags, descriptions, edge labels) is typeset with the shared MathJax (`typesetNeeded` in `draw.js`); plain
  words become `\text{...}`. Until MathJax loads, the source text is drawn; an export refuses while any label is untypeset.
- Ports: drag border to border in Select, or use Connect (`W`). Saved named pins still load and can be removed.
- Labels: names centred and shrunk to fit; connector labels sit above a horizontal run, right of a vertical one.
- Export window (SHELL1.5): Export button or Ctrl+Enter; Figures (`<id>_block_diagram.svg|png`, slide frame `_slide`) and
  Project (ZIP). Provider: shared `editor/shell/export-provider.js`.

## Strings

Every on-screen string is in `src/strings.js` (`STRINGS`, `PLACE_NAMES`, `SIZE_NAMES`, `SHAPE_NAMES`, and `fill(text, params)`
for `{name}` slots). The editable copy is `tools/block-diagram/strings.md`, with `strings.json` and `strings.state.json`
(the STR1 process; `/updatestrings` applies Blake's edits). Those three files are excluded from the site build.

## Folders

| Folder | README |
|---|---|
| `src/` | [src/README.md](src/README.md) |
| `test/` | [test/README.md](test/README.md) |

## Run and test

```
quarto preview                                       # open tools/block-diagram/
quarto run tools/block-diagram/test/run.js           # tests
node tools/block-diagram/test/smoke.mjs              # headless Chromium; needs playwright
```

The smoke test skips typeset assertions when MathJax (jsDelivr) is unreachable.

## How to extend

| To add | Do |
|---|---|
| A shape | `shared/src/editor/symbols/block.js` (shared with the schematic), then `PLACEABLE`, `SIZES`/`FIT_FACTOR` in `doc.js`, `CATALOG` in `config.js`, and the string in `PLACE_NAMES`. |
| An edit | A pure function in `doc.js` (document in, document out) with a test in `doc.test.js`; wire it in `config.js` (`buttons`, `onField`, `onAction`). |
| A field another tool fills | Add it to `BLOCK_FIELDS` or the edge patch in `fillFields`. |
| A format version | Raise `FORMAT`, add the old one to `OLD_FORMATS`, keep `parse` migrating forward. |
| A tool on the same core | Import `createConfig` and `STRINGS` from `src/index.js` (as Interface Definition does). |

Rules: every edit returns a new document; colours and fonts from `themes/`; no string outside `strings.js`.

## Known drift

- The earlier page said the format was `block-diagram/0.5`; `FORMAT` is `block-diagram/0.7`.
- It named the strings file `strings/block-diagram.md`; the file is `tools/block-diagram/strings.md`.
- `MIN_SIZE` (`doc.js`) is unused outside its file (engineer review REV1, Appendix B).

## Open arrows (BDHOT1, format 0.7)

- One end of an arrow may be free: `{ at: [x, y], name }` in place of `{ block, port }`. Never both ends. It is a system-level interface; its name stands where an outside block's name would.
- Drawn in Connect mode only, from a port to empty canvas or from empty canvas to a port. Click-to-wire ends open on a double-click or Enter. A free end is not placed inside a block or within 10 px of one.
- Its name is set in the Selection pane. Its handle moves it, or joins it to a port and keeps the arrow's id, label and interface.
- A free end moves, copies and is deleted with its block. Names already stored in an interface set do not follow a later rename.
- A version before 0.7 refuses a 0.7 file.

## Editing extras (BDHOT1 step 5)

- Ctrl+D duplicates the selected blocks and the arrows between them, one grid step away. The clipboard is untouched; a copied arrow drops its interface link.
- A double-click in Select opens the Selection pane with the cursor in the name (block, free end) or label (arrow).
- Dragged blocks show dashed guides where an edge or centre lines up with a block in view, and are pulled onto a line that is off the grid.
- An empty diagram offers a starter example (`src/starter.js`, words in `STARTER`); one Undo step takes it back.

## Arrow-to-interface links (PLAN1E)

- With a linked arrow selected, the Selection pane edits the interface's name, description and signals (name, direction, width in bits)
  in that set. Each edit is one Undo step; Undo leaves later Interface Definition work alone (`rebaseSet`).
- An arrow's `interfaceId` links it to an interface definition. With an interface set (`links` store), the pane offers a dropdown, a stub button and a warning on an unlinked or unknown link (warn only). Embedded alone (no store) the link is severed: plain id field, no warning.
- Blocks tagged `outside` (legacy `external`) lie outside the system. The views come from `src/views.js`; the Doc Generator imports them from here.
