# Workbench (page)

The suite's main tool page. It holds no logic of its own: `index.qmd` loads the stylesheets of every module the Workbench mounts and calls `mount` from [`tools/figure-editor/src/index.js`](../figure-editor/README.md). The tool's id stays `figure-editor` so saved work keeps its keys.

Parent: `tools/`. Depends on: `tools/figure-editor/` (code), `tools/shared/` (embed, hand-off, shell CSS), `tools/schematic-editor/` (symbol pack, examples), `tools/simulator/` (`?open=sim-examples/`). Used by: the navbar (Main tool), every tool page's hand-off link (`workbenchUrl` in `tools/shared/src/handoff.js`), and the old `tools/figure-editor/` and `tools/figure-editor-beta/` pages, which redirect here.

## What is here

| File | Role |
|---|---|
| `index.qmd` | The page: CSS list, mount point `#figure-editor`, and one `<script type="module">` |
| `tab-css.js` | `CORE_CSS`, `TAB_CSS`, `watchTabCss`: which stylesheets each tab adds on first use |
| `test/css-split.test.js` | Checks that the page head, the tab map and the tab list agree |

Run its test with `quarto run tools/workbench/test/run.js` (**not in CI**). The mounted code is covered by [`tools/figure-editor/test/`](../figure-editor/test/README.md) (unit tests, and the browser scenarios that load this page).

## Page contract

- Mount point: `<div id="figure-editor" class="fe-mount">`.
- CSS: the head holds only `CORE_CSS` (in `index.qmd` front matter): shell, editor, editor-shell, float-field. Each tab's sheets are in `TAB_CSS` in `tab-css.js` and load on the tab's first activation (`watchTabCss` watches `aria-selected`). A new tab module adds its sheet to `TAB_CSS`; `test/` checks the map against the tab list.

### Query parameters

| Parameter | Effect |
|---|---|
| `?view=<tab>` | Open that tab first (`figure`, `timing`, `sim`, `function`, `fsm`, `sv`, `requirements`, `interface`, `blocks`, `document`, `solver`, `numbers`, `slide`). An old `?view=machine` opens the FSM Editor |
| `?open=<address>` | Open a circuit. `examples/<file>` is a sample that ships with the Schematic Editor; `sim-examples/<id>` is one of the Simulator's (listed in `tools/simulator/examples/index.json`, opens its scenario with the circuit); any other value passes through the `openableUrl` rules (same-site file or same-origin `blob:`) |
| `?handoff` | Read the hand-off a tool page stashed (`ts-handoff/v1`), once, before the editor mounts; a function is built into a circuit. A refusal is shown as a status line above the editor |
| `?embed` | The Workbench alone for an iframe: own storage under `embed/figure-editor/` and `embed/timing-diagram/`, no migration, no hand-off |
| `?domain=` | Old embed links only: picks which saved work the embed reads; an old `?domain=system` opens on the diagram |

### Mount call (from `index.qmd`)

```js
import { mount } from "../figure-editor/src/index.js";
import { legacyDomain, storageFor } from "../figure-editor/src/domains.js";
const tool = await mount(document.getElementById("figure-editor"), {
  ...(embedded ? { storage: "embed/figure-editor/", timingStorage: "embed/timing-diagram/", migrate: false } : {}),
  pack: "../schematic-editor/symbol-pack/",
  open: /* handed circuit, examples/..., sim example circuit, or the raw ?open value */,
  ...(simExample?.scenario ? { openScenario: simExample.scenario } : {}),
});
window.figureEditorTool = tool;   // the shared interface (load, save, on, command, ...)
window.figureEditor = tool.app;   // the editor's own API, for the page and its browser checks
startEmbed("figure-editor");
```

```mermaid
sequenceDiagram
  participant U as address bar
  participant P as workbench/index.qmd
  participant H as shared/src/handoff.js
  participant F as figure-editor mount
  U->>P: ?open, ?view, ?handoff, ?embed
  P->>P: resolve sim-examples/ via examples/index.json
  P->>H: take(localStorage) when ?handoff
  H-->>P: circuitOf(entry)
  P->>F: mount(element, { pack, open, openScenario, storage... })
  F-->>P: tool
  P->>P: window.figureEditorTool, window.figureEditor
  P->>P: startEmbed("figure-editor")
```

Inputs: circuit, timing, diagram and FSM files, projects (ZIP). Outputs: SVG, PNG, slide, LaTeX, project ZIP. Circuits saved by the old analog Workbench are added to the saved list once (never over current work).

## Run

```
quarto preview tools/workbench/index.qmd
quarto render tools/workbench/index.qmd
```

Rendering while a preview runs terminates the preview (CLAUDE.md). The page is noindex before launch (`tools/_metadata.yml`).
