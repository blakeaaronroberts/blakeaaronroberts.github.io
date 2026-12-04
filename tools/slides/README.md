# Slides

Unlisted `noindex` draft (MARP M1), page `tools/slides/`, in the Tools menu. Markdown on the left; on the right the deck,
one slide fitted to the pane (Slide view) or all stacked (List view). Marp is vendored and pinned (MIT), see below.

| Control | What it does |
|---|---|
| Open .md / Save .md | Read or download the Markdown. The text is also kept in this browser (local storage) as you type |
| Add images | PNG, JPEG, GIF, WebP or SVG, used by file name: `![w:300](photo.png)`, `![bg right](photo.png)`. Pasting or dropping a picture in the box adds it and inserts the line. Pictures are not kept across a reload |
| Attach circuit | A Schematic Editor `.json` for a `circuit` block to name |
| Attach timing diagram | A WaveDrom `.json` (a `signal` list). A `.json` dropped or attached is sorted by that. The diagram belongs to the circuit of the same name |
| Figures (list below the preview) | Each `figure` block that drew, with Download SVG and Download PNG (300 dpi) |
| Prev / next, Present | Keys: arrows, PageUp/Down, space, Home, End, F (full screen), L (list or slide) |
| Download HTML | One file: slides, theme, maths and pictures inside, keys as above. Fonts are linked and need a connection |
| Print / PDF | The browser's print dialog (1280 by 720 pages; choose "Save as PDF", margins none, background graphics on) |

| File | What it holds |
|---|---|
| `src/index.js` | `meta` and `mount` (interface 1; no shared format is read or written yet) |
| `src/app.js` | The page: preview iframe (no scripts run in it), circuit drawing, MathJax, files, printing |
| `src/deck.js` | No DOM except `installNav`: Marp set-up, `$` maths, `circuit` block, pictures, HTML export |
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

`show`: `circuit`, `timing` (needs a WaveDrom file of the same name), `truth`, `kmap <output>`. `slide` is not drawn yet and says so.

Not supported: Marp's built-in themes, emoji shortcodes, auto-scaling and `<!-- fit -->` (they need Marp's script),
Marp's own maths (the site's MathJax 4 is used), PowerPoint, project ZIP files, presenter notes view.

Tests: `quarto run tools/slides/test/run.js`. Rebuild the bundle: `quarto run tools/slides/scripts/build-marp.js`.
