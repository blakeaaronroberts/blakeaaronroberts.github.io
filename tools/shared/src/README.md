# tools/shared/src

The shared JavaScript modules. Plain ES modules, loaded by the browser as they are in git; most have no DOM at import time, so Deno tests import them directly. Sub-folders have their own README (see the table at the end).

Parent: [tools/shared](../README.md). Imports nothing outside `tools/shared/`.

## Module inventory

| File | One job | Used by |
|---|---|---|
| `tool.js` | The mount contract, event bus and change tracking ([tools/shared README](../README.md)) | every tool |
| `tools.js` | `TOOLS` list (id, name, path, group), `toolHref(tool)`, `toolById(id)`, `TOOLS_BASE` | `shell.js`, navbar test |
| `roles.js` | `figureRole(name, { dark })`: a `--fig-*` colour from the page theme, or `undefined` without a page | drawing code |
| `openurl.js` | `openableUrl(value, base, origin)` returns `{ url }` or `{ error }`: same-origin http(s) or same-origin `blob:` only | editors' `?open=` |
| `manifest.js` | `verifyManifest(manifest, read)`: missing, resized or changed files of a pinned copy | tests |
| `theme.js` | `isDark`, `setTheme`, `applyTheme`, `followSiteTheme`: follows Quarto's light/dark switch | the shell |
| `history.js` | `createHistory(options)`, `linkHistory`: bounded undo/redo of whole values | editors |
| `shell.js` | `mountShell(root, { current, title })`, `toolButton`, `editableName`, `attachProjectName`: the logic tools' plain toolbar | logic tools |
| `frame.js` | `startFrame()`: writes `--ui-top` from the navbar's measured bottom edge | pages |
| `embed.js` | `?embed` handling (below) | every tool page |
| `handoff.js` | Hand a circuit or function to the Workbench through `localStorage` | tool pages, Workbench |
| `project.js` | The project ZIP: `buildProject`, `openProject`, `checkProject`, `STORAGE_KEYS` | Workbench |
| `zip-read.js` | `readZip(input, limits)`, `ZIP_LIMITS`, `ZipError`, `nameKey`, `unsafeNameReason`, `crc32` | `project.js` |
| `zip-write.js` | `zipStore(files)`: stored entries only | `project.js`, doc-generator |
| `output-actions.js` | `mountOutputActions(output, { label, formats })`: Copy and Export beside an output | logic tools, editors |
| `svg-png.js` | `pngOf(svgText)`, `pngOfPx`, `pngSize`: rasterise an SVG (300 dpi, 16000 px cap) | exports |
| `slide-layout.js` | Slide formats, layouts, `defaultSlide`, `withLayout`, `cleanSlide`, `layoutThumb` | Slides, Workbench |
| `figure-ref.js` | The `figure` fenced-block grammar: `parseFigure`, `writeFigure`, `fencedFigure`, `figureBlocks` | doc-generator, Slides |
| `svjob.js` | SystemVerilog import, the page's side (below) | `svinput.js` |
| `sv-worker.js` | The Web Worker that runs the pinned importer | `svjob.js` |
| `svinput.js`, `svinput-panel.js` | Headless import-and-check; the panel a page mounts | analyzer, Workbench |
| `svlabels.js`, `svlayout.js` | TeX port labels, default layout for imported gate-level circuits | `svjob.js` |
| `yowasp-fetch.js`, `yowasp-cache.js` | Serve Yosys's five file requests from pre-gzipped files; keep them in Cache Storage | `sv-worker.js` |
| `portlabels.js` | `plainLabel`, `portLabels(circuit)` | exports |
| `icons.js` | `ICONS`, `iconSvg(id, cls)`: the one icon set | shells |
| `mathjax.js` | `VERSION` (4.1.3), `LOADER`, `MATHJAX`: the pinned MathJax URL, hash and configuration | `editor/typeset.js`, `logic/ui.js` |
| `projectname.js` | `resolveName`, `projectSlug`, `NAME_MAX` (80), `STEM_MAX` (64): the project name rules | shells |
| `strings.js` | `STRINGS`: the few words shared code shows itself (the guide button, damaged saved work) | `guide-panel.js`, editors |
| `guide-slug.js` | `guideSlug(id)`, `guideId({ path, view })`, `GUIDE_SLUGS`: which guide page belongs to a tool or Workbench tab | the shell |
| `guide-panel.js` | `createGuidePanel(...)`: the in-page guide, an iframe on `guides/<slug>.html?embed=1`, loaded on first open | the shell |
| `tips.js` (`tips/place.js`, `events.js`, `controller.js`) | `startTips({ win, doc })`: `[data-tip]` tooltips that no ancestor clips. Use `data-tip`, never `title=`, on a control | the shell, pages |
| `range.js` | `rangePercent`, `fillRange`, `bindRanges`: fill colour of a range input | pages |
| `source-buttons.js` | `SOURCE_BUTTONS`, `sourceButtonsHtml`: Open/Paste/Save buttons for source pickers | logic tools |

## Quick embed (`embed.js`)

A page opened with `?embed` shows the tool alone, for an iframe: no site navbar or footer, nothing that leads to another page. It is the whole page with parts hidden, not access control. `_includes/embed.html` sets `html.ts-embed` before the page draws; the rules are in `../shell.css`.

```js
export const SIZE_MESSAGE = "tool-size";
export const EDITOR_HEIGHT = 640;
export function embedded(win = globalThis)      // ?embed or html.ts-embed
export const storageKey = (key, win) => embedded(win) ? `embed/${key}` : key
export const isDisconnected = (options = {}, win) => /* embedded, links:false, or embedded without links:true */
export const embedStorage = (prefix) => /* "embed/" + prefix */
export function startEmbed(tool, { win, doc, always })   // call once after mount
export function leaving(node)                           // mark a control that opens another page
```

The page posts `{ type: "tool-size", tool, height }` to its parent. A logic tool sends its height each time it changes; an editor sends `EDITOR_HEIGHT` once.

```html
<iframe src="https://example.org/tools/logic/kmap/?embed" title="K-map" width="100%" height="640"></iframe>
```

A new tool page loads `shell.css`, calls `startEmbed`, and marks any control that opens another tool with `leaving` (or `data-leaves`).

## Hand-off (`handoff.js`)

A tool page stashes its state; the Workbench takes it once.

```js
export const KEY = "ts-handoff/v1";
export const MAX_AGE = 5 * 60 * 1000;
stash(storage, { format, text }, now)   // format "circuit" or "function"; false when refused or embedded
take(storage, now)                      // { format, text } once, then null; older than MAX_AGE is dropped
workbenchUrl(page, { view, handoff = true })
circuitOf({ format, text })             // Workbench side: { text } or { error }; a function is built into a circuit
```

```mermaid
sequenceDiagram
  participant T as tool page
  participant S as localStorage ts-handoff/v1
  participant W as Workbench page
  T->>S: stash({format, text})
  T->>W: navigate workbenchUrl(page) ?handoff=1
  W->>S: take() (reads and removes)
  W->>W: circuitOf(entry) then load into the editor
```

## Project file (`project.js`, `zip-read.js`, `zip-write.js`)

No DOM, no storage access. A project is a ZIP of `project.json` (format `project/0.1`, each file with role, size and SHA-256) plus the files.

```js
export const FORMAT = "project/0.1";
export const MANIFEST = "project.json";
export const ROLES = ["circuit", "timing", "truth", "simulator", "settings", "history", "deck", "source", "image", "diagram", "fsm", "requirements", "docgen", "derived"];
buildProject({ name, files, author, date, tool = "workbench" })  // -> { manifest, bytes }
openProject(bytes, limits)    // -> parts and problems (fatal or per part)
checkProject(files)           // refuses a manifest with a non-text or local-path name, tool, author or date (bad-manifest)
```

Storage keys a project carries (`STORAGE_KEYS`), as the Workbench stores them under `figure-editor/`:

| Part | File in ZIP | Storage key | Default |
|---|---|---|---|
| circuit | `circuit.json` | `figure-editor/autosave` | required |
| timing | `timing.json` | `timing-diagram/source` | optional |
| truth | `truth-table.json` | `figure-editor/truth-table:{id}` | optional |
| simulator | `simulator.json` | `figure-editor/simulator/scenario/{id}` | optional |
| settings | `settings.json` | `figure-editor/options` | optional |
| history | `history/saves.json` | `figure-editor/saves` | off |
| diagram | `diagram.json` | `figure-editor/block-diagram/source` | on |
| fsm | `fsm.json` | `figure-editor/fsm-editor/fsm` | on |
| requirements | `requirements.json` | `figure-editor/requirements/requirements` | on |
| docgen | `document.json` | `figure-editor/doc-generator/document` | on |

Never exported (`NEVER_EXPORTED`): `timing-diagram/send`, `figure-editor/tour-seen`, `figure-editor/private-theme`, `figure-editor/report-author`.

Names compare by `nameKey` (NFC, lower case). `unsafeNameReason` refuses control and bidi characters, Windows reserved names and a trailing dot or space. `readZip` limits (`ZIP_LIMITS`): 50 MB, 500 entries, 20 MB each, 100 MB expanded, ratio 100; it refuses encrypted, multi-disk, nested and truncated ZIPs with a `ZipError` code.

## SystemVerilog import (`svjob.js` and friends)

The pasted text is untrusted and slang is synchronous, so the import runs in a Worker that is terminated on timeout.

```js
const { files, error } = prepareFiles([{ name, text }, ...]);       // 200 KB in all, safe names
const { circuit, problems } = await runImport(files, { top }, { onProgress, onAsk, signal });   // never throws
endWarmWorker()
formatProblem(p)      // "file:line:column construct: message"
candidateTops(problems)
```

Limits: `TIME_LIMIT_MS` 20 s run, `STALL_MS` 20 s engine download with no new bytes, `COLD_CAP_MS` 3 min download, `IDLE_MS` 5 min for a kept Worker, `MAX_INPUT_BYTES` 200 KB.

Worker protocol (from `sv-worker.js`):

```
Page to Worker:   { id, files, top, synthesis, askFirst }
                  { id, consent: true | false }
Worker to page:   { id, event: { kind: "ask", bytes } }
                  { id, event: { kind: "download", file, done, total, doneAll, totalAll } }
                  { id, event: { kind: "cache", state: "hit" | "stored" } }
                  { id, event: { kind: "ready" } }
                  { id, ok: true, result, engine }  or  { id, ok: false, error, engine, engineProblem }
```

```mermaid
sequenceDiagram
  participant P as svinput-panel.js
  participant J as svjob.js
  participant W as sv-worker.js
  participant I as sv/import/sv/index.mjs
  participant Y as yowasp engine (.gz)
  P->>J: prepareFiles, runImport(files, {top})
  J->>W: { id, files, top, synthesis, askFirst }
  W->>I: importSystemVerilog(files, { top, engines })
  alt always_comb / always_ff / always_latch
    W-->>J: event ask (bytes)
    J-->>P: onAsk, consent
    W->>Y: fetch .gz or read Cache Storage
  end
  I-->>W: { circuit, problems }
  W-->>J: { id, ok, result }
  J-->>P: labelSvPorts + layoutSvCircuit applied, then circuit or formatted problems
```

`mountSvInput(host, { onCircuit, onRefused, load, note })` (browser only) reads, imports and checks; `onCircuit` receives a combinational module only: `circuit` (flat `circuit/0.3`), `imported`, `verdict`, `functions`, `names`, `top`. `onRefused` is called when a module is refused or has problems. Load `../svinput.css` beside it. Known limit of the pinned importer: a large constant `case` table whose default sits inside the `case` is synthesised as a ROM and refused.

## Output actions (`output-actions.js`)

```js
export const OUTPUT_FORMATS = { latex, markdown, svg, png }   // each { label, extension, mime, action: "copy" | "export" }
mountOutputActions(output, { label, formats, exports, embed })
```

`formats` maps `latex`, `markdown`, `svg`, `png` to strings, Blobs or suppliers (functions are called at click time, so they reflect the current state). Copy is one click in the format chosen by the TeX/MD switch (key `fe-copy-format`). `logic/output.js` builds the map for the logic tools.

## Tests

`test/` holds a test per module (`handoff.test.js`, `project.test.js`, `embed.test.js`, `svinput.test.js`, `output-actions.test.js` and so on); see [test/README.md](../test/README.md).

## Sub-folders

| Folder | README |
|---|---|
| `design/` | [design](design/README.md) |
| `editor/` (with `shell/`, `symbols/`) | [editor](editor/README.md) |
| `logic/` (with `model/`) | [logic](logic/README.md) |
| `sim/` | [sim](sim/README.md) (circuit-model's own README, a pinned file listed in `sim/MANIFEST.json`; not edited here) |
| `sv/` | [sv](sv/README.md) |

## library.js (figure library)

What: figures (`{name, kind, source, svg, hash, updated}`) kept in IndexedDB for reuse across tools; also a tool's own files across reloads.
Use: `openLibrary({ own })`, then `put({name, kind, source, svg})`, `get(kind, name)`, `list()`, `remove(kind, name)`, `getState(key)`, `setState(key, value)`. Kinds: `circuit`, `wavedrom`, `svg`. `put(figure, { keep: true })` (used for default names) never replaces a different figure: it takes `name_2`, `name_3`, ... Disconnected and `?embed` pages use a separate database.
