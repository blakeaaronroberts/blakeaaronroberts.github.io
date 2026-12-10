# EC1: a shared editor core (plan)

Status: plan only, for review. Facts are from the code at `1a846be`. Line numbers are `tools/schematic-editor/src/app.js`
unless a file is named.

## 0. Where we are

- `app.js` is now 3,816 lines with 55 `import` lines. BD1 quoted 3,803; the file has grown since.
- The schematic editor's own modules hold some reusable parts already: `history.js` (38 lines), `hit.js` (68), `view.js`
  (256), `labels.js` (273), `mathjax.js` (72), `xml.js` (75), `rail.js` (108). The rest of the canvas behaviour is inline in
  `app.js`.
- `tools/block-diagram` has `app.js` 266 lines, `doc.js` 272, `draw.js` 120, `index.js` 49, and 21 Deno tests (11 in
  `doc.test.js`, 10 in `draw.test.js`). It has its own copies of hit-testing (`blockAt`, DOM `closest("[data-…]")`), drag
  (`pointerdown/move/up`, a 3 px threshold), history use, the side pane, keys and file I/O. It has no pan or zoom: the
  canvas is a fixed `viewBox` of 1200 × 800 (`W`, `H` in its `app.js`).
- The LaTeX gap today. BD2 already typesets edge labels whose mode is `tex` (`texNeeded` and `typesetLabel` in `draw.js`).
  Still drawn as SVG `<text>` with a font: block name, tag and description, and edge labels in `text` mode (`draw.js`
  `body()`). That breaks the core rule that every word in a figure goes through LaTeX or MathJax. The tool also
  reaches into the schematic editor for `typesetAll` (`import … from "../../schematic-editor/src/index.js"`).
- Boundary rule (`tools/shared/test/boundary.test.js`): a module imports only its own folder, `tools/shared/`, and another
  module's `src/index.js`. `tools/shared/src` imports nothing outside `tools/shared/`. So the core must live entirely in
  `tools/shared/src/` and cannot import schematic files; what it needs from them has to move into shared.

## 1. Core modules and boundaries

All new files go in `tools/shared/src/editor/`. No DOM in the pure files; DOM code only in `canvas.js`, `pane.js` and
`editor.js`. Each row gives where the code comes from.

| Module | Job | Comes from |
|---|---|---|
| `typeset.js` (pure + loader) | `texOf` (words vs maths, `$..$`), `parseTypeset` (MathJax SVG to outlined path nodes, refuses `<text>` glyphs), `loadMathJax`, `typesetAll(needed, cache)`, and a typeset queue (one run at a time, rerun if asked again, redraw when something new is typeset) | `labels.js` `escapeText`, `readsAsMaths`, `texOf` (lines 33–67) and `parseTypeset` (114–144); `mathjax.js` `loadMathJax` and its helpers (27–53) and `typesetAll` (60–72); `xml.js` (whole file, 75 lines, needed by `parseTypeset`); `app.js` `queueTypeset` (770–782); block-diagram `ready()` (its `app.js`, "Typeset the LaTeX labels") |
| `xml.js` | the small XML reader and writer `parseTypeset` and exports need | `schematic-editor/src/xml.js`, moved; the old path re-exports |
| `camera.js` (DOM-light) | centre and scale, `applyCamera`, `toWorld(evt)`, `zoomAt` (clamped 0.004 to 1 units per pixel), `panBy`, `fit(box)` with the flyout-cover rule, `isFitted`, `refit`; world units supplied by the tool | `view.js` lines 53–107 (`cam`, `box`, `applyCamera`, `toGrid`, `zoomAt`, `panBy`, `fit`); `app.js` wheel zoom 3614 (factor 1.15), middle-button or Space pan 3419–3423 and 3500, `ResizeObserver` 3616 |
| `selection.js` (pure) | a selection is `{kind: [ids]}` over the kinds the tool declares; `none`, `total`, `toggle` (Shift), `only`, `union` (box add), `prune(doc)` | `app.js` 86–88 (`same`, `none`, `total`), Shift toggle 3466–3472, box union 3583–3587, `prune` 1237–1245 |
| `hit.js` (pure) | ordered hit providers: each kind supplies `hits(doc, p)` returning `{kind, id, d, …}`; the core orders by provider rank then distance, and supplies `inBox` from each kind's `inBox` | the ranking in `schematic-editor/src/hit.js` (points, then wires, then text boxes, then bodies); `app.js` `targets` 1460 and the target pick 3464–3465 |
| `gesture.js` (pure) | one drag: `begin(base)`, a move threshold, `preview(next)`, `end()` writes one history step if the document changed, `cancel()` restores the base. Built-in gestures: pan, box select, move, resize-by-handle | `app.js` `pointerdown` 3415–3495, `pointermove` 3497–3555, `endDrag` 3570–3591; block-diagram `pointerdown/move`, `finish`, `pointercancel` |
| `history.js` | the existing shared `createHistory`, extended (see EC1.2) so the schematic can use it unchanged in behaviour | `tools/shared/src/history.js` (72 lines); `schematic-editor/src/history.js` (38 lines) retires |
| `keys.js` (pure map + small DOM binder) | Ctrl+Z, Ctrl+Y / Ctrl+Shift+Z, Ctrl+C, Ctrl+V, Ctrl+A, Ctrl+S, Delete/Backspace, Escape, Space-held pan, `+`/`-`, F fit, arrows move (or pan by 40 px when nothing is selected); the tool adds letter keys | `app.js` 3618–3671 and `KEYS` 91–135; block-diagram key handler; `hotkeys.js` stays the schematic's letter map |
| `pane.js` (DOM) | the left options pane as data: `field`, `choice`, `group`, `pair` builders producing today's markup; a keyed render (rebuild only when the model's key changes, otherwise refresh values not in focus); `data-field` change dispatch to the tool | `app.js` builders 925–930, `renderProps` 1069–1084, change and keydown handlers 1090–1160; block-diagram `field()` and `drawSide()` |
| `exports.js` | wires a tool's formats into `mountOutputActions` and the project ZIP, always awaiting the typeset queue first | block-diagram `actions` block and `saveProject`; `app.js` `svgNow` 2118, `pngNow` 2147; existing `output-actions.js`, `svg-png.js`, `project.js` are reused, not changed |
| `store.js` (DOM-light) | autosave debounced 800 ms, flushed on `pagehide` and when hidden; reports storage failure once | `app.js` `flushAutosave` 1167–1176, timer in `changed` 1232–1234, listeners 3673–3675 |
| `editor.js` (DOM) | `createEditor(root, config)`: puts the parts together (canvas, camera, pointer dispatch, gestures, selection, history, keys, typeset queue, pane, status line, store, exports) and returns the methods `tool.js` interface 1 needs (`load`, `save`, `undo`, `redo`, `on`, `off`, `destroy`, `command`, `commands`, `panes`) | block-diagram `app.js` (`mount`, `api`) and `index.js` adapter; `app.js` `commit` 1257–1266 and `changed` 1215–1235 (the generic half) |

Not in the core (stays in the schematic): the rail and flyout (412–576, `rail.js`; a Workbench layout concern), hierarchy
levels, timing, truth table, simulator and SystemVerilog sections, export dialog, slide, backdrop, tour.

## 2. The configuration seam

A tool passes one `config` object to `createEditor`. Everything in it is about the tool's own model.

| Tool supplies | Core supplies |
|---|---|
| `format`: `{ id, newDoc, parse, serialize, same }` | load/save plumbing, interface-1 events (`change` while not loading, `status`) |
| `units`: grid snap, world-to-SVG scale, default fit box | camera, pan, zoom, fit, `toWorld` |
| `kinds`: per kind `{ list(doc), hits(doc, p), inBox(doc, box), move(doc, ids, delta), remove(doc, ids), handles?(item), resize?(doc, id, handle, delta) }` | selection over those kinds, hit ordering, box select, move and resize gestures, Delete, arrow moves |
| `connect?`: `{ portsOf(item), portAt(doc, p), join(doc, from, to) }` (ports, pins, state rims) | the connect gesture with a rubber line, refusal messages to the status line |
| `modes`: extra tools (place shape, add port, wire, solder) as `{ id, label, key?, down(p, e), move?(p), up?() }` | the mode switch, toolbar group, `aria-pressed`, Escape back to Select |
| `draw(doc, view)` → SVG body; `texNeeded(doc)` | the typeset cache and queue; redraw when new TeX is ready; selection and ghost overlays passed in `view` |
| `pane(doc, selection)` → `{ key, html, values }` built with `pane.js`; `onField(doc, name, value)` → next doc | rendering, focus-safe value refresh, one Undo step per field edit (focus begins, change ends) |
| `exports`: `{ svg, png?, latex?, markdown?, projectFiles? }` | `mountOutputActions`, project ZIP, typeset awaited before any export |
| `strings`: every on-screen word | none of its own (core strings would be unapproved; the tool lists its own) |

## 3. Schematic editor as first consumer, no change in behaviour

The schematic consumes the core modules one at a time (EC1.1–EC1.6). It does not move onto `createEditor` as a whole in
EC1: its hierarchy stack, linked timing undo (FX3) and rail would make that one large risky change. Each step replaces
inline code with a call that does the same thing, and the old module paths re-export so every existing import keeps
working (`schematic-editor/src/index.js` keeps exporting `typesetAll`, `loadMathJax`, `texNeeded`).

What proves "no change":
- Unit tests: `quarto run tools/schematic-editor/test/run.js` (64 test files, 516 `Deno.test` cases), with these the most
  exposed: `history.test.js`, `hierarchy.test.js`, `labels.test.js`, `labelstyle.test.js`, `blocklabels.test.js`,
  `nb1.test.js` (imports `hitTest` and `KEYS`), `segments.test.js`, `wire1.test.js`, `snap.test.js`, `rail.test.js`,
  `railopen.test.js`, `export.test.js`, `roundtrip.test.js`, `tour.test.js` (imports `KEYS`).
- Source-text tests that read `app.js` and must still find their strings: `schematic-editor/test/openurl.test.js`,
  `shared/test/frame.test.js`, `shared/test/projectname.test.js`, `shared/test/curated.test.js`.
- Shared: `quarto run tools/shared/test/run.js`, especially `boundary.test.js`, `contract.test.js`, `history.test.js`,
  `editorstyle.test.js`.
- Browser scenarios (`tools/figure-editor/test/browser/check.js`, 67 in all): `wires`, `wire1`, `blocks`, `marks`,
  `saves`, `exports`, `exportwin`, `layoutAndFit`, `netnames`, `solderdots`, `fx1`, `timingRename`, `timingRenameUndo`,
  `timingPushUndo`, `wbrail`, `wbtabs`, `wbsplit`, `wbcontainer`, `menus`. Known baseline failure: `fnbuild` (light
  1280, undo count); it must fail the same way, not differently.
- Each step adds a golden check where markup could drift: the `pane.js` builders must give byte-identical HTML to the
  strings at 925–930.

## 4. Block editor rebuilt as a configuration

- Keep unchanged: `doc.js` (the model, `fillFields(doc, patch)`, `FORMAT = "block-diagram/0.1"`, `SHAPES` square,
  circle, triangle, rounded, diamond, `SIDES`, ports at any `t` on any side via `addPort`/`outlinePoint`/`nearestEdge`,
  `GRID = 10`, `MIN_SIZE = 30`, `PORT_PICK = 6`), `index.js` meta (`id: "block-diagram"`, interface 1, reads and writes
  `block-diagram`), the page URL and the Workbench tab (`mountBlocks`, 2865–2869, mounts `parts.blocks` with
  `{ embedded, storage }`; that call stays as is). No format change.
- New `src/config.js`: kinds `block` and `edge` with geometric hits (block body with the 4 px margin `blockAt` uses today;
  edge by nearest point on `edgePath`; edge label by its box; port within `PORT_PICK`), so hit-testing no longer reads
  the DOM. Modes: place shape, add port, connect. Resize handles nw…w with the "scale all" switch. Pane: the four block
  fields and the edge fields of `drawSide()` today, same strings.
- Gains for free: pan and zoom, box select, multi-select delete and move, arrow moves, autosave flush on `pagehide`.
- Close the LaTeX gap in `draw.js`: name, tag, description and both edge-label modes go through `typeset.js` `texOf` (plain
  words become `\text{…}`, maths stays maths), the same rule the schematic uses. Exports await the queue; `<text>` is
  drawn only on screen while MathJax loads or after it fails, and an export refuses to finish with untypeset text (as
  the schematic refuses a label MathJax cannot draw). Sizes stay 13, 11, 9 and 12 px as now.
- Retire the separate editor: once `config.js` passes the old tests plus the new ones, delete `src/app.js` (266 lines);
  `index.js` mounts `createEditor(element, config)`. Drop the `schematic-editor/src/index.js` import from the tool. The
  folder, id, page and format stay: "retire" means the duplicate editor code, not the tool.
- Tests: the 21 existing Deno tests unchanged; new `config.test.js` (hits, gestures through the pure core, one Undo per
  drag, a port can sit anywhere on any side); `draw.test.js` gains "no `<text>` once typeset"; a first browser scenario
  `blockdiagram` (none exists today) for place, port, connect, label typeset, pan and zoom, Undo, export.

## 5. FSM and Interface on the same seam (brainstorm)

FSM (Blake's Feature 1):
- Kinds `state` (a circle: centre, radius) and `arc`. Arcs have no stored ports: `connect.portAt` is the state's rim, and
  the end points are worked out at draw time on the line between centres, so they move with the states. Two-way pairs
  bend apart and self-loops sit outside, reusing the rules in `tools/shared/src/logic/fsmdiagram.js` (WB1.3, 194 lines).
- Pane for a state: name, encoding, and for Moore the output values. Pane for an arc: condition, and for Mealy the
  outputs. Moore or Mealy is the `kind` field `fsm/0.1` already has (`model/fsm/fsm.mjs`), so the pane changes with it.
- Tables (encoding, transition, output) come from the existing fsm model, not from the drawing; exports SVG, PNG, LaTeX
  and an all-artifacts ZIP through `exports.js`.
- Gap: `fsm/0.1` stores no positions. Either a layout side file in the project ZIP keyed by state id, or positions in a
  later `fsm` version. That is a format decision (Blake; the model lives in the pinned copy).

Interface tool (Feature 2):
- The block config again, with three views over one model: system (one block, outside interfaces only), top-level
  architecture (all blocks and interfaces), one block. Views are filters, not copies.
- Interface edges named `from_to_type`, shown full or abbreviated by a pane option; types from Blake's list later.
- "Send to block diagram" writes through `fillFields` and the shared `handoff.js`, as the schematic hands off a circuit.
- Needs its own format id (not in `tool.js` `FORMATS` today): a decision for Blake.

## 6. Steps

Each step is one branch, one review stop, main green after merge. Model per the editor card: Sonnet, medium effort,
unless noted.

| Step | What | Proof | Risk and guard |
|---|---|---|---|
| EC1.1 | `typeset.js` and `xml.js` into `tools/shared/src/editor/`; schematic `labels.js`, `mathjax.js`, `xml.js` re-export; block-diagram imports from shared | schematic `labels.test.js`, `blocklabels.test.js`, `export.test.js`; shared `boundary.test.js`; block-diagram 21 tests; scenarios `labels`, `exports` | MathJax URL and SRI move with `loadMathJax`; `quarto run scripts/sri.js --check` |
| EC1.2 | extend shared `createHistory` with `encode`/`decode` (the schematic passes JSON stringify/parse, so snapshots stay frozen strings as now) and `stash()`/`restore(state)` and `depth`, then replace the direct `history.past`/`history.future` use at 1299–1315, 2352–2358, 2452–2456 and drop `schematic-editor/src/history.js` | `history.test.js` (both), `hierarchy.test.js`; scenarios `wires`, `timingRename`, `timingRenameUndo`, `timingPushUndo`, `fnbuild` (same baseline) | highest-risk step: FX2/FX3 linked undo. Opus at medium if the Steward agrees; no high effort without Blake |
| EC1.3 | `camera.js`; `view.js` delegates its camera to it; wheel, pan and fit bindings in `keys.js`/`canvas.js` | new pure camera tests (fake rect); scenarios `layoutAndFit`, `wbrail`, `wbsplit`, `wbcontainer` | fit's flyout-cover rule reads `.fe-left`: pass the cover element in, do not hard-code the class in shared |
| EC1.4 | `selection.js` and `gesture.js`; schematic move, box, resize, segment and wire-end drags run through `gesture` (segment and wire-end stay schematic gestures) | `segments.test.js`, `wire1.test.js`, `nb1.test.js`; scenarios `wires`, `wire1`, `blocks`, `fx1` | one Undo per drag must hold: add a test that counts history depth across each drag kind |
| EC1.5 | `hit.js` ranking; schematic `hit.js` becomes four providers in the same order | `nb1.test.js` and every test that imports `hitTest`; scenarios `wires`, `solderdots`, `netnames` | order ties: keep the current sort (points by distance, then wires by distance, then text, then bodies) |
| EC1.6 | `pane.js`; schematic `propsModel` builds with it | golden HTML test for the builders; scenarios `blocks`, `labels`, `menus` | markup drift breaks Bootstrap classes: byte-identical test |
| EC1.7 | `keys.js`, `store.js`, `exports.js`, `editor.js` with a small test config in `tools/shared/test/` (no consumer yet) | new shared tests; `contract.test.js` passes on the test config's adapter | idle code until EC1.8: keep it small and tested |
| EC1.8 | block-diagram `config.js`, typeset all text, then `index.js` mounts `createEditor`; delete old `app.js` | 21 old tests, new config and draw tests, new `blockdiagram` scenario; Workbench `wbtabs` | on-screen strings unchanged; any new one listed as unapproved |
| EC1.9 | README stubs (`tools/shared/src/editor/README.md`, block-diagram README); a hand-off note to the Steward for card and doc updates | checks card; Scribe picks up docs | none |

Order keeps main green: EC1.1 to EC1.6 are refactors with re-exports, each mergeable alone; EC1.7 adds unused code;
EC1.8 is the only switch-over and it touches one small tool. FSM and Interface start after EC1.8, each as its own batch.

## 7. Decisions for Blake

1. Ownership: `tools/shared/src/editor/` and `tools/block-diagram/` are outside the editor builder's paths
   (`docs/cards/roles/builder-editor.md` owns only `shell.js`, `tool.js`, `embed.js` in shared). Extend the card, or
   name another owner.
2. The schematic consumes the core's parts in EC1, not `createEditor` as a whole (section 3). Agree, or ask for the full
   move as a later batch.
3. FSM positions: layout side file in the project ZIP, or a later `fsm` format version.
4. Interface tool: a new format id, or a `block-diagram` document plus a naming convention.
