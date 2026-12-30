# tools/shared/src/editor/shell

The page every editor tool wears: toolbar, icon rail with flyout, resizer, viewport stack, status bar and Keys panel. A tool gives data (groups, pane definitions, sections, status cells, key rows); the shell draws it and owns the chrome's behaviour. A new pane, toolbar group or status cell is one data entry; the shell does not change.

Parent: [editor](../README.md). Used by `createEditor`, by the Workbench host (`host` mode), and by the form tools through `form.js`. Look: `tools/schematic-editor/editor.css` (the `.fe-*` chrome), then `tools/shared/editor-shell.css`. Roles only (`--role-*`, `--fig-*`), no literal colour; `test/shell-polish.test.js` lints that.

## Public interface

```js
const shell = createShell(root, spec, { host?, life?, win?, doc?, embed? });
```

```
spec: { viewport,            "custom": the sections hold the tool's own DOM, no drawing: no zoom cell (form.js)
        label,               the toolbar's and viewport's accessible name
        groups, inputs,      toolbar groups (toolbar.js) and hidden inputs placed last in the bar
        panes,               pane definitions (panes.js): the flyout's contents
        sections: [{ name, html }],   the viewport stack's sections (one is in view)
        status: { leading, cells, keys },   status bar (status.js)
        resizer }            html of the flyout's resizer (default: the standard one)
shell: { el, root, toolbar, left, stack, statusEl, keys, mountPanes(ctx), life, destroy() }
```

- `embed`: the tool is disconnected (`embed.js` `isDisconnected`): `cutLinks(root)` runs and `.fe` gets `data-embed`.
- `host`: the host already built a shell with slots (`data-slot="left" | "resizer" | "status"`, `.fe-sec[data-sec]`); the tool fills them and the toolbar stays the host's. The Workbench does this (see [figure-editor](../../../../figure-editor/README.md)).
- `destroy()` gives back what the shell registered on window and document (`lifetime.js`); listeners on its own nodes go with the nodes.
- `shellHtml(spec)`, `leftHtml(panes)`, `RESIZER_HTML` are exported for tests and hosts.
- `mountPanes(ctx)` wires the rail and flyout; `ctx` adds what only the tool knows: `rail`, `getView`, `sheet`, `save`, `onRefit`, `selectionPane`.
- Side (SHELLFIX): the tool sidebar (the flyout) docks **left** by default (`DEFAULT_DOCK` in `float.js`). A saved layout's `dock` always wins. A tool sets its own default with `normalizeRail(saved, { slide, dock })` or `normalizeFloat(saved, { dock })`; the saved side still wins over it.
- Resize (SHELLFIX): drag the pane's edge grip (`[data-resize="left"]`) to set its width. The width is clamped to `DOCK_MIN_W` (120 px) and 70% of the editor (`resizedWidth` in `float.js`), kept as `float.width` in the saved layout, and applied on mount. A tool's CSS default (`--fe-left-width`) applies until the user drags.
- Properties pane (SHELL5): `spec.props` `{ title, cls, html, views?, icon? }` adds `.fe-right` and its grip `[data-resize="right"]` (`rightHtml`; host slot `data-slot="right"`). It is one rail pane (key `selection`) docked on the flyout's side; opening either closes the other (BDHOT1), closed on first visit, never opened by a selection. State is `float.props` `{ open, width? }` in the saved rail layout (`props.js`); width var `--fe-right-width`, clamped as the flyout's (`resizedWidth`). Toggle: rail button or Ctrl+Alt+B; Escape inside closes it. `editor.dataset.props` and `propsPush` are set for the CSS (step 3).
- Saved rail state (SHELLFIX): every view a tool saved is kept on reload, not only those in `VIEWS`; the legacy view `machine` reads as `fsm`.
- Keys (SHELLFIX): Ctrl+B is left to a text field, select or editable block (`contenteditable` other than `false`); a keyboard open focuses the first control not inside a hidden block.

## Files

| File | Exports | Job |
|---|---|---|
| `index.js` | `createShell`, `shellHtml`, `leftHtml`, `RESIZER_HTML` | Assembles the page |
| `props.js` | `mountProps` | The properties pane, on the dock side: open state, grip, keys |
| `toolbar.js` | `toolbarHtml`, `groupHtml` | Toolbar groups (a group with `raw` is used as is) |
| `panes.js` | `paneHtml`, `panesHtml`, `mountPanes`, `RAIL_HTML` | Flyout panes and the rail |
| `rail-controls.js` | `railControlsHtml`, `bindRailControls`, `RAIL_CONTROLS` | SHELL3: the shared Undo, Redo and Open at the top of the rail, on every tool. A tool keeps no copy in its toolbar. Its `[data-cmd="undo"|"redo"|"open"]` handler hears the click (or `bindRailControls` runs a tool-interface); a command the tool lacks stays disabled. `formSpec({ openable })` and the spec's `openable` turn Open on. |
| `float.js` | `normalizeFloat`, `resizedWidth`, `DEFAULT_DOCK`, `DOCK_MIN_W` | Pure: which side the flyout docks on, and its width |
| `top-rail.js` | `arrangeTopRail`, `centreTools`, `textItems`, `TOP_RIGHT`, `TOP_TEXT`, `TOP_ICONS` | The top rail's one order: title left, commands centre, file commands and Export right |
| `strip.js` | `stripHtml`, `mountStrip`, `addStripToggle` | The phone strip (under 600 px): Undo, Redo, Open and the properties toggle |
| `rail.js` | `fitFor(width)`, `railPanes`, `togglePane`, `normalizeRail`, `flyoutLayout`, `hideOrRestore`, `openFor`, `paneKey`, `RAIL_ICONS`, `KEEP_FROM` 1024, `SINGLE_BELOW` 600, `WIDTH_MIN` 160, `WIDTH_MAX` 480, `WIDTH_STEP` 16 | Pure rail and flyout state. `fitFor(width)` sets `data-fit` on `.fe`: narrow under 600, compact under 900, medium under 1024, wide |
| `status.js` | `statusHtml`, `cellHtml`, `cellOf` | Status bar cells |
| `keys-panel.js`, `keychips.js` | `keysHtml`, `createKeysPanel`, `keyChips` | The Keys dialog (opened with `?`) |
| `skeleton.js` | `skeletonHtml`, `createSkeleton` | Loading placeholder |
| `html.js` | `esc`, `BUTTON` | Shared markup helpers |
| `form.js` | `formSpec`, `FORM_VIEW`, `setWarnings` | Tier B chrome for form tools (no drawing): Undo, Redo, Export, Keys, Inputs and Results panes, `viewport: "custom"` |
| `export-window.js` | `createExportWindow({ root, buttonClass, status, provider })` | The Export dialog (DOM) |
| `export-provider.js` | `coreExportProvider({ exports, id, kind, download, env })` | What each export target produces (DOM-free) |
| `export-helpers.js` | `exportName`, `formatSize`, `summaryLine`, `fileTree`, `nextTarget`, `targetList`, `rememberedAuthor` | File names, listing, target order |
| `slide-frame.js` | `slideFrame(svg, { format, headerCm, footerCm })`, `figureBox` | Wrap a figure in a slide frame for export |

Form tools use `formSpec(...)`; a demo is `tools/shared/test/form-config.js`.

```mermaid
flowchart LR
  T["tool config (data)"] --> CS["createShell(root, spec)"]
  CS --> TB[toolbar.js]
  CS --> PN[panes.js + rail.js]
  CS --> ST[status.js]
  CS --> KP[keys-panel.js]
  CS --> CL["embed.js cutLinks (when embed)"]
  CS --> LT["../lifetime.js"]
  FORM["form.js formSpec"] --> CS
  EW["export-window.js"] --> EP["export-provider.js"]
  EP --> EH["export-helpers.js, slide-frame.js"]
```

## Tests

`quarto run tools/shared/test/run.js`: `editor-shell`, `editor-shell-core`, `shell-form`, `shell-edit`, `shell-parity`, `shell-polish`, `export-provider`.

## How to extend

Add a pane: one entry in `spec.panes`. Add a toolbar group: one entry in `spec.groups`. Add a status cell: one entry in `spec.status.cells` (its `cls` is the class, `fe-sb-zoom` is the zoom cell a `custom` viewport drops). Do not add tool-specific code here.

Properties pane under 600 px: bottom overlay (strip button), or a second tab in a host's sheet (the Workbench).
