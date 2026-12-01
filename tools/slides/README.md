# Slides

Draft stub (MARP M0, a spike). Unlisted page `tools/slides/`: Markdown on the left, a Marp preview on the right,
**Print / PDF** through the browser's print dialog. Nothing is stored; reloading the page loses the text.

| File | What it holds |
|---|---|
| `src/index.js` | `meta` and `mount` (interface 1; no shared format is read or written yet) |
| `src/app.js` | The page: preview iframe (no scripts run in it), circuit drawing, MathJax, printing |
| `src/deck.js` | No DOM: Marp set-up, `$` maths and the `circuit` block |
| `src/marp-theme.css` | The one slide theme, figure roles only |
| `src/third_party/marp/` | Vendored marp-core bundle, licences (`NOTICES.md`) and `MANIFEST.json` |
| `scripts/build-marp.js` | The only writer of that folder (`deno.lock` pins every package) |

A circuit block names an example (`full-adder`, `full-adder-levels`, `ripple-carry-blocks`, `cla-chevron`) or an
attached circuit `.json` file, with or without `.json`:

````markdown
```circuit
full-adder
```
````

Not supported: Marp's built-in themes, emoji shortcodes, auto-scaling and `<!-- fit -->` (they need Marp's script),
Marp's own maths (the site's MathJax 4 is used), project ZIP files.

Tests: `quarto run tools/slides/test/run.js`. Rebuild the bundle: `quarto run tools/slides/scripts/build-marp.js`.
