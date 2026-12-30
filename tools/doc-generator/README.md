# Documentation Generator (`tools/doc-generator`)

Builds a design document from an outline. The student writes or uploads Markdown for each section and the tool compiles it to LaTeX (IEEEtran, IEEE labels and references). Sections can autofill from the Block Diagram, Interface Definition and Requirements tools. Page: `tools/doc-generator/` (`index.qmd`). Mounted as a Workbench tab through `figure-editor/src/modules.js`.

## Position in the hierarchy

```mermaid
flowchart TD
  FE["figure-editor (Workbench tab)"] --> IDX
  PAGE["index.qmd"] --> IDX
  subgraph DG["tools/doc-generator/src"]
    IDX["index.js: meta, mount"]
    ST["state.js: createSession"]
    VW["view.js: createView"]
    MOD["model.js: document, compile"]
    OUT["outline.js, outline-edit.js, outline-io.js, outline-view.js"]
    LIB["library.js: My outlines"]
    SRC["sources.js: read sources"]
    AF["autofill.js: adapters"]
    MD["markdown.js: Markdown to LaTeX"]
    PIO["projectio.js, export-provider.js"]
    PRE["presets/: system-doc, block-doc, jd1"]
  end
  IDX -->|lazy| ST & VW & MOD & SRC
  ST --> MOD & LIB & AF & SRC
  MOD --> OUT & MD & AF
  OUT --> PRE
  VW --> OUT & PIO
  SRC --> BD["block-diagram/src/index.js"]
  AF --> BD
  AF --> IFD["interface-definition/src/index.js"]
  SRC & AF --> LR["logic/requirements/src/index.js (v1 reader)"]
  ST & VW --> SH["shared: history, editor/store, editor/shell, project.js, zip-write.js, design/*, embed.js"]
```

Dependencies on other tools go only through their `src/index.js` (boundary test). The tool reads other tools' autosaves from `localStorage` by key, never their code paths. It writes nothing to them.

## Public interface

```js
export const meta = {
  id: "doc-generator", name: "Documentation Generator", interface: 1,
  reads: [], writes: [],
  options: ["storage", "embedded", "links", "styles", "defaultStyle", "exports"],
  cannotShow: [],
};
const tool = await mount(element, { storage, embedded, links, styles, defaultStyle, exports });
// tool: { meta, session, panes: [], load(text), save(), on, off, undo(), redo(), destroy() }
```

- No shared format. `load(text)` and `save()` take and return the document JSON, format `doc-generator/1`, one argument (a known deviation from `tool.js`'s `load(format, text)`). `save()` is `serializeDoc(session.doc)`.
- `storage`: key prefix; autosave key `${prefix}document` (page `doc-generator/document`). Autosave envelope `{ version: 1, doc, sources }`. Attached figure files are not autosaved; they stay in the session and travel in the project ZIP. Disconnected (`?embed`, or `embedded` without `links: true`): prefix `embed/`, `live()` returns no sources.
- `panes: []`: the tool docks nothing in a host rail.
- Opened as `#<id>`, it scrolls to and focuses the element with that `data-id`, if any (`focusTarget`).
- Event `change`, no payload.

### Document styles and embed options (`src/styles.js`, DOCFIG2)

Styles: `ieee` (IEEEtran, the default), `article`, `corporate` (business report; same look as `tools/md-to-latex`). The document keeps its choice in `style`; the Document card has a Style picker (hidden when only one style is offered). `compile` uses the style's class, preamble, heading space and table style.

The embedder limits what is offered:

| Option | Mount option | URL parameter | Values |
|---|---|---|---|
| Styles offered | `styles: ["ieee", "corporate"]` | `?styles=ieee,corporate` | `ieee`, `article`, `corporate` |
| Default style | `defaultStyle: "corporate"` | `?style=corporate` | one offered style |
| Export formats | `exports: ["tex"]` | `?exports=tex,figures` | `project`, `tex`, `figures` |

Example iframe: `tools/doc-generator/?embed&styles=article,corporate&style=corporate&exports=tex`. URL parameters apply only with `?embed`; a standalone page offers everything. Mount options override URL parameters. Without `tex`, the Copy LaTeX action is hidden too (the LaTeX preview stays visible). `embedConfig` validates them: unknown ids are dropped, an empty or non-list value offers everything, a default that is not offered becomes the first offered style; each fallback logs a console warning, nothing throws. A loaded document whose style is not offered compiles in the default. A target (Project or Data) with no allowed format is turned off in the Export window.

### Document (`src/model.js`)

```js
// Document: { format: "doc-generator/1", outlineId, outline: null | custom outline, front: { <key>: text },
//   sections: { <section id>: { body, auto } }, repeats: { <repeat id>: [{ key, name, owner }] }, seq,
//   orphans: [{ id, title, body }] }   // text of sections an outline edit removed: kept, never compiled
export const FORMAT = "doc-generator/1";
export function compile(doc, sources = {}, attached = [], options = {})   // -> { tex, warnings, unfilled, figures: [{ name, svg }], files }
```

A section with an autofill adapter follows its source (`auto`, the default) until its text is typed; "Autofill again" turns it back on. Unfilled sections give `% UNFILLED: title` and a red `\textcolor{red}{TODO: title}` line (adds `xcolor`); `compile(doc, sources, attached, { todoMarkers: false })` turns the red line off. Every edit is a pure function returning a new document, so `shared/src/history.js` can keep whole values.

### Outline (`src/outline.js`, `outline-edit.js`, `outline-io.js`)

```js
// Outline: { format: "doc-outline/1", id, name, front: [{ key, label, hint }], sections: [Node] }
// Node:    { id, title, hint?, kind?: "text"|"references"|"toc", body?: false, autofill?: name,
//            starter?: Markdown, repeat?: { id, label }, children?: [Node] }
export const PRESETS = [systemDoc, blockDoc, jd1];       // data files in src/presets/
export const ADAPTERS = ["er", "system-diagram", "architecture-diagram", "block-list",
                         "system-interfaces", "block-diagram", "block-interfaces", "er-trace", "verification"];
export const MAX_DEPTH = 5;
```

A node with `repeat` is written once per instance (`Block 1`, `Block 2`...); its title may use `{n} {name} {owner}` and its section ids become `<id>@<instance key>`. Edits (`addSection`, `renameSection`, `moveSection`, `removeSection`, `setAutofill`, ...) return `{ outline, id?, error }`, never change their input, and are checked with `outlineProblems`. Section ids are never made from titles and never reused. A block autofill outside a repeating section with no `block` front field is flagged "Needs a block" (`needsBlock`).

Outline files (`outline-io.js`): untrusted. Limits `MAX_OUTLINE` 1 MB, `MAX_FILE` 4 MB; JSON only; copied field by field so unknown fields and `__proto__` are dropped. One outline is a `doc-outline/1` object; many are a JSON array.

My outlines (`library.js`): `createLibrary({ key, storage, now })` with `list, get, save, add, rename, duplicate, remove`, each change returning `{ id, outline, error }`. Stored under `doc-generator/outlines` as `{ version: 1, outlines: [{ id, name, version, outline, updated }] }`, re-read before every change; two tabs: last write wins; a foreign version is never overwritten.

### Markdown subset (`src/markdown.js`)

`mdToLatex(md, { depth, prefix }) -> { tex, cites, figures, tables, warnings }`: headings, paragraphs, nested lists, fenced code, quotes, pipe tables (`Table: caption {#tbl:id}`), figures (`![caption](file.png){#fig:id}`), display maths (`$$ ... $$ {#eq:id}`), inline bold, italic, code, links, maths, `<br>`, citations `[@key; @key2]` and references `@fig:id`, `@tbl:id`, `@eq:id`, `@sec:id`. IEEEtran prints "Fig. 1" and "TABLE I"; references read "Fig. 1" and "Table I". `texEscape` here escapes `\ & % $ # _ { } ~ ^ < > |` (one of three differing copies, engineer review E6).

**Limits.** Maths is checked by a token scan: file, shell, definition, loop and output commands (a deny list), a bare `%`, `^^`, unknown or unbalanced environments are refused and shown as plain text. Displays written as LaTeX (`\begin{align}`, `equation`, `gather`, `multline`, `alignat`, `flalign`, `eqnarray`, starred or not) pass through the same scan; any other LaTeX command in the text is shown as text. Lists and quotes stop nesting where LaTeX does (4 of one kind, 6 in all); blocks stop at 20 levels. Runs over 100 000 characters stay plain; bold or maths over 3000 characters keeps its marks. Each case gives a warning with its line.

**Image groups.** Image lines with only blank lines between them (no paragraph, heading, list or code between) make ONE figure with subfigures (package `subcaption`, loaded in every preamble), labelled (a), (b), ...; each image's caption is its subcaption. Up to 3 per row (2 = halves, 3 = thirds, 4 = 2+2, 5 = 3+2, 7 = 3+2+2). An optional shared caption is the line right after the last image, starting `Figure:` or `Caption:` (any case). The group takes the `{#fig:id}` of its first image that has one (later ids are ignored with a warning); `@fig:id` gives "Fig. N" for the group. A blank line between images makes separate figures; a lone image is unchanged. Example:

```markdown
![Left](left.png){#fig:pair}
![Right](right.png)
Figure: Two views of the rig.

See @fig:pair.
```

produces (checked by the suite; not compiled here):

```latex
\begin{figure}[H]
\centering
\begin{subfigure}[b]{0.48\linewidth}
\centering
\includegraphics[width=\linewidth]{left.png}
\caption{Left}
\end{subfigure}\hfill
\begin{subfigure}[b]{0.48\linewidth}
\centering
\includegraphics[width=\linewidth]{right.png}
\caption{Right}
\end{subfigure}
\caption{Two views of the rig.}
\label{fig:pair}
\end{figure}

See Fig.~\ref{fig:pair}.
```

Package choice: `subcaption` in all classes. It works with IEEEtran and with `caption` (corporate loads `caption` first); `subfig` with `caption=false` is the alternative if IEEEtran complains. Not compiled here.

### Sources (`src/sources.js`, `autofill.js`)

```js
export const SOURCE_KEYS = { diagram: ["block-diagram/source"], requirements: ["requirements/requirements"],
                             interfaces: ["interface-definition/interfaces"] };
export function classify(text)                // -> { kind: "diagram"|"interfaces"|"document"|"requirements"|null, value | why }
export function readSources(storage)          // from the keys above, never a sweep of storage
export async function readFile(name, bytes)   // a JSON file or a project ZIP -> { sources, document, images, notes }
autofill(name, sources, ctx) -> { body, figures: [{ name, svg }], notes: [string] }   // ctx: { block }
```

Nothing is invented: a missing source gives an empty body and a note saying what is missing. An arrow with an `interfaceId` the set holds is filled from that interface; any other arrow from its own props.

PLAN1F adapters: `er-trace` (table ER, statement, customer requirements, interfaces, result; read through `shared/src/design` `readRequirements` and `readInterfaces`) and `verification` (table of ER checks and per-block property checks). Both need the Requirements source; the interface set is optional. Hand edits are never overwritten: typing turns `auto` off, and "Read from other tools" (refresh) only replaces sources, never typed text. Outlines name adapters as data (`autofill`). Gap left: interface tables still start from the diagram arrows (linked ones read the interface set); verification fields appear only in `verification`.

### Outputs

| Output | Source |
|---|---|
| One `.tex` | `session.result().tex` |
| `figures.zip` | SVG (`figures/<name>.svg`), PNG (rasterised), attached files; `zipStore` from `shared/src/zip-write.js` |
| Project ZIP `<stem>.zip` | `buildDocProject(doc, sources, { tex, figures }, attached)`: `doc-generator.json`, `outline.json`, `diagram.json`, `requirements.json`, `interfaces.json`, `figures/*`, derived `.tex` and SVG. On reopen the outline inside the document wins |

The Export window target is `docProvider({ session, pngs, download })` (`export-provider.js`): "project" gives the ZIP; "data" gives `.tex` and `figures.zip`. Outlines are shared with "Download outline" (`<name>.outline.json`) and "Export all my outlines".

## Data flow

```mermaid
flowchart LR
  OL["outline (preset / custom)"] --> EXP["expand(outline, repeats)"]
  SRCS[("other tools' autosaves, files, project ZIP")] -->|readSources / readFile| SRC["sources"]
  EXP --> SC["sectionContent: typed body or autofill(name, sources)"]
  SRC --> SC
  SC --> MD["mdToLatex per section"]
  MD --> TEX["compile: .tex + figures[]"]
  TEX --> PRV["docProvider: tex, figures.zip, project ZIP"]
  DOC["document JSON"] -->|"store.schedule"| AUTO[("doc-generator/document")]
```

## Files

| File | Role |
|---|---|
| `src/index.js` | `meta`, `mount` |
| `src/state.js` | `createSession`: document, sources, attached files, Undo, autosave, library |
| `src/view.js`, `src/outline-view.js`, `src/doc-generator.css` | DOM: sections, "Edit outline" |
| `src/model.js`, `src/markdown.js`, `src/autofill.js` | Pure core |
| `src/styles.js` | The three document styles and what an embedder may limit |
| `src/outline*.js`, `src/library.js` | Outline engine |
| `src/presets/system-doc.js`, `block-doc.js`, `jd1.js` | The outlines that ship with the tool (data) |
| `src/sources.js`, `src/projectio.js`, `src/export-provider.js` | Sources in; files out |
| `src/strings.js`, `strings.md`, `strings.json`, `strings.state.json` | Strings (edit `strings.md`) |

## Tests

`quarto run tools/doc-generator/test/run.js` (18 files, in CI; `sample.js` is a helper).

| Files | What they check |
|---|---|
| `model`, `outline`, `outline-edit`, `outline-view`, `library`, `session`, `tool` | Document, outlines, "My outlines", session, mount |
| `markdown`, `figgroup`, `capalign`, `pagebreak`, `pathfix`, `lamp-figures` | Markdown to LaTeX: subset, image groups, alignment, page breaks, file names, figure defects found in one real document |
| `styles`, `shell`, `docstyle`, `float-css`, `ui-select` | Document styles, the page's shell and look |

`pagebreak-check.js` is a tool, not a test: it checks a compiled PDF (see "Page breaks").

## Extend

New outline: add a data file in `src/presets/` (default export, `doc-outline/1`) and list it in `PRESETS` in `outline.js`. New autofill adapter: add its name to `ADAPTERS` and `NEEDS` in `autofill.js`, a branch in `autofill()`, and a test; the outline editor offers it from `ADAPTERS`. New Markdown construct: `markdown.js` plus `markdown.test.js`.

## Figures

**Alignment (`fig-align`).** `{fig-align="left"}` or `{fig-align="right"}` on an image aligns the figure and its caption: `\raggedright` with `\captionsetup{justification=raggedright,singlelinecheck=false}`, or `\raggedleft` with the raggedleft caption. Centre (the default, and any other value) keeps `\centering`. In an image group each subfigure follows its own image; the shared caption follows the first image. Works in IEEEtran, article and corporate (`subcaption` loads `caption`).

Every `![caption](file){#fig:id}` becomes a non-floating `\begin{figure}[H]` (the `float` package), so it stays at its Markdown position in the .tex and in anything built from it. Captions, "Fig. N" numbers and `@fig:id` references are unchanged. There is no separate HTML or Markdown output.

## Page breaks

Headings do not strand at a page foot. Every heading gets Needspace before it, one amount per level: sections 9, subsections 8, deeper levels 7 baselineskip lines (IEEEtran columns: 5, 4, 3). A heading followed by another heading reserves both amounts, plus 2 lines. A heading that opens a figure, table or Quarto div reserves `0.25\textheight` instead. The preamble loads `needspace` once and sets clubpenalty, widowpenalty and displaywidowpenalty to 10000; article and corporate add `\raggedbottom`.

Check a compiled PDF: `node tools/doc-generator/test/pagebreak-check.js <file.pdf> <source.md>` prints each stranded heading (last on its page, or fewer than 3 body lines below it) and a count. A heading run above a body is not stranded.
