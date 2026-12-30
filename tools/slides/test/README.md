# `test/` (Slides)

Deno tests. `quarto run tools/slides/test/run.js` starts Quarto's Deno with `deno test --no-config --no-lock --no-remote --allow-read=<repo>` over this folder. No network, no real DOM. In CI.

| File | Covers |
|---|---|
| `slides.test.js`, `outputs.test.js` | Marp rendering, `circuit` blocks, output formats |
| `blocks.test.js`, `edit.test.js`, `insert.test.js`, `sl2a/b/c.test.js`, `px15.test.js` | Markdown edits and slide operations, essentials, project ZIP wiring |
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

## `browser/typing.mjs`

Not in `run.js` or CI. Playwright, with the packages of `scripts/browser`: typing in the Markdown box changes the slides, and Export lists its files even while the deck is drawing. Run `node tools/slides/test/browser/typing.mjs [site folder]` after `quarto render`.

## Adding a test

Name it `<topic>.test.js`, use `Deno.test`, import from `../src/`, and use `installDom()` if the code touches the DOM. Keep it DOM-free where the module is.
