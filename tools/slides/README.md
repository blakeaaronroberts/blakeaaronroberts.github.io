# Slides

Unlisted `noindex` draft (MARP M1), page `tools/slides/`, in the Tools menu. Markdown on the left; on the right the deck,
one slide fitted to the pane (Slide view) or all stacked (List view). Marp is vendored and pinned (MIT), see below.

Click a block on the slide to type in it; click a table, code, equation or figure twice for its Markdown. The bar above
sets bold, italic, code, block style, order and delete. Slides, Markdown or Both chooses the views; the Markdown is the
only source and an edit changes only its block's lines. Undo and redo cover every way of editing.

The page wears the shared shell (SHELL2.12): toolbar, Export window, status line and Keys (`?`), and two side panes (Slides: the slide list; Insert: blocks, figures, files). An
embed (`?embed`, or mounted `embedded` without `links: true`) is disconnected: no links out, storage under `embed/`.

| Control | What it does |
|---|---|
| Export (Ctrl+Enter) | The deck as one HTML file, Markdown or deck ZIP (`src/export.js`, no DOM) |
| Open .md / Save .md | Read or download the Markdown. The text is also kept in this browser (local storage) as you type |
| Add images | PNG, JPEG, GIF, WebP or SVG, used by file name: `![w:300](photo.png)`, `![bg right](photo.png)`. Pasting or dropping a picture in the box adds it and inserts the line. Pictures are not kept across a reload. A JPEG is added without its location and camera data. Only pictures inside the deck are shown: a web address in an image or background is not loaded (preview and downloaded HTML) |
| Attach circuit | A Schematic Editor `.json` for a `circuit` block to name |
| Attach timing diagram | A WaveDrom `.json` (a `signal` list). A `.json` dropped or attached is sorted by that. The diagram belongs to the circuit of the same name |
| Figures (list below the preview) | Each `figure` block that drew, with Download SVG and Download PNG (300 dpi) | (EX1D: each also has Copy and Export icon buttons: LaTeX and Markdown are image references, SVG and PNG are real. A second list, Equations and circuits, gives every formula and circuit block Copy as TeX/Markdown and SVG/PNG export. Copy writes the formula source in the TeX/MD choice) |
| Prev / next, Present | Keys: arrows, PageUp/Down, space, Home, End, F (full screen), L (list or slide) |
| Export, HTML | One file: slides, theme, maths and pictures inside, keys as above. Fonts are linked and need a connection |
| Print / PDF | The browser's print dialog (1280 by 720 pages; choose "Save as PDF", margins none, background graphics on) |

| File | What it holds |
|---|---|
| `src/index.js` | `meta` and `mount` (interface 1; no shared format is read or written yet) |
| `src/blocks.js` | No DOM: a block's source lines to editable text and back; block and slide operations on the Markdown |
| `src/canvas.js` | Browser only: editing on the slide, driven from the page (no script runs in the preview) |
| `src/strings.js` | On-screen strings of the editor; edit them in `strings.md` |
| `src/app.js` | The page: preview iframe (no scripts run in it), circuit drawing, MathJax, files, printing |
| `src/deck.js` | No DOM except `installNav`: Marp set-up, `$` maths, `circuit` block, pictures, HTML export |
| `src/jpeg.js` | No DOM: removes EXIF (GPS), XMP, IPTC and comments from a JPEG when it is added; keeps only the orientation |
| `src/layout.js` | No DOM: region boxes in px from the shared layouts, which block goes to which region, overflow report |
| `src/insert.js` | No DOM: `insertFigure`, `setLayout`, `layoutAt`, `slideAt`, `SAMPLE_DECK`; each edit is `{ from, to, insert }` |
| `src/bundle.js` | No DOM: a deck as files or one project ZIP (`buildDeckZip`, `openDeckZip`, `openDeckFiles`, `deckFiles`); layout `deck/deck.md`, `deck/sources/`, `deck/images/` |
| `src/edit.js` | No DOM: `connectEdit`, `invalidate`, `replaceSource`; the Edit figure drawer's storage prefix `slides/edit/` |
| `src/figures.js` | No DOM: draws a `figure` reference with the Figure Editor's `parts.figures` (its `index.js`), says why when it cannot |
| `src/marp-theme.css` | The one slide theme, figure roles only |
| `src/third_party/marp/` | Vendored marp-core 4.4.0 bundle, licences (`NOTICES.md`), `MANIFEST.json` (SHA-256, verified by the tests) |
| `scripts/build-marp.js` | The only writer of that folder (`deno.lock` pins every package) |

Delivery: marp-core 4.4.0 is bundled once, committed, and loaded from this origin (no CDN). It is recorded under
`vendored` in `scripts/third-party.json`; `sri.js` pins CDN scripts only.

A circuit block names an example (`full-adder`, `full-adder-levels`, `ripple-carry-blocks`, `cla-chevron`) or an
attached circuit `.json`, with or without `.json`:

````markdown
```circuit
full-adder
```
````

A `figure` block (M2.3, grammar in `tools/shared/src/figure-ref.js`) draws a part of an attached circuit, or an example, with the Workbench's own code:

````markdown
```figure
source: full-adder
show: kmap S
frame: 0
```
````

`show`: `circuit`, `timing` (needs a WaveDrom file of the same name), `truth`, `kmap <output>`. `slide` draws the circuit's own saved slide.

### Layouts (M2.4)

`layout: <id>` is a slide-local directive (front matter, `<!-- layout: over -->`, or `<!-- _layout: over -->` for one slide). It
takes any of the 73 ids of `tools/shared/src/slide-layout.js` (for example `over`, `textleft`, `grid`,
`mix-schematic+timing-side`); `size: 4:3` makes the slide 960 by 720 px (16:9 is 1280 by 720). The regions are the shared
geometry in modules times 18.9 px (0.5 cm), measured from the slide's top-left corner, with the default header (3 cm)
and footer (1 cm) bands. Blocks are placed in this way:

- headings (`#` to `######`) stay in the header band;
- every `figure` or `circuit` block goes to the first free region of its kind (circuit, timing, truth, kmap), else to the first
  free picture region; the rest of the slide's text, lists and pictures go to the first text region;
- reported in the status line, never shrunk: an unknown layout, more figures than picture regions, text when the layout
  has no text region, and a text region whose content is larger than its box (measured on the drawn preview).
  A figure with no region is not drawn.

Not done: dividers (`splits`), per-slide header and footer heights, two text regions fed separately.

Not supported: Marp's built-in themes, emoji shortcodes, auto-scaling and `<!-- fit -->` (they need Marp's script),
Marp's own maths (the site's MathJax 4 is used), PowerPoint, the project ZIP (PX1.5 wires it), presenter notes view.

Tests: `quarto run tools/slides/test/run.js`. Rebuild the bundle: `quarto run tools/slides/scripts/build-marp.js`.

M2.5 (`src/insert.js`, no DOM): the Insert figure dialog writes a `figure` block (source, view, output, frame, optional caption) at the caret, on lines of its own, never inside a fence or the front matter; the Layout picker (a button per shared layout, drawn by `layoutThumb`, with a filter) sets `<!-- _layout: id -->` on the caret's slide, changes an existing comment in place, or removes it. Both are native dialogs: keyboard only works (Tab, Enter, Esc). Edits go in as typing, so the box's undo works. "Sample deck" loads a deck built from `full-adder`. Captions are factual: `Fig. n. <view>, <source>.`

M2.6 (`src/bundle.js` and `src/edit.js`, no DOM): "Save deck" and "Open deck" write and read one ZIP (shared `zipStore` and `readZip`); "Open deck folder" and, where the browser has it, "Save deck folder" do the same with a folder. Layout: `deck/deck.md`, `deck/sources/<name>.json` (circuit), `deck/sources/<name>.wavedrom.json` (timing diagram), `deck/images/<file>`, the same `deck/` folder a project ZIP uses. Opening finds the shallowest `deck.md`, so a flat folder, a named folder or a `deck/` inside a larger one all open; stray or bad files are listed and the rest opens. "Edit figure" (Figures list) mounts the Workbench in a drawer through tool interface 1 with its own storage prefix (`slides/edit/...`), so it never touches the Workbench's autosave; each circuit change redraws only the blocks that name that source. Timing edits are read when the drawer closes. "Replace source" swaps a circuit or timing JSON for a chosen file. Limits: attached sources and edits live in memory (the draft keeps only the Markdown), so save the deck to keep them; the short `circuit` block has no Edit button.
