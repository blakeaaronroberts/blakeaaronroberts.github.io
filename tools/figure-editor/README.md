# Figure Editor

The composite of the suite's drawing tools: the Schematic Editor
(`tools/schematic-editor/`) and the Timing Diagram (`tools/timing/`), with a
slide frame, ZIP export and the LaTeX truth table. It reaches the other tools
only through their `src/index.js`, and hands the Schematic Editor the parts it
lends (slide, timing, ZIP, LaTeX) when it mounts it. Architecture:
[docs/ARCHITECTURE.md](../../docs/ARCHITECTURE.md).

Toolbar groups show per tab (`TOOLBAR_VIEWS` in `src/tabs.js`); the layout follows the Workbench's own width.

**What it adds**
- The page shell: one toolbar and a stack of sections (Schematic Editor, Timing
  Diagram, Slide) with bars and resizers (`src/index.js`).
- `src/figures.js`: `figureParts`, `drawPart("circuit|timing|truth|kmap X|slide")`, `slidePart`: parts of a design as SVG from text, no page (inputs: circuit text, WaveDrom text, pack; output: SVG).
- **Slide** (`src/slide.js`, `src/frame.js`): a 16:9 or 4:3 frame with header and
  footer bands and regions that hold a schematic, a timing diagram or text;
  exported as one SVG.
- **Tool tabs** (`src/modules.js`): Truth table, K-map, Solver, Number systems and
  Requirements mount whole in a tab. Their side panes go to the host's rail and the
  host's Export and Keys buttons press theirs
  (`tools/schematic-editor/src/hosted.js`). In: the mount options; out: the tool's `panes`.
- **ZIP export** (`src/zip.js`) and the **LaTeX truth table** (`src/latex-table.js`).

**API:** `mount(element, { pack, open })` from `src/index.js`; the shared
interface is in `tools/shared/src/tool.js`. Saved work lives under
`figure-editor/*`; the timing diagram under `timing-diagram/*`, shared with the
Timing Diagram page. The page accepts `?open=<address>`; `?open=examples/<file>`
means a sample that ships with the Schematic Editor.

**Commands** (repository root, Quarto's bundled Deno)

```
quarto run tools/figure-editor/test/run.js
quarto render tools/figure-editor/index.qmd
quarto run tools/figure-editor/test/browser/check.js [scenario ...] [--out <dir>] [--site <dir>]
```

`test/run.js` runs the unit tests (slide, frame, ZIP, LaTeX table, and
`boundary.test.js`, which fails if a tool imports another tool's internals).
`check.js` drives headless Chrome against the rendered `_site/` and exits
non-zero if a check fails; the scenarios are in `test/browser/scenarios.js`. CI
does not run it, and 8 of its scenarios were failing on `main` when last checked (row T-fix in
`docs/STEWARD_HANDOFF.md`).

**Plans** kept here: `PLAN-sv.md` (SystemVerilog in the editor) and
`PLAN-sv-yosys.md` (behavioural code through the Yosys engine).
