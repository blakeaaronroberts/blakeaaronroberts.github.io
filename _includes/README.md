# _includes

Page fragments and one Quarto shortcode, pulled in by `_quarto.yml`, by a
folder's `_metadata.yml` or by a page's front matter. Quarto does not render
folders that start with `_`, so nothing here is a page.

## Position

Layer: site chrome. Read by Quarto at render time, run by the browser at view
time. Nothing imports from here; pages name the file in `include-in-header`,
`include-after-body` or `shortcodes`.

| File | Loaded by | What it does |
|---|---|---|
| `noindex.html` | every page except `index.qmd`: front matter, and the `_metadata.yml` of `explorations/`, `projects/`, `toys/`, `docs/`, `tools/` and `guides/` | `<meta name="robots" content="noindex">`. Pre-launch only: remove at launch |
| `beta-reporter.html` | `_quarto.yml` (`include-in-header`), every page | Loads `tools/shared/ui.css`, starts the shared `[data-tip]` tooltip controller, and mounts the bug icon and debug-mode reporter (`assets/js/beta-reporter.js`) in the navbar |
| `guide-embed.html` | `guides/_metadata.yml` | On `?embed=1`, adds class `guide-embed` to `<html>` and hides the navbar, contents list and footer, for the guide pop-up in the tools' rail |
| `captions.html` | `_quarto.yml` (`include-after-body`), every page | Splits the label off each float caption and wraps it in `<span class="caption-label">`: "Fig. 1." before figure captions, bare "TABLE I" above tables (IEEE). Without JS the plain "Fig. 1: Text" still reads correctly |
| `mathjax-config.html` | `_quarto.yml` (`include-in-header`) | Sets `window.MathJax.loader.paths` (`fonts`, `sre`) so the font files and the speech worker come from this site. Address is pinned in `tools/shared/src/mathjax.js`; a test keeps the two equal |
| `wavedrom.html` | a page's front matter | Loads the self-hosted WaveDrom 3.7.0 (`assets/vendor/`): default skin, then `assets/wavedrom/lecture.js`, then WaveDrom, then `WaveDrom.ProcessAll()` on load |
| `digitaljs.html` | a page's front matter | Loads the self-hosted DigitalJS 0.14.2 (about 2.4 MB: only on pages that need it). Maps its wire colours to the figure tokens. Adds an `aria-live` status line under each `.digitaljs-paper` that spells out every input and output value. `data-circuit` may name only a file of this site |
| `embed.html` | `tools/_metadata.yml` | On `?embed`, adds class `ts-embed` to `<html>` before first paint (no navbar flash); `?theme=light|dark` sets the colours without changing the stored choice |
| `tool.lua` | `_quarto.yml` (`shortcodes`) | The `{{< tool <id> >}}` shortcode: writes an iframe for `embeds/<id>/` |

## Interfaces

### `{{< tool <id> >}}`

```lua
local id = args[1] and pandoc.utils.stringify(args[1]) or ""
if not id:match("^[%w][%w-]*$") then error("tool shortcode: give the id of a folder in embeds/") end
local file = io.open(root .. "/embeds/" .. id .. "/embed.json", "r")
if not file then error("tool shortcode: there is no embeds/" .. id .. "/embed.json") end
```

- Input: `embeds/<id>/embed.json` (read at render time; `title` and `height`).
- Output: `<iframe src="/embeds/<id>/" title="..." data-tool-embed loading="lazy" style="width:100%;height:<height>px;border:0">`, plus once per page `<script src="/assets/js/embed-resize.js" defer>`.
- Non-HTML formats get the title as a paragraph. An unknown id stops the render.

```mermaid
flowchart LR
  PAGE["page: tool shortcode, id kmap-majority"] --> LUA["tool.lua"]
  LUA -->|reads| MAN["embeds/id/embed.json"]
  LUA -->|writes| IF["iframe /embeds/id/"]
  IF -->|"postMessage tool-size"| RS["assets/js/embed-resize.js"]
  RS -->|"sets iframe height"| IF
  BUILD["scripts/build-embeds.js<br/>(post-render)"] -->|"writes _site/embeds/id/"| IF
```

## Use

Add a fragment to a page:

```yaml
include-in-header:
  - ../../_includes/wavedrom.html
  - ../../_includes/digitaljs.html
```

(path relative to the page, as in `explorations/kmaps/index.qmd`).

## Extend

- A new fragment is one file here and a line in the page or `_metadata.yml`.
- A new third-party script: add its exact URL and SHA-384 to `scripts/third-party.json`, or `scripts/sri.js --check` fails the build. Prefer a self-hosted copy in `assets/vendor/`.
- A new top-level page needs `noindex.html` in its own front matter until launch.
- Colours and fonts never go here; they belong in `themes/`.
