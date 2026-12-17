# Timing Diagram (page)

This folder holds **only the page**, `index.qmd`. The tool's code, tests and styles are in
[`tools/timing/`](../timing/README.md); read that README for the contract, formats, storage keys and tests.

Status: draft. Written from the source on 2026-12-16.

## What the page does

```mermaid
flowchart LR
  QMD["tools/timing-diagram/index.qmd"] -->|"import mount"| IDX["tools/timing/src/index.js"]
  QMD -->|"css"| CSS["shared/shell.css, schematic-editor/editor.css,<br/>shared/editor-shell.css, timing/src/timing.css"]
  QMD -->|"startEmbed('timing-diagram')"| EMB["shared/src/embed.js"]
```

The page mounts the tool into `<div id="td-app" class="fe-mount">` and sets `window.timingDiagram`:

```js
import { mount } from "../timing/src/index.js";
// The same saved diagram as the Figure Editor's Timing Diagram section (timing-diagram/source).
const own = new URLSearchParams(location.search).has("embed")   // an embed has its own storage
  ? { storage: "embed/timing-diagram/", editorKey: "embed/schematic-editor/autosave" } : { storage: "timing-diagram/" };
window.timingDiagram = await mount(document.getElementById("td-app"), own);
```

| Query | Effect |
|---|---|
| none | Storage prefix `timing-diagram/`; the diagram is the same one the Workbench's Timing Diagram section holds |
| `?embed` | Own prefix `embed/timing-diagram/`, and reads the circuit from `embed/schematic-editor/autosave`; the page is cut off from the rest of the site |

## Position

- Parent: the site's tool pages (`tools/*/index.qmd`, listed in `_quarto.yml` `render`, unlisted and `noindex` via
  `tools/_metadata.yml`).
- Depends on: `tools/timing` (code), `tools/shared` (CSS, embed), `tools/schematic-editor/editor.css` (shared look).
- Nothing depends on this page. Other tools open it by URL (`/tools/timing-diagram/`), as the FSM Editor's Output pane does.

## Run

```
quarto preview     # open tools/timing-diagram/
```

Tests are in `tools/timing/test/` (`quarto run tools/timing/test/run.js`). This folder has no code of its own to test.
