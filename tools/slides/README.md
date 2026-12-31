# Slides (`tools/slides`)

Markdown to a Marp deck. Markdown on the left; on the right the deck, one slide fitted to the pane or all stacked. Page `tools/slides/` (`index.qmd`, `noindex` pre-launch, listed in the Tools menu). Marp is vendored and pinned (MIT), see Delivery below.

Click a block on the slide to type in it; click a table, code, equation or figure twice for its Markdown. The bar above sets bold, italic, code, block style, order and delete. "Slides", "Markdown" or "Both" (`S.modeSlides`, `modeSource`, `modeBoth`) chooses the views. The Markdown is the only source and an edit changes only its block's lines. Undo and redo cover every way of editing.

The page wears the shared shell (SHELL2.12): toolbar, Export window, status line and Keys (`?`), and two side panes (Slides: the slide list; Insert: blocks, figures, files). An embed (`?embed`, or mounted `embedded` without `links: true`) is disconnected: no links out, storage under `embed/`.

## Position in the hierarchy

```mermaid
flowchart TD
  FE["figure-editor (Workbench) tab"] --> IDX
  PAGE["index.qmd"] --> IDX
  subgraph SL["tools/slides/src"]
    IDX["index.js: meta, storageFor, mount"]
    APP["app.js: the page"]
    DECK["deck.js: createDeck, exportHtml, installNav"]
    BLK["blocks.js, insert.js, essentials.js: Markdown edits (no DOM)"]
    CAN["canvas.js: edit on the slide"]
    LAY["layout.js: layouts to px"]
    FIG["figures.js, outputs.js, edit.js"]
    BUN["bundle.js: deck ZIP / folder"]
    EXP["export.js: Export window items"]
    BAR["toolbar.js, icons.js, wrap.js"]
    BOX["imagebox.js, boxes.js, themebuilder.js"]
    MISC["jpeg.js, themes.js, themewatch.js, mdhighlight.js"]
    MARP["third_party/marp/ (vendored)"]
  end
  IDX -->|lazy| APP
  APP --> DECK & CAN & BLK & LAY & FIG & BUN & EXP & BAR & BOX & MISC
  DECK --> MARP
  DECK --> LAY
  BLK --> INS["insert.js"]
  FIG --> SE["schematic-editor/src/index.js<br/>figureSvg, loadPack, framesOf, parseCircuit"]
  APP --> SE
  FIG --> FREF["shared/src/figure-ref.js, slide-layout.js"]
  BUN --> PRJ["shared/src/project.js, zip-read.js"]
  APP -->|"Edit figure drawer: interface 1 only (mount, load, save, on)"| WB["figure-editor (Workbench)"]
  APP --> SH["shared: editor/shell, embed.js, history.js, svg-png.js, output-actions.js"]
```

The Slides page depends on the Schematic Editor (drawing) and on the Workbench (the Edit figure drawer, through interface 1 only). Nothing depends on Slides except the Workbench tab list.

## Public interface

```js
export const meta = { id: "slides", name: "Slides", interface: 1, reads: [], writes: [],
                      options: ["initial", "storage", "embedded", "links"], cannotShow: [] };
const tool = await mount(element, options);
// tool: { load(format), save(format), on, off, command(name), commands() -> ["print"], panes() -> [], destroy(), app }
```

- Interface 1 in outline: `reads` and `writes` are empty, so `load` and `save` throw for every format (`requireFormat`). The only command is `print`. No events fire.
- Circuit and timing files reach it through `app.attach(...)`, for `circuit` and `figure` blocks to name. The deck's own data is the Markdown in the editor box and the deck ZIP.
- `storageFor(search)` (DOM-free) gives the saved-work keys:

```js
export const storageFor = (search) => (isEmbed(search)
  ? { draft: "embed/slides/draft-v1", edit: { storage: "embed/slides/edit/figure-editor/", timingStorage: "embed/slides/edit/timing-diagram/" } }
  : { draft: "slides-draft-v1", edit: EDIT_STORAGE });
// EDIT_STORAGE = { storage: "slides/edit/figure-editor/", timingStorage: "slides/edit/timing-diagram/" }
```

| Storage key | Holds |
|---|---|
| `slides-draft-v1` | The Markdown draft, as you type. Pictures, attached circuits and timing diagrams are not kept across a reload |
| `slides/edit/figure-editor/`, `slides/edit/timing-diagram/` (prefixes) | The Edit figure drawer's own storage, so it never touches the Workbench's autosave (`figure-editor/`, `timing-diagram/`) |
| `<project-name key>` via `storageKey("project-name")` | The deck/project name |
| `embed/...` | All of the above for an embed |

`app` (returned by `mount`) offers `print`, `present`, `openEditor`, `closeEditor`, `deckState`, `useDeck`, `replaceFile`, `download`, `attach`, `addImage`, `update`, `source`, `frame`, `images`, `waves`, `drawn`, `nav`, `canvas` and `destroy`, for the page and the tests.

### Controls

| Control | What it does |
|---|---|
| Export (Ctrl+Enter) | The deck as one HTML file, Markdown or deck ZIP (`src/export.js`, no DOM). It waits until the text as typed is drawn |
| Open .md / Save .md (toolbar icons, named by their tooltips) | Read or download the Markdown. The text is also kept in this browser (local storage) as you type |
| Add images | PNG, JPEG, GIF, WebP or SVG, used by file name: `![w:300](photo.png)`, `![bg right](photo.png)`. Pasting or dropping a picture in the box adds it and inserts the line. Pictures are not kept across a reload. A JPEG is added without its location and camera data. Only pictures inside the deck are shown: a web address in an image or background is not loaded (preview and downloaded HTML) |
| Attach circuit | A Schematic Editor `.json` for a `circuit` block to name |
| Attach timing diagram | A WaveDrom `.json` (a `signal` list). A `.json` dropped or attached is sorted by that. The diagram belongs to the circuit of the same name |
| Figures (list below the preview) | Each `figure` block that drew, with Download SVG and Download PNG (300 dpi). EX1D: each also has Copy and Export icon buttons: LaTeX and Markdown are image references, SVG and PNG are real. A second list, Equations and circuits, gives every formula and circuit block Copy as TeX/Markdown and SVG/PNG export. Copy writes the formula source in the TeX/MD choice |
| Prev / next, Present | Keys: arrows, PageUp/Down, space, Home, End, F (full screen), L (list or slide) |
| Export, HTML | One file: slides, theme, maths and pictures inside, keys as above. Fonts are local stacks, no links |
| Print / PDF | The browser's print dialog (1280 by 720 pages; choose "Save as PDF", margins none, background graphics on) |

## Data flow

```mermaid
flowchart LR
  MD["Markdown (editor box, slides-draft-v1)"] -->|"createDeck(Marp, theme).render(md, drawn)"| R["{ html, css, needs }"]
  R -->|"needs: circuit, figure, maths keys"| DRAW["app.js draws: figureSvg, drawFigure, MathJax"]
  DRAW -->|"drawn map, render again"| R
  R --> IF["preview iframe (no scripts, CSP default-src 'none'; img-src data:)"]
  IF -->|"click: data-md=start:end"| CAN["canvas.js"]
  CAN -->|"{ from, to, insert } via blocks.js"| MD
  MD --> EXPO["exportHtml / Markdown / buildDeckZip"]
```

`render()` is synchronous, so what is not drawn yet is listed in `needs`; the page draws it into `drawn` and renders again. Maths (`$...$`, `$$...$$`) is left for the site's MathJax 4 (Marp's own maths is off: `math: false`). Each block in the HTML carries `data-md="start:end"` and `data-md-kind`; `stripMarks` removes them from exports. Every edit is `{ from, to, insert }` applied by `applyEdit` (`insert.js`) so the box's own undo works.

## Files

| File | What it holds |
|---|---|
| `src/index.js` | `meta`, `storageFor`, `mount` (interface 1) |
| `src/app.js` | The page: preview iframe (no scripts run in it), circuit drawing, MathJax, files, printing |
| `src/deck.js` | No DOM except `installNav`: Marp set-up, `$` maths, `circuit` block, pictures, `sanitizeHtml`, `PREVIEW_CSP`, HTML export |
| `src/blocks.js` | No DOM: a block's source lines to editable text and back; block and slide operations on the Markdown (`slidesOf`, `moveSlide`, `newSlide`, `deleteBlock`, `changeStyle`) |
| `src/canvas.js` | Browser only: editing on the slide, driven from the page (no script runs in the preview). `installCanvas(...)` |
| `src/insert.js` | No DOM: `insertFigure`, `setLayout`, `setClass`, `classAt`, `toggleClass`, `layoutAt`, `slideAt`, `SAMPLE_DECK`, `applyEdit`; each edit is `{ from, to, insert }` |
| `src/lecture-theme.css` | The `lecture` theme: title band, IEEE captions from `####`, `#####`, `######`, class layouts set by `<!-- _class: ... -->`. Figure roles only |
| `src/essentials.js` | No DOM: per-slide background and colour (suite tokens `var(--fig-...)` only), speaker notes, fit, emoji list, written as Marp local directives and comments |
| `src/layout.js` | No DOM: region boxes in px from the shared layouts, which block goes to which region, overflow report |
| `src/figures.js` | No DOM: draws a `figure` reference with the Figure Editor's `parts.figures`, says why when it cannot |
| `src/outputs.js` | No DOM: copy and export formats for figures, circuits and equations |
| `src/bundle.js` | No DOM: a deck as files or one project ZIP (`buildDeckZip`, `openDeckZip`, `openDeckFiles`, `deckFiles`); layout `deck/deck.md`, `deck/sources/`, `deck/images/` |
| `src/edit.js` | No DOM: `connectEdit`, `invalidate`, `replaceSource`; the Edit figure drawer's storage prefix `slides/edit/` |
| `src/export.js` | Export window items (HTML, Markdown, deck ZIP) |
| `src/toolbar.js` | The toolbar's groups as data (View, Help, File) and `placeFileCommands`, which puts the file commands in one group with Export |
| `src/icons.js` | `SLIDE_ICONS`, `iconButton`: the icons the shared set lacks |
| `src/wrap.js` | No DOM: `wrapSelection`, bold, italic and code on the selection in the source box |
| `src/imagebox.js`, `src/boxes.js`, `src/themebuilder.js` | No DOM: picture size and place, free text boxes, the theme form (sections below) |
| `src/jpeg.js` | No DOM: removes EXIF (GPS), XMP, IPTC and comments from a JPEG when it is added; keeps only the orientation |
| `src/themes.js` | No DOM: `validateTheme` for a theme the user brings (names itself, no remote reach, max 200 000 bytes); built-ins `default`, `gaia`, `uncover` |
| `src/themewatch.js` | Redraw when the site's light or dark look settles (a copy of `timing/src/themewatch.js`; a tool may not import another tool's files) |
| `src/mdhighlight.js` | Syntax colouring for the Markdown box |
| `src/strings.js`, `strings.md`, `strings.json`, `strings.state.json` | On-screen strings; edit them in `strings.md` |
| `src/marp-theme.css`, `slides.css` | The one slide theme (figure roles only) and page CSS |
| `src/third_party/marp/` | Vendored marp-core 4.4.0 bundle (`marp.js`), licences (`NOTICES.md`), `MANIFEST.json` (SHA-256, verified by the tests). Never edit by hand |
| `scripts/` | [scripts/README.md](scripts/README.md): the only writer of that folder |
| `test/` | [test/README.md](test/README.md) |

Delivery: marp-core 4.4.0 is bundled once, committed, and loaded from this origin (no CDN). It is recorded under `vendored` in `scripts/third-party.json`; `sri.js` pins CDN scripts only.

## Blocks the deck understands

A circuit block names an example (`full-adder`, `full-adder-levels`, `ripple-carry-blocks`, `cla-chevron`; `EXAMPLES` in `deck.js`) or an attached circuit `.json`, with or without `.json`:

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

`layout: <id>` is a slide-local directive (front matter, `<!-- layout: over -->`, or `<!-- _layout: over -->` for one slide). It takes any of the 73 ids of `tools/shared/src/slide-layout.js` (for example `over`, `textleft`, `grid`, `mix-schematic+timing-side`); `size: 4:3` makes the slide 960 by 720 px (16:9 is 1280 by 720). The regions are the shared geometry in modules times 18.9 px (0.5 cm), measured from the slide's top-left corner, with the default header (3 cm) and footer (1 cm) bands. Blocks are placed in this way:

- headings (`#` to `######`) stay in the header band;
- every `figure` or `circuit` block goes to the first free region of its kind (circuit, timing, truth, kmap), else to the first free picture region; the rest of the slide's text, lists and pictures go to the first text region;
- reported in the status line, never shrunk: an unknown layout, more figures than picture regions, text when the layout has no text region, and a text region whose content is larger than its box (measured on the drawn preview). A figure with no region is not drawn.

Not done: dividers (`splits`), per-slide header and footer heights, two text regions fed separately.

Not supported: Marp's built-in auto-scaling and Marp's own maths (the site's MathJax 4 is used), PowerPoint, presenter notes view. (`essentials.js` writes `<!-- fit -->` and notes as comments; Marp's `fit` script does not run in the preview.)

### Insert and deck files (M2.5, M2.6)

M2.5 (`src/insert.js`, no DOM): the Insert figure dialog writes a `figure` block (source, view, output, frame, optional caption) at the caret, on lines of its own, never inside a fence or the front matter; the Layout picker (a button per shared layout, drawn by `layoutThumb`, with a filter) sets `<!-- _layout: id -->` on the caret's slide, changes an existing comment in place, or removes it. Both are native dialogs: keyboard only works (Tab, Enter, Esc). Edits go in as typing, so the box's undo works. "Sample deck" loads a deck built from `full-adder`. Captions are factual: `Fig. n. <view>, <source>.`

M2.6 (`src/bundle.js` and `src/edit.js`, no DOM): "Save deck" and "Open deck" write and read one ZIP (shared `zipStore` and `readZip`); "Open deck folder" and, where the browser has it, "Save deck folder" do the same with a folder. Layout: `deck/deck.md`, `deck/sources/<name>.json` (circuit), `deck/sources/<name>.wavedrom.json` (timing diagram), `deck/images/<file>`, the same `deck/` folder a project ZIP uses (PX1.5: roles `deck`, `source`, `image`; a deck ZIP is a project ZIP with `project.json`, so the Workbench opens it; an older M2.6 deck ZIP with no `project.json` still opens). Opening finds the shallowest `deck.md`, so a flat folder, a named folder or a `deck/` inside a larger one all open; stray or bad files are listed and the rest opens. "Edit figure" (Figures list) mounts the Workbench in a drawer through tool interface 1 with its own storage prefix (`slides/edit/...`), so it never touches the Workbench's autosave; each circuit change redraws only the blocks that name that source. Timing edits are read when the drawer closes. "Replace source" swaps a circuit or timing JSON for a chosen file. Limits: attached sources and edits live in memory (the draft keeps only the Markdown), so save the deck to keep them; the short `circuit` block has no Edit button.

## Citations (S2c)

Insert pane: Import .bib, Insert citation, Update references. `src/cite.js` (no DOM; the BibTeX reader and IEEE formatter of `decks/marp_template/ieee-references.html`) numbers `[@key]` in order of first use and rebuilds the references slide(s). The `.bib` text is kept with the draft and travels as `deck/refs.bib` in the deck ZIP or folder. Tests: `test/s2c.test.js`, browser check 53.

## Tests

`quarto run tools/slides/test/run.js` (Deno, no network, no real DOM; see [test/README.md](test/README.md)). In CI. Rebuild the bundle: `quarto run tools/slides/scripts/build-marp.js`.

## Extend

- New Markdown edit: add a pure function in `blocks.js`, `insert.js` or `essentials.js` returning `{ from, to, insert }` and a test; wire a button in `app.js`.
- New export: add an item in `export.js` and a content callback in `app.js`.
- New layout: layouts come from `tools/shared/src/slide-layout.js`, not from here.
- Strings: edit `strings.md`; `/updatestrings` regenerates `strings.js`.
- Marp version: change `VERSION` and `INTEGRITY` in `scripts/build-marp.js`, run it with `--relock`, commit the bundle and `MANIFEST.json`.

## Image handles and body fit (SL2d1)

- Select a picture on the slide: corner handles resize it (aspect kept), dragging the picture moves it. Written into the Markdown as `![w:300 x:40 y:-12 alt](src)`. `w:` and `h:` are Marp's own; `x:` and `y:` (slide px) are ours, read by `deck.js` as a shift. One undo step per drag. Pure edits: `src/imagebox.js` (`readAlt`, `writeAlt`, `setImageBox`, `imageBoxAt`, `resizeBox`).
- Body auto-shrink: on the editing preview a slide whose text overflows scales its font down (`fitScale`, floor 0.5, never up). The Markdown is not changed and exports are not scaled. `canvas.js` `fitSlides`.
- Tests: `test/sl2d1.test.js`. Handles and fit need a browser; not covered by a scenario.

## Boxes and theme builder (SL2d2)

- Boxes: "Add box" adds a box to the slide in view: it writes `<div class="sbox" style="position:absolute;left:80px;top:80px;width:300px;height:100px">Text</div>` on its own line in the Markdown. Plain Marp CLI draws it too. Text is escaped; the existing sanitiser is not widened. Pure edits: `src/boxes.js` (`boxHtml`, `findBoxes`, `addBox`, `setBox`, `deleteBox`, `dragBox`). On the slide, press a box to select it and drag to move; drag a corner handle to resize (floor 20 px). One undo step per drag; written back through `setBox` (`canvas.js`). Box markup inside a code fence is ignored. No keyboard move or resize (pictures have none either); edit the numbers in the Markdown.
- Theme builder: the Theme pane in the left rail is a form (name, colours as suite tokens or #hex, fonts, sizes). `src/themebuilder.js` (`buildTheme`, `readSpec`, `cleanSpec`) makes theme CSS checked by `validateTheme`, which the form adds through `deck.addTheme` or saves as .css. Importing a built theme via Add theme fills the form.
- Tests: `test/sl2d2.test.js`, `test/sl2d3b.test.js` (handles).

## Figure library (S2d)
The Figures pane lists figures saved in `shared/src/library.js`. "Save to library" on a deck figure saves its source; "Insert" copies the source into the deck; a newer library copy shows "Newer version" with "Update" (never automatic). Attached files and pictures are kept across reloads in the same store.
