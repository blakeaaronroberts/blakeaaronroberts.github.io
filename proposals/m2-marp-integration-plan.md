# Plan: M2, Marp decks with live figures and Workbench layouts

Plan only, 2026-12-03, branch `m2-plan`. Nothing here is built or approved.

## 1. Inventory (checked in code, 2026-12-03)

| Piece | Where | What it does today | What it does not do |
|---|---|---|---|
| Slides (M1) | `tools/slides/` | Marp 4.4.0 (vendored, hash-checked); editor beside an iframe preview; `$` maths through the site's MathJax 4; images by file name; a `circuit` block naming one of 4 examples or an attached circuit `.json`, drawn as an `<img>` SVG; HTML download; print to PDF at 1280 x 720 | No timing, truth table or K-map blocks; no layouts; no per-figure SVG or PNG; 16:9 only; meta reads and writes no format |
| Slide frame (F10) | `figure-editor/src/frame.js` | `FORMATS`: 16:9 (33.867 x 19.05 cm) and 4:3 | Its canvas outline was replaced by F19 |
| Slide (F19, W3) | `figure-editor/src/slide.js` | 73 layouts (18 named, 55 "mix" layouts of circuit, timing, truth table, K-maps), dividers, regions on the 0.5 cm module grid, saved in `groups.slide` of the circuit file; whole slide or one region as SVG or PNG; text regions are placeholders, never exported | Text regions hold no text |
| Frames (F20) | Schematic Editor, Workbench | Levels per frame; "Export frames" writes each frame as a figure or a slide; frame grid | F20.1 to F20.3 still Open: no frame window, no frames from a `trace` |
| Figures from data | Workbench `artifacts()` in `schematic-editor/src/app.js` | Circuit at a frame, timing diagram, truth table, K-map per output, all from the one circuit; "Download project" ZIP with each as SVG and PNG | Inside the page code: another tool cannot call it |
| Timing, K-map tools | `tools/timing/`, `tools/logic/kmap/` | Interface 1; read and write `wavedrom` and `function` | |
| Deck D1 | `decks/fpga-lab/deck.md` | 17 slides, text, tables, one inline SVG mockup | No figure from data; not rendered by Quarto |

## 2. Design

**Figure reference.** One fenced block, `figure`, with `key: value` lines; `circuit` stays as a short form.

````markdown
```figure
source: full-adder        # a circuit file attached to the deck (or an example), by name
show: kmap S              # circuit | timing | truth | kmap <output> | slide | slide r2
frame: 2                  # optional: a frame of the circuit's levels
```
````

The source is the circuit file (slide and frames inside it) plus, for timing, a WaveDrom file of the same name. Each render draws the picture from that data with the Workbench's own export code, never a stored picture, in the light export theme's roles; the slide uses `--fig-*` roles. Figures are `<img>` SVGs (no id clashes, no script). A view the design cannot have shows its `cannotShow` message. Print and HTML use the same pictures.

**One layout system.** The geometry in `slide.js` (formats, 73 layouts, dividers, content area) moves unchanged to `tools/shared/src/slide-layout.js`, read by both tools. A Marp slide names a layout with a custom local directive (Marpit `customDirectives`, present in the vendored bundle): `<!-- layout: textleft v=40 -->`. Regions are placed at the shared geometry scaled to 1280 x 720 (18.9 px a module); the heading fills the header band, Marp's `footer` the footer band. Text regions take the slide's Markdown text; figure regions take its `figure` blocks in order. A Workbench slide with dragged regions (`custom`) goes in whole: `show: slide`. 4:3 needs a second `@size` in the theme.

**Insert without prose.** "Insert figure" lists each part of the attached sources (circuit, frames, timing, truth table, K-maps, slide, regions) with a thumbnail and writes the block at the cursor. "Layout" shows `layoutThumb` thumbnails and writes the directive. No sentences are written; an optional caption is factual ("Fig. 2. K-map of S, full-adder.").

**Round trip.** A deck is `deck.md` plus `sources/` (circuit and WaveDrom JSON) and `images/`, as a folder or one ZIP. "Edit figure" mounts the Workbench in a drawer through interface 1 (`mount`, `load`, `on("change")`, `save`, own storage prefix); each change replaces the source text and redraws the blocks that name it. "Replace source" re-attaches a file saved elsewhere.

**Export.** HTML and print to PDF as in M1. A "Figures" list gives each block as SVG and PNG (300 dpi), at its region's size when it sits in a layout.

**Module boundaries (interface 1 only, no interface 2).**

| Module | Holds |
|---|---|
| `tools/shared/src/` | `slide-layout.js` (geometry), `figure-ref.js` (block grammar, parse and write), `svg-png.js` (the PNG code now in the Schematic Editor) |
| `tools/figure-editor/` | `figures.js`: DOM-free drawing of one part from circuit and WaveDrom text, exported from `src/index.js`; the Workbench's own `artifacts()` calls it; `wavedrom` added to its `meta.reads` and `writes` |
| `tools/slides/` | Block and directive rendering, Insert dialogs, Figures list, deck bundle, the Edit drawer (a host, as the Workbench hosts its sections) |

Slides never reads another tool's storage or internals; `tools/shared/test/boundary.test.js` keeps that.

## 3. Batches (one builder session each, tests first)

| Batch | Role | Contents | Tests |
|---|---|---|---|
| M2.1 | editor | Move layout geometry and `layoutThumb` to `shared/slide-layout.js`; add `figure-ref.js`, `svg-png.js`; no behaviour change | Golden regions for 73 layouts x 2 formats equal before and after; ref parse and write round trip; boundary test |
| M2.2 | editor | `figures.js` from `artifacts()`; export from `index.js`; Workbench loads and saves `wavedrom` | SVG for each part of `full-adder` (frames -1, 0, 2) equals today's export byte for byte |
| M2.3 | slides | `figure` block (all kinds), WaveDrom attach, Figures list with SVG and PNG | Every kind renders from the example; missing source and `cannotShow` messages; no colour literal |
| M2.4 | slides | `layout` directive, region placement, text and figure filling, 4:3 | 73 layouts: region boxes equal shared geometry x 18.9 px; overflow reported; light and dark site; print |
| M2.5 | slides | Insert figure, Layout picker, factual captions, a sample deck from `full-adder` | Inserted text parses back to the same ref; keyboard only; 375 px |
| M2.6 | slides | Deck folder and ZIP; Edit drawer through interface 1; Replace source | Change event redraws named blocks only; save and open round trip unchanged; storage prefix kept apart |
| M2.7 | editor | Workbench "Export slides (Markdown)": a deck of its slide, one per frame if chosen | The deck opens in Slides with the same layout and refs |

## 4. Unapproved strings (proposed)

"Insert figure", "Layout", "Figures", "Edit figure", "Replace source", "Attach timing diagram", "Open deck", "Save deck", "Download SVG", "Download PNG", "Source not found: {name}", "This layout has {n} figure regions; the slide has {m} figures.", "Fig. {n}." captions, and all 73 layout names (already unapproved).

## 5. Risks

- The drawer loads the whole Workbench (about ten stylesheets): slow first open.
- Marp auto-scaling needs its script, which the preview does not run: text overflows small regions (reported, not shrunk).
- Stock Marp (VS Code, marp-cli) shows `figure` blocks as code and ignores `layout`.
- Figure colours come from the pack's `theme.json`, slide colours from `themes/`: two files.
- E2 may restyle the Slides bar in parallel; 8 Workbench browser scenarios fail on `main` (T-fix).

## 6. What you can see today

Deployed, unlisted (also at the same paths under a local `quarto preview`):

1. `https://blakeaaronroberts.github.io/tools/slides/`: the sample deck draws the `full-adder` circuit and maths. Try Slide view and List view, Present (F for full screen), Download HTML, Print / PDF.
2. In Slides, Open .md and pick `decks/fpga-lab/deck.md` from the repository: the 17-slide D1 deck.
3. In Slides, change the block to `ripple-carry-blocks`, `cla-chevron` or `full-adder-levels`.
4. `https://blakeaaronroberts.github.io/tools/workbench/?open=examples/full-adder.json`: open the Slide bar, pick layouts (thumbnails), drag regions, use SVG or PNG on a region; Export with the slide view selected gives the whole slide.
5. In the Workbench, Download project: a ZIP with the circuit, timing diagram, truth table, K-maps and slide as SVG and PNG.
6. Save the circuit from the Workbench, then in Slides use Attach circuit and name the file in a `circuit` block.

## 7. Decisions for Blake

1. **Reference syntax:** a fenced `figure` block with `source`, `show`, `frame` (recommended), or Marp image syntax `![](full-adder.json#kmap-S)`?
2. **Layouts:** Marp slides use the Workbench's 73 layouts by the same ids through `<!-- layout: ... -->` (recommended), or a smaller Marp-only set?
3. **Deck storage:** folder in the repository (`decks/<name>/sources/`) plus a ZIP for download (recommended), or ZIP only?
4. **Dark:** decks stay light on screen and in print (recommended), or add a dark deck class from `--fig-dark-*` for screen only?
5. **Edit figure:** Workbench in a drawer inside Slides with live update (recommended), or open the Workbench in a new tab and re-attach the file?

## Blake's decisions (2026-12-03)

Blake delegated the decisions to the Steward, who chose every recommended option:
(1) a fenced `figure` block; (2) all 73 layouts by the same ids; (3) deck folder in the repository plus a ZIP;
(4) decks stay light on screen and in print; (5) Edit figure opens the Workbench in a drawer with live update.
