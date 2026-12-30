# `test/` (Slides)

Deno tests. `quarto run tools/slides/test/run.js` starts Quarto's Deno with `deno test --no-config --no-lock --no-remote --allow-read=<repo>` over this folder. No network, no real DOM. In CI.

| File | Covers |
|---|---|
| `slides.test.js`, `outputs.test.js` | Marp rendering, `circuit` blocks, output formats |
| `blocks.test.js`, `edit.test.js`, `insert.test.js`, `px15.test.js` | Markdown edits and slide operations, project ZIP wiring |
| `sl2a.test.js`, `sl2b.test.js` | Marp directives and inline HTML behind the sanitiser; built-in and custom themes |
| `sl2c.test.js`, `sl2c2.test.js` | Per-slide colour, notes, emoji and fit; the theme builder |
| `sl2b2.test.js`, `sl2d1.test.js`, `sl2d2.test.js`, `sl2d3b.test.js` | Picture drag, size and place, body fit; free text boxes and their handles |
| `source-box.test.js` | Typing in the Markdown box updates the deck; Export waits for the drawing |
| `toolbar.test.js`, `wrap.test.js` | The toolbar's icons, names and groups; bold, italic and code on a source selection |
| `rev2b.test.js`, `rev2b-sri.test.js`, `secsl.test.js`, `f26sl.test.js` | Exported HTML carries nothing active except its own hashed script; MathJax is pinned; no font from another site |
| `ux2b2.test.js`, `ux2sl.test.js` | The main preview is found by its class; shared select, floating labels, focus role |
| `layout.test.js`, `figures.test.js` | Layout regions and placement; `figure` blocks |
| `bundle.test.js` | Deck ZIP / folder, and the vendored Marp `MANIFEST.json` hashes |
| `mount.test.js`, `shell.test.js`, `embed.test.js`, `sec1.test.js`, `mdhighlight.test.js` | `mount()` and `destroy()` against the DOM stub (no listener, observer or timer left behind), shell wiring, embed storage keys (`storageFor`), security (CSP, sanitising, remote addresses) |

## Helpers

| File | Role |
|---|---|
| `dom-stub.js` | `installDom()`: a minimal DOM, just enough to run `mount()` and `destroy()` under Deno. Records every `addEventListener`, `MutationObserver` and timer so a test can assert none remain |
| `decks.js` | `SAMPLE_DECKS`: the sample deck and one with every kind of block (BUG8) |
| `run.js` | The runner |

## `browser/check.js`

Not part of `run.js` and not in CI. A headless-Chrome scenario (SL1.3) for the Edit figure drawer, against the rendered site folder:

```
quarto render                                   # whole site; a single-page render fails
quarto run tools/slides/test/browser/check.js [--site <dir>] [--port <n>]    # defaults: _site, 4187
```

It reuses the Figure Editor's `cdp.js` driver (read only) and checks mount, attach a circuit, open the drawer, edit, close, destroy, no console errors and no listener left on the page. Offline, the drawer checks skip because the Workbench needs MathJax from a CDN. Ask Blake before running anything that takes screenshots (none of these checks does).

## Browser check 37

In `scripts/browser/checks.js`, not in CI: typing in the Markdown box changes the slides, and Export has the text as typed even while the deck is drawing. After `quarto render`, run `node scripts/browser/run.js 37`.

## Adding a test

Name it `<topic>.test.js`, use `Deno.test`, import from `../src/`, and use `installDom()` if the code touches the DOM. Keep it DOM-free where the module is.
