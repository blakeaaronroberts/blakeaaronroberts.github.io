# blakeaaronroberts.github.io

The source of the suite's public home: a Quarto website, published with
GitHub Pages. It holds the site's pages, explorations and project pages, the
suite's browser tools (`tools/`), the suite's documentation (`docs/`), and the
canonical copy of [VISION.md](VISION.md), the charter every repository shares.

Quarto is a free, open-source publishing system: it turns Markdown pages
with maths, figures and code (`.qmd` files) into a website.

For how the code fits together, start with
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Preview the site on your computer (Windows first)

1. Install **Quarto 1.11.9** from quarto.org (the same version the build
   uses, so your preview matches the published site). Quarto brings its own
   copy of Deno, which runs the tests and scripts below; nothing else needs
   installing.
2. In the repository's root folder, run, in PowerShell or bash:

   ```powershell
   quarto preview
   ```

   Quarto renders the site and opens it in your browser, reloading when you
   save a file. Stop the preview before running `quarto render`, or the
   render ends the preview.
3. To try the alternate site look (Okabe-Ito colours with STIX Two and Fira
   Mono), run `quarto preview --profile okabe-ito`.

## Run the tests

Each command runs one suite with Quarto's bundled Deno, from the repository root:

```powershell
quarto run tools/schematic-editor/test/run.js
quarto run tools/timing/test/run.js
quarto run tools/figure-editor/test/run.js
quarto run scripts/privacy-scan.js
```

The first three are the suites the build runs before it deploys. The logic
tools have one suite per folder (`tools/logic/analyze/test/run.js`, and the
same for `common`, `kmap`, `solver`, `truth-table` and `number-systems`); the
build does not run them yet.

## How it is published

Every push to `main` runs `.github/workflows/publish.yml`. A workflow is a
recipe that GitHub runs automatically. This one has three jobs in order:
**test** (the three suites above and the privacy scan), **build** (renders the
site with Quarto 1.11.9, checks that every third-party script carries an
integrity hash, scans the rendered site for private details) and **deploy**
(publishes to GitHub Pages). If a job fails, nothing deploys. Pushes that
change only the agents' handoff and to-do files (`docs/SCRIBE_*.md`,
`docs/STEWARD_HANDOFF.md`) don't trigger it.

Before launch, the home page is a landing page with no navigation. Every
other page is published but reachable only by URL, and marked `noindex` so
search engines skip it (VISION.md section 6).

## Where things are

| Path | Contents |
|---|---|
| `index.qmd`, `home.qmd` | The landing page, and the full home page used at launch |
| `about.qmd`, `explorations.qmd`, `projects.qmd` | Top-level pages |
| `explorations/` | Interactive essays; `kmaps/` is the feature template |
| `projects/` | Project pages, with figures computed in the browser |
| `tools/` | The browser tools: `schematic-editor/`, `timing/` (and its page `timing-diagram/`), `figure-editor/`, `logic/` (truth table, K-map, Boolean solver, circuit analyser, number systems), `shared/` |
| `themes/`, `custom.scss` | The only places colours and fonts are set |
| `assets/js/figtools.js` | Shared plotting and numerics for the pages' code cells |
| `scripts/` | The privacy scan and the third-party script integrity check |
| `docs/` | Architecture, how-to guides, suite documentation, handoff and to-do files |
| `proposals/` | Research memos and plans (decisions, no code) |
| `VISION.md`, `CLAUDE.md`, `DECISIONS.md` | The charter, the rules for agents in this repository, and its decision log |

Some folders under `tools/` hold **pinned copies** of files from the
`circuit-model` repository (the simulator, the logic library, the SystemVerilog
importer, the symbol pack). They are written only by scripts, checked by a
test, and never edited by hand. See
[docs/HOW_TO_update_a_pinned_copy.md](docs/HOW_TO_update_a_pinned_copy.md).

## Guides

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): modules, data flow, design principles and how each is enforced, known weaknesses
- [docs/SUITE_ARCHITECTURE.md](docs/SUITE_ARCHITECTURE.md): how the three repositories, the file formats and the tools fit together (draft, awaiting Blake's approval)
- [docs/HOW_TO_add_a_tool.md](docs/HOW_TO_add_a_tool.md)
- [docs/HOW_TO_update_a_pinned_copy.md](docs/HOW_TO_update_a_pinned_copy.md)
- [docs/HOW_TO_add_a_page.md](docs/HOW_TO_add_a_page.md)

## Licence

Not yet chosen (VISION.md section 3).
