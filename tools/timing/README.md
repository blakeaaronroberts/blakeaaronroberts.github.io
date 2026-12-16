# Timing Diagram

A timing diagram kept as WaveDrom-format data, with a step editor and its own
vector drawing. One copy of the code, used in two places:
- the standalone page, `tools/timing-diagram/index.qmd`;
- the pane docked in the Figure Editor, `tools/figure-editor/`.

Architecture: [docs/ARCHITECTURE.md](../../docs/ARCHITECTURE.md).

**What it does**
- **Edit:** a step editor that sets one step at a time (levels, clocks, data,
  delay, edges and arrows, spacer lanes, text sizes), so nobody has to type
  WaveDrom source. **Diagram:** `drawTiming` draws it as SVG. **Source:** the
  WaveDrom text, to copy out or paste in (read as data, never evaluated).
- Adds signals from a circuit's labelled nodes (`src/nodes.js`), and exchanges
  levels with the Schematic Editor's cycles (saved as `frames`); can calculate timing from Cycle 0
  (`src/steplevels.js`).
- Size is a layout input: steps and lanes are re-spaced to the window, text keeps
  its size and lines keep their weight (`src/fit.js`).

**API** (`src/index.js`; the shared interface is in `tools/shared/src/tool.js`)
- `mount(element, { embedded, storage, ...})` returns `load`, `save` (format
  `wavedrom`), `on`, `off`, `command` (`new`, `export`, `exportPng`, `fit`),
  `commands`, `panes`, `destroy`, plus the module's own methods for the
  composite. Events: `change`, `status`, `frame`. `embedded: true` uses the
  compact docked layout.
- DOM-free exports for other tools: `drawTiming`, `parseEdge`, and the size
  helpers `arrowHeadSizeOf`, `arrowLabelSizeOf`, `edgeLineWidthOf`,
  `edgeStylesFor`, `lineWidthOf`, `signalNameSizeOf`, `textSizeOf`.
- It imports the Schematic Editor only through
  `tools/schematic-editor/src/index.js`. Its page also loads the Schematic
  Editor's `editor.css` (see ARCHITECTURE.md section 8).

**Store key:** every change (edit, import, load, undo, clear) writes the diagram as tidy WaveDrom text (`waveText`, `src/wave.js`) to the `source` key; Slides, projects and exports read that key.

**Command**

```
quarto run tools/timing/test/run.js
```

**Files:** `model.js` (the data and every edit), `draw.js` (SVG), `wave.js`
(parse and tidy WaveDrom source), `shell.js` (the two layouts), `app.js` (wiring),
`nav.js` (the tool list in every toolbar).

Draft, E3 (the drawn diagram as the editor): `hit.js` (a point on the drawing to a
target, from `drawTiming`'s geometry), `commands.js` (pointer targets and keys to
intents, intents to the next value and a status line, and the grid's focus rules),
`canvas.js` (E3.2, beta only: the overlay on the Diagram view; a click cycles a step,
a drag paints, a right click picks any level, a keyboard grid, Undo and Redo; E3.3:
names and data labels typed on the drawing with F2, Enter or a double click, the
+ Signal menu of the circuit's nodes, lanes moved with Alt+Up/Down or by dragging a
name, and the context strip of the chosen lane's options; E3.4: a change dragged
along its lane (`[` and `]` from the keyboard), the end of the drawing dragged to add
or remove steps, Add step and Remove step (Ctrl+Insert, Ctrl+Delete), a click on the
ruler picks a step, arrows drawn with the Arrow button or A (drag, click then click,
or A, move, Enter), a click on an arrow chooses it, and the arrow strip sets its
shape and label, Delete removes it).
Undo and redo come from `tools/shared/src/history.js`; every edit is one Undo step
and a load clears the history. The overlay is never part of the SVG, so exports are
unchanged. E3.5: in the Workbench the Edit tab is gone; the Diagram view holds
everything (TM2: titles and ticks are in Look; "Calculate timing from schematic"
is in the Workbench's Logic pane). The signal names stay in view when the drawing
scrolls sideways. On a touch screen each change and the end carry a 44 px grip
(drag to move; a tap on a grip sets the step under it); the bar and strips scroll
sideways at 375 px; the grid points at its hint with `aria-describedby`.
The standalone page and the non-beta dock keep the Edit tab.

E3.6: `load("trace/0.1", trace)` opens a simulator trace (JSON text or object) as a
diagram. `src/trace.js` (`fromTrace`, `traceSignals`, DOM-free, also exported from
`index.js`): one character a trace step, repeats as dots, X and Z as x and z; the
nets and ports become lanes (element outputs such as `U1.Q` are left out, a word's
bits are separate lanes); step labels go to the head's tock row. Nothing here
imports simulator code; the simulator's export button (a builder-sim batch) calls
this `load`. Fixture traces for the tests are in `test/traces/`.

Optional size settings, saved in the diagram's `config` and kept on load (Reset look clears them):
`tickSize` and `dataSize` (px; default follows `fontSize`), `imageScale` (0.25 to 4; scales the
preview and SVG/PNG export), `grid` (a line at each step boundary) and `tickAbove` (step numbers sit
on the grid lines, above them, instead of between).

## Half and quarter cycles (TM3)

Set a signal's Period to 0.5 or 0.25. WaveDrom draws `2 x period x hscale` 20 px bricks per wave character, so a period that
would leave a part brick raises `config.hscale` (never lowers it): 0.25 sets hscale 2. Only the standard `period`, `phase`
and `hscale` keys are used, so the saved source renders the same in WaveDrom. WaveDrom's `<...>` syntax (each character
inside is one brick) loads and draws as period 0.5; `expandSubCycle` in `src/model.js` rewrites such a lane as plain
characters. Editing steps of a lane that still holds `<...>` is not supported.

## Page and Workbench dock (TM5)

One `app.js` serves the standalone page and the Workbench dock; only the shell (`src/shell.js`) differs.
SHELL2.9: the page is drawn by the shared shell (`createShell`, `mountPage`): tabs and cycles in the toolbar, Appearance (size first),
Slide and About as rail panes (open pane saved under `timing-diagram/rail`). Needs `shared/editor-shell.css`. The dock is unchanged. The dock offers the
same edit options as the page, with Export in the host's menu and the Edit tab retired. Dock additions: `+ Spacer` in the
canvas bar (one Undo step); in the Source view the shared button row (`tools/shared/src/source-buttons.js`: Use this source,
Upload source, Clear, Save source, Copy), plus New (one Undo step) and Open trace… (a `trace/0.1` file); in the Size pane
Fit, Natural size and Fit to slide. The Cycle list stays the host's.
