# Shared editor core

Parts any editor can use. Imports nothing outside `tools/shared/`. Draft.

- `typeset.js`: TeX from label text (`texOf`), MathJax SVG to outlined path nodes (`parseTypeset`), the pinned MathJax
  loader (`loadMathJax`, browser only), `typesetAll(needed, cache)`, and `createTypesetQueue({ needed, cache, redraw })`
  (one run at a time, reruns if asked again). Moved from the Schematic Editor (EC1.1); its `labels.js` and `mathjax.js`
  re-export.
- `symbols-pane.js`: the Symbols pane from `config.shell.catalog` (categories, search, family pop-over; SHELL1.8). `createEditor` mounts it; a chosen size reaches the mode as `ctx.args`.
- `xml.js`: small XML reader and writer (`parseXml`, `attr`, `writeXml`, `walk`). No DOM.
- `camera.js`: `createCamera(svg, {onApply, scale, margin})` gives `cam` (centre, units per pixel), `applyCamera`, `toWorld(evt)`,
  `zoomAt(factor, evt)` (clamped 0.004 to 1), `panBy`, `fit(box, {cover})` (the cover element, such as a flyout, is passed in),
  `isFitted`, `refit`; `WHEEL_FACTOR` (1.15). World units are the tool's. Moved from the Schematic Editor `view.js` (EC1.3).
- `selection.js`: `defineSelection(kinds)` gives pure `none`, `total`, `has`, `only` (click), `toggle` (Shift), `union` (box add),
  `prune(sel, live)` and `equal` over `{kind: [ids]}`. The tool declares its kinds. Moved from the Schematic Editor `app.js` (EC1.4).
- `gesture.js`: `createGesture({history, getDoc, setDoc})` with `begin(kind, base, ctx)`, `preview(next)`, `end()` (ONE
  `history.push(base)` only if the document changed) and `cancel()` (restores base). Base `null` is a drag that never writes the
  document (pan, box). Helpers: `panDelta`, `boxRect`, `moveDelta`, `resizeDeltas`, `exceeds`. Schematic move, box, pan and
  resize run through it; its segment and wire-end drags are its own gestures on the same begin/end contract (EC1.4).
- `hit.js`: `hitAt(providers, doc, p, ctx)` and `inBoxOf(providers, doc, box, ctx)`. A provider is `{hits(doc, p, ctx), inBox(doc, box, ctx)}`
  (each optional); hits are `{kind, id, d, ...}`. Order is provider rank (array order), then distance, stable on ties. Also `within`, `dist`.
  The Schematic Editor `hit.js` is four providers (points, wires, text, bodies); `hitTest` and `inBox` keep their signatures (EC1.5).
- `pane.js`: markup builders `field`, `choice`, `group`, `pair` (byte-identical to the schematic's originals), `esc`; `renderPane(root, model, state, {onRebuild})`
  rebuilds only when `model.key` changes and always refreshes `[data-text]` and unfocused `[data-field]` values; `onFieldChange(root, handler)` sends
  `change` on `[data-field]` controls as `handler(name, value, target)`. The schematic `propsModel` builds with it (EC1.6).
- `keys.js`: `keyAction(e, {selected})` (pure map: undo, redo, copy, paste, selectAll, save, delete, escape, zoomIn, zoomOut, fit; arrows move, or pan 40 px
  with nothing selected) and `bindKeys(target, {handle, letter, ctx, space})` (leaves form controls alone; the tool's letter keys come through `letter`).
- `store.js`: `createStore({key, storage, delay, onFail, timers})`: autosave debounced 800 ms, `flush()`, `attach(win, doc)` flushes on `pagehide` and when hidden; a failed write is reported once.
- `exports.js`: `createExports(spec, {ready, doc, untypeset, name})` gives `formats` for `mountOutputActions`, `svg()`, `png()`, `project()`; each waits for the typeset queue and refuses while a label is untypeset.
- `router.js`: orthogonal edge router (`route`), moved from the Schematic Editor (EC1.8); its `router.js` re-exports.
- `editor.js`: `createEditor(root, config, {storage, initial, actions, className})` returns `load, save, undo, redo, on, off, destroy, command, commands, panes` (interface 1). Block Diagram mounts it (EC1.8). DOM: root holds `[bar, pane, box > svg, status]`.

The config seam (`createEditor(root, config)`; what the tool supplies):
- `format {id, storageName?, newDoc, parse, serialize, same?}` (storage key is `<storage><storageName ?? id>`); `defaultMode`; `title {get, set}` (editable name); `outputLabel(doc)`; `units {grid, scale, margin, fit(doc) -> {min, max}, dots?}` (`dots`: dot grid behind the canvas, one dot per grid step, never exported); `fileStem?(doc)`.
- `kinds {name: {list(doc) -> ids, hits?(doc, p), inBox?(doc, box) -> ids, move(doc, ids, delta), remove?(doc, ids), handles?(doc, id) -> [{name, p}], resize?(doc, id, name, delta)}}`.
- `buttons [{id, label, group, toggle?, run(ctx), enabled(ctx)}]` (bar buttons), `onMode(mode, say)`, `click(ctx, {p, top, wasSelected, shift})` (a press that did not move), `onAction(doc, action, data)` (pane `[data-action]` buttons) -> `{doc, message}`.
- `connect? {portAt(doc, p, {mode, over}) -> {p, ...}, join(doc, from, to, via) -> {doc, message?, selection?} | {error}}`; `strings.connectMiss`; `connect.wire` (click a port, the rubber follows, click the target; drag works too; Esc, Delete or right-click cancels; ring on the snap target) with optional `connect.rubber(doc, from, at, to, via)` -> SVG path data; `connect.corners` (a click off a port adds a grid point to `via`, Backspace takes one back); a mode's `down` may return `false` to fall through; `move(doc, ids, delta, {p, start, top})`, `resize(doc, id, name, delta, {shift, flags})`; hits and exports get `{cache}`; `modes [{id, label, key?, down(ctx, p, e)}]` (ctx: doc, commit, say, select, setMode, snap, selection).
- `draw(doc, {selection, cache, scale, mode}) -> SVG markup`; `texNeeded(doc) -> [tex]`; `pane(doc, selection) -> {key, html, values, text}`; `onField(doc, name, value, selection) -> doc | {doc, selection}` (the second form sets the selection after the edit, so a rename keeps it).
- `exports {svg, png?, latex?, markdown?, projectFiles?}`; `copy?(doc, selection)` and `paste?(doc, clip) -> {doc, selection}`; `key?(e, ctx)` for letter keys; `strings` (every on-screen word is the tool's).
- `shell? {label, view, symbols, count(doc), keys}` (SHELL1.3): the page is `createShell`'s (toolbar groups from `buttons`/`modes` `group`, a rail and flyout, a status bar with count, grid and zoom cells, a Keys panel on `?`). `label` names the toolbar, `view` picks the rail's view (`blocks`, `machine`), `symbols` titles the pane holding modes with `pane: true`, `count` is the status cell, `keys` are the tool's rows of the Keys panel. A mode or button with `pane: true` sits in the Symbols or Selection pane, not the toolbar; a mode `key` is its single-key shortcut. Load `tools/shared/editor-shell.css` after `schematic-editor/editor.css`.
- Export window (SHELL1.5): a config with `exports.svg` gets an Export button (File group), Ctrl+Enter and the command `exportWindow`. `exportKind` names files `<id>_<kind>.svg|png` (slide frame `<id>_<kind>_slide`); the id is `fileStem(doc)`. Targets: Figures (figure, slide frame; SVG or PNG; 16:9 or 4:3) and Project (ZIP). Code: `shell/export-window.js` (DOM, moved from the schematic), `shell/export-provider.js` (`coreExportProvider`, DOM-free), `shell/slide-frame.js` (`slideFrame(svg, {format})`), `exportName` and `targetList` in `shell/export-helpers.js`.
- Test tool: `tools/shared/test/editor-config.js` (two kinds, one mode, a pane, and the interface-1 adapter `contract.test.js` runs).

Run: `quarto run tools/shared/test/run.js` (`typeset`, `camera`, `selection`, `gesture`, `hit`, `pane`, `editor-core` tests).
