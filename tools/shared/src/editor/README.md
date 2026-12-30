# tools/shared/src/editor

The shared editor core. A tool gives `createEditor` one configuration object; the core supplies camera, selection, gestures, hit testing, undo, autosave, panes, typesetting, exports and the page shell, and returns the mount interface (`tools/shared/src/tool.js`). The Block Diagram mounts it; the FSM and Interface editors use the shell and parts of it.

Parent: [tools/shared/src](../README.md). Children: [shell/](shell/README.md) (the page chrome), [symbols/](symbols/README.md) (the symbol system). Imports nothing outside `tools/shared/`.

## Parts and dependencies

```mermaid
flowchart TD
  E["editor.js createEditor(root, config, options)"]
  E --> CAM[camera.js]
  E --> SEL[selection.js]
  E --> GES[gesture.js]
  E --> HIT[hit.js]
  E --> PANE[pane.js]
  E --> KEYS[keys.js]
  E --> STORE[store.js]
  E --> EXP[exports.js]
  E --> TS[typeset.js]
  E --> SYM[symbols-pane.js]
  E --> ST[status.js]
  E --> SHELL["shell/ createShell, export-window, export-provider"]
  E --> HIST["../history.js createHistory"]
  E --> TOOL["../tool.js changes, emitter, shown"]
  GES -.->|"takes a history by argument"| HIST
  subgraph standalone["used by tools, not imported by editor.js"]
    ROUTER[router.js]
    DRAGS[drags.js]
    XML[xml.js]
  end
  SHELL --> LIFE[lifetime.js]
```

| File | Exports | Job |
|---|---|---|
| `editor.js` | `createEditor` | Puts the parts together from one config; returns interface 1 |
| `typeset.js` | `texOf`, `readsAsMaths`, `escapeText`, `parseTypeset`, `loadMathJax`, `typesetAll`, `createTypesetQueue`, `MATHJAX_URL`, `MATHJAX_SRI`, `MATHJAX_CONFIG` | TeX from label text, MathJax SVG to outlined path nodes, the pinned MathJax loader (browser only), a queue that runs one typeset at a time and reruns if asked again |
| `symbols-pane.js` | `mountSymbols`, `filterCatalog`, `listHtml`, `familyHtml` | The Symbols pane from `config.shell.catalog` (categories, search, family pop-over); a chosen size reaches the mode as `ctx.args` |
| `xml.js` | `parseXml`, `attr`, `writeXml`, `walk` | Small XML reader and writer, no DOM |
| `camera.js` | `createCamera`, `MIN_SCALE` 0.004, `MAX_SCALE` 1, `WHEEL_FACTOR` 1.15 | `createCamera(svg, { onApply, scale, margin })` gives `cam`, `applyCamera`, `toWorld(evt)`, `zoomAt(factor, evt)`, `panBy`, `fit(box, { cover })`, `isFitted`, `refit` |
| `selection.js` | `defineSelection(kinds)` | Pure `none`, `total`, `has`, `only`, `toggle` (Shift), `union`, `prune(sel, live)`, `equal` over `{ kind: [ids] }` |
| `gesture.js` | `createGesture`, `panDelta`, `boxRect`, `moveDelta`, `resizeDeltas`, `exceeds` | `begin(kind, base, ctx)`, `preview(next)`, `end()` (ONE `history.push(base)` only if the document changed), `cancel()` (restores base). Base `null` is a drag that never writes the document (pan, box) |
| `align.js` | `around`, `alignDelta`, `alignLines` | Pure: the pull onto a neighbour's edge or centre during a move, and the guide lines to draw |
| `drags.js` | `createDrags`, `panDrag`, `boxDrag` | Drag handlers on the gesture contract |
| `hit.js` | `hitAt`, `inBoxOf`, `within`, `dist` | Providers `{ hits(doc, p, ctx), inBox(doc, box, ctx) }`; order is provider rank, then distance, stable on ties |
| `pane.js` | `field`, `choice`, `group`, `pair`, `esc`, `renderPane`, `onFieldChange` | Markup builders; `renderPane(root, model, state, { onRebuild })` rebuilds only when `model.key` changes and always refreshes `[data-text]` and unfocused `[data-field]` values |
| `keys.js` | `keyAction(e, { selected })`, `bindKeys(target, { handle, letter, ctx, space })`, `PAN_STEP` 40 | Pure map of keys to actions (undo, redo, copy, paste, selectAll, save, delete, escape, zoomIn, zoomOut, fit; arrows move or pan) |
| `store.js` | `createStore`, `AUTOSAVE_MS` 800 | Debounced autosave; `schedule(text)`, `flush()`, `read()`, `attach(win, doc)` (flush on `pagehide` and when hidden); a failed write is reported once |
| `exports.js` | `createExports` | `formats` for `mountOutputActions`, `svg()`, `png()`, `project()`; each waits for the typeset queue and refuses while a label is untypeset |
| `status.js` | `createStatus` | The status line (`say`) |
| `router.js` | `route`, `snapAngle`, `roundHalfEven`, `directionProblems`, `onSegment`, `onPolyline`, `nearestOnPolyline`, `snapOntoPolyline` | Orthogonal edge router; the Schematic Editor's `router.js` re-exports it |
| `float-field.js`, `float-field.css` | `floatField(h, label, control, { id, hint })`, `syncFloat`, `setFieldError` | A field whose real `<label>` rests in the empty box and floats above it when filled |
| `ui-select.js` | `createUiSelect`, `hydrateSelects` | The shared select ([ui-select.README.md](ui-select.README.md)) |
| `lifetime.js` | `lifetime()` | Registers window/document listeners, observers and timers so `dispose()` gives them back |

## createEditor: the config seam

```js
createEditor(root, config, { storage, initial, actions, className })
// returns: load, save, undo, redo, on, off, destroy, command, commands, panes   (interface 1)
//          plus doc, selection, ready, exports, say, select, commit  (for the mounting tool and tests)
```

`createEditor` throws unless `config` has `format`, `kinds` and `draw`. DOM in `root`: `[bar, pane, box > svg, status]`.

What the tool supplies:

| Key | Shape |
|---|---|
| `format` | `{ id, storageName?, newDoc, parse, serialize, same? }`; storage key is `<storage><storageName ?? id>` |
| `defaultMode`, `title` | `title { get, set }` is the editable name; `outputLabel(doc)`; `fileStem?(doc)` |
| `units` | `{ grid, grids?, scale, margin, fit(doc) -> { min, max }, dots? }`; `dots` draws a dot grid behind the canvas, never exported; `grids` lists the steps the Grid cell cycles through (default half, full) |
| `kinds` | `{ name: { list(doc) -> ids, hits?(doc, p), inBox?(doc, box) -> ids, move(doc, ids, delta), remove?(doc, ids), handles?(doc, id) -> [{ name, p }], resize?(doc, id, name, delta) } }` |
| `buttons` | `[{ id, label, group, toggle?, run(ctx), enabled(ctx) }]`; `onMode(mode, say)`; `click(ctx, { p, top, wasSelected, shift })` for a press that did not move; `onAction(doc, action, data) -> { doc, message }` for pane `[data-action]` buttons |
| `connect?` | `{ portAt(doc, p, { mode, over }) -> { p, ... }, join(doc, from, to, via) -> { doc, message?, selection? } \| { error } }`, `strings.connectMiss`, `wire` (click a port, the rubber follows, click the target; drag works too; Esc, Delete or right-click cancels), optional `rubber(doc, from, at, to, via) -> SVG path data`, `corners` (a click off a port adds a grid point to `via`, Backspace takes one back) |
| `modes` | `[{ id, label, key?, down(ctx, p, e) }]`; ctx has `doc, commit, say, select, setMode, snap, selection`; `down` may return `false` to fall through; also `move(doc, ids, delta, { p, start, top })` and `resize(doc, id, name, delta, { shift, flags })`; hits and exports get `{ cache }` |
| `draw` | `draw(doc, { selection, cache, scale, mode }) -> SVG markup` |
| `texNeeded` | `texNeeded(doc) -> [tex]` |
| `pane` | `pane(doc, selection) -> { key, html, values, text }`; `onField(doc, name, value, selection) -> doc \| { doc, selection, message, error }` (the second form sets the selection after the edit, so a rename keeps it; with `error` the message is said and the field goes back) |
| `duplicate?` | `true`: Ctrl+D copies and pastes the selection through `copy` and `paste`, one Undo step, clipboard untouched; `strings.duplicated`, `strings.duplicateNone` |
| `rename?` | `rename(doc, hit) -> pane field name or null`: a double-click in the first mode selects the hit, opens the Selection pane and puts the cursor in that field |
| `align?` | `{ kind, box(doc, id) -> { min, max } }`: guides and a small pull while things of that kind are dragged |
| `shell.empty.starter?` | `{ label, build(doc) -> doc, message? }`: a button in the empty state; one Undo step |
| `onStep` | Optional `onStep(from, to)` on Undo and Redo, for an edit that also changed data outside the document |
| `exports` | `{ svg, png?, latex?, markdown?, projectFiles? }`; `copy?(doc, selection)`, `paste?(doc, clip) -> { doc, selection }`; `key?(e, ctx)` for letter keys; `strings` (every on-screen word is the tool's) |
| `shell?` | `{ label, view, symbols, count(doc), keys }`: toolbar groups from `buttons` and `modes` `group`, a rail and flyout, a status bar with count, grid and zoom cells, a Keys panel on `?`. `label` names the toolbar; `view` picks the rail's view (`blocks`, `machine`); `symbols` titles the pane holding modes with `pane: true`; `keys` are the tool's rows of the Keys panel. A mode or button with `pane: true` sits in the Symbols or Selection pane; a mode `key` is its single-key shortcut. Load `tools/shared/editor-shell.css` after `schematic-editor/editor.css` |

Export window: a config with `exports.svg` gets an Export button (File group), Ctrl+Enter and the command `exportWindow`. `exportKind` names files `<id>_<kind>.svg|png` (slide frame `<id>_<kind>_slide`); `<id>` is `fileStem(doc)`. Targets: Figures (figure, slide frame; SVG or PNG; 16:9 or 4:3) and Project (ZIP). Code: [shell/](shell/README.md).

```mermaid
sequenceDiagram
  participant U as person
  participant E as createEditor
  participant G as gesture.js
  participant H as history.js
  participant S as store.js
  participant B as tool.js bus
  U->>E: pointer down on a kind
  E->>G: begin("move", base, ctx)
  U->>E: pointer move
  E->>G: preview(next doc)
  U->>E: pointer up
  E->>G: end()
  G->>H: push(base) only if the doc changed
  E->>S: schedule(serialize(doc))  (800 ms)
  E->>B: report("<format.id>", key, text)  -> change event
```

## Storage

`format.id`/`storageName` under the host's prefix (`options.storage`), written by `store.js` after 800 ms and on `pagehide`; a failure is reported once and the editor keeps working.

## Tests

`quarto run tools/shared/test/run.js`: `editor-core`, `camera`, `selection`, `gesture`, `drags`, `hit`, `pane`, `typeset`, `editor-wire`, `disconnected`. The test tool is `test/editor-config.js` (two kinds, one mode, a pane, and the interface-1 adapter `contract.test.js` runs); `test/editor-page.js` gives the DOM page.

## How to extend

- A new kind of editable thing: add an entry to `config.kinds`; hit testing, selection, move and remove follow.
- A new tool mode: add to `config.modes` with `down(ctx, p, e)`.
- A new toolbar button: add to `config.buttons` with a `group`.
- Code moved here from the Schematic Editor keeps a re-export in the old place (`router.js`, `labels.js`, `mathjax.js`, `view.js`, `app.js`).

## checker.js

The shared results-pane checker (ER8, IF5): three collapsible sections (Checker open, Flags, To fix), header buttons with `aria-expanded`. Run: a tool calls `createChecker({ doc, strings })`, mounts `.el`, and calls `paint({ rows, flags, fixes })` on every change. Inputs: rows (id, label, state `problem|fix|hint|ask|ok`, explain, optional weak/strong example), flags (grouped by property, soft ones as hints), fixes (text, `jump()`). `rowState` maps a rule result to a state; empty is always `problem`. Output: DOM only. Tests: `tools/shared/test/checker.test.js`.
