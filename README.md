# blakeaaronroberts.github.io

The suite's public home. A Quarto website published with GitHub Pages. It holds
the pages (landing, about, explorations, projects, toys), the suite's browser
tools (`tools/`), the documentation (`docs/`) and the canonical copy of
[VISION.md](VISION.md), the charter every repository shares.

Quarto turns Markdown pages with maths, figures and code (`.qmd`) into HTML.
There is no server. The tools are plain ES modules that the browser loads as
they sit in git.

## Position in the hierarchy

In the four layers of VISION.md section 4 this repository is **layer 4
(products)** with the browser-side parts of **layer 3 (renderers)**. The core
model (layer 2) lives in `circuit-model`; this repository holds byte-exact,
hash-checked **pinned copies** of the parts it runs and never edits them. See
[docs/SUITE_ARCHITECTURE.md](docs/SUITE_ARCHITECTURE.md).

## Repository map

```mermaid
flowchart TD
  ROOT["repo root<br/>_quarto.yml, *.qmd, custom.scss"]
  ROOT --> PAGES["pages<br/>index, home, about,<br/>explorations/, projects/,<br/>toys/, guides/"]
  ROOT --> TOOLS["tools/<br/>20 modules + shared/"]
  ROOT --> STYLE["themes/, custom.scss,<br/>_csl/, _includes/"]
  ROOT --> ASSETS["assets/<br/>figtools.js, toy code, fonts,<br/>vendored WaveDrom and DigitalJS"]
  ROOT --> EMB["embeds/<br/>curated embed manifests"]
  ROOT --> SCRIPTS["scripts/<br/>privacy, SRI, embeds,<br/>strings, agent workflow"]
  ROOT --> DOCS["docs/<br/>architecture, how-tos,<br/>cards, handoffs"]
  ROOT --> OTHER["decks/, proposals/,<br/>infohub/, strings/"]
  ROOT --> GH[".github/<br/>publish.yml, dependabot.yml"]
  PAGES -->|"CSS and fonts"| STYLE
  PAGES -->|"OJS cells import"| ASSETS
  TOOLS -->|"CSS roles"| STYLE
  EMB -->|"built from"| TOOLS
  SCRIPTS -->|"post-render"| PAGES
  GH -->|"runs"| SCRIPTS
```

| Path | Contents | README |
|---|---|---|
| `index.qmd`, `home.qmd` | Pre-launch landing page; the full home page used at launch | |
| `about.qmd`, `explorations.qmd`, `projects.qmd` | Top-level pages | |
| `explorations/`, `projects/` | Interactive essays; project reports with computed figures | [explorations](explorations/README.md), [projects](projects/README.md) |
| `toys/` | Browser toys and their tests | [toys](toys/README.md) |
| `guides/` | Short user guides, one per tool (drafts) | [guides](guides/README.md) |
| `tools/` | The browser tools | [tools](tools/README.md); each module has its own README |
| `themes/`, `custom.scss`, `_csl/`, `_includes/` | The only places colour, fonts, citation style and page fragments are set | [themes](themes/README.md), [_csl](_csl/README.md), [_includes](_includes/README.md) |
| `assets/` | Shared plotting code, the toys' code and styles, fonts, vendored libraries, WaveDrom skin | [assets](assets/README.md) |
| `embeds/` | Manifests of curated, chromeless tool embeds | [embeds](embeds/README.md) |
| `scripts/` | Privacy scan, integrity hashes, embed builder, strings, agent workflow | [scripts](scripts/README.md) |
| `decks/`, `proposals/`, `infohub/`, `strings/` | A Marp deck, plans, a standalone demo, the strings pointer | [decks](decks/README.md), [proposals](proposals/README.md), [infohub](docs/INFOHUB_README.md), [strings](strings/README.md) |
| `docs/` | All documentation | [docs/README.md](docs/README.md) |
| `.github/` | The CI pipeline | [.github](.github/README.md) |
| `VISION.md`, `CLAUDE.md`, `DECISIONS.md` | The charter, the agents' rules for this repository, the decision log | |
| `THIRD_PARTY.md`, `CHANGELOG.md` | Third-party licences and versions; what changed and when | |

## Build and preview

Install **Quarto 1.11.9** (the version CI uses). Quarto brings its own Deno,
which runs every test and script; nothing else is needed.

```powershell
quarto preview                          # live preview, reloads on save
quarto preview --profile okabe-ito      # alternate site look (Okabe-Ito, STIX Two, Fira Mono)
quarto render                           # full build into _site/
```

`quarto render` ends a running preview: stop the preview first. The render
also runs four post-render steps named in `_quarto.yml`, in this order:
`scripts/copy-infohub.js`, `scripts/version-stamp.js`, `scripts/sri.js` and
`scripts/build-embeds.js`.

## Test

Each suite is one command from the repository root:

```powershell
quarto run tools/schematic-editor/test/run.js
quarto run tools/shared/test/run.js
quarto run scripts/privacy-scan.js
```

CI runs 21 tool suites, the script tests, the colour and contrast checks and
the privacy scan (list in [.github/README.md](.github/README.md)). **Not in
CI**: `tools/md-to-latex/test`, `tools/specimen/test`, `tools/workbench/test`,
`toys/test`, `scripts/test/navbar-tools-owner.test.js`, the Playwright checks
in [scripts/browser](scripts/browser/README.md) and every `test/browser` check
(they need Chrome). Run those by hand.

A commit hook runs the privacy scan on staged files. Turn it on once per clone:
see [scripts/README.hooks.md](scripts/README.hooks.md).

## Deploy

Every push to `main` runs `.github/workflows/publish.yml`: **test**, then
**build** (render, integrity check, privacy scan), then **deploy** to GitHub
Pages. A failing job stops the chain and nothing deploys. Before every push to
`main`, run `quarto run scripts/privacy-scan.js` and push only if it is clean.

```mermaid
flowchart LR
  P["push to main"] --> T["test<br/>lint, 21 tool suites,<br/>script tests"] --> B["build<br/>render, sri --check,<br/>privacy scan"] --> D["deploy<br/>GitHub Pages"]
```

## Pre-launch access

`index.qmd` is the landing page: no navigation, only the dark-mode toggle and
the version label.
Every other page is published but reachable only by URL and marked `noindex`
(`_includes/noindex.html`). A new top-level page needs the include in its own
front matter. At launch: replace `index.qmd` with `home.qmd` and remove the
includes (VISION.md section 6).

## Where to read next

- [docs/README.md](docs/README.md): index of every document.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): modules, data flow, principles and how each is enforced.
- [docs/SUITE_ARCHITECTURE.md](docs/SUITE_ARCHITECTURE.md): how the three repositories and the formats fit together.
- How-tos: [add a page](docs/HOW_TO_add_a_page.md), [add a tool](docs/HOW_TO_add_a_tool.md), [update a pinned copy](docs/HOW_TO_update_a_pinned_copy.md).

## Licence

Not yet chosen (VISION.md section 3).
