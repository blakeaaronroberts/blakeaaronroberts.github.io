# tools

The suite's browser tools. Each folder is one tool or one page. The browser
loads the ES modules in `src/` as they sit in git: there is no build step and
no server.

## Position

Layer 4 (products) of [VISION.md](../VISION.md) section 4, with the
browser-side renderers of layer 3. Behaviour (simulator, Boolean library,
SystemVerilog importer) comes from pinned copies of `circuit-model` inside
[shared/](shared/README.md); the tools never compute it themselves.

```mermaid
flowchart TD
  PAGE["index.qmd<br/>(one page per tool)"] -->|"import"| IDX["src/index.js<br/>meta, mount()"]
  WB["workbench/<br/>figure-editor"] -->|"mounts as tabs"| IDX
  EMB["embeds/ID/embed.json"] -->|"built by scripts/build-embeds.js"| IDX
  IDX -->|"loads on mount"| APP["src/app.js<br/>page code"]
  APP --> CORE["DOM-free modules<br/>(tested in Deno)"]
  APP --> SH["shared/src<br/>shell, editor core, tooltips"]
  CORE --> SH
  SH --> PIN[["pinned copies of circuit-model<br/>sim, sv, logic/model"]]
```

## The tools

"Reads" and "Writes" are the formats of the tool's `meta`, the ones a host may
pass to `load` and `save`. A tool with none still opens and saves its own files.

| Folder | Tool | Reads | Writes | In the Tools menu |
|---|---|---|---|---|
| [workbench/](workbench/README.md) | The Workbench page; its code is [figure-editor/](figure-editor/README.md) | `circuit`, `wavedrom` | `circuit`, `wavedrom` | yes |
| [schematic-editor/](schematic-editor/README.md) | Schematic Editor | `circuit` | `circuit` | yes |
| [timing-diagram/](timing-diagram/README.md) | The Timing Diagram page; its code is [timing/](timing/README.md) | `wavedrom`, `trace` | `wavedrom` | yes |
| [simulator/](simulator/README.md) | Simulator | `circuit`, `scenario` | `scenario`, `trace` | no: a Workbench pane, and its own page by URL |
| [fsm-editor/](fsm-editor/README.md) | FSM Editor | `fsm` | `fsm` | yes |
| [block-diagram/](block-diagram/README.md) | Block Diagram | `block-diagram` | `block-diagram` | yes |
| [interface-definition/](interface-definition/README.md) | Interface Definition | none | none | yes |
| [requirements/](requirements/README.md) | Engineering Requirements | none | none | yes |
| [doc-generator/](doc-generator/README.md) | Documentation Generator | none | none | yes |
| [md-to-latex/](md-to-latex/README.md) | Markdown to LaTeX | none | none | yes |
| [slides/](slides/README.md) | Slides | none | none | yes |
| [logic/](logic/README.md) | Function Lab, Boolean Solver, Number Systems, and the unlisted logic pages | see its README | see its README | the first three |
| [specimen/](specimen/README.md) | Catalogue of the shared controls | | | no |
| [figure-editor-beta/](figure-editor-beta/README.md) | A redirect kept for old links | | | no |
| [shared/](shared/README.md) | Not a tool: what every tool shares | | | |

`shared/src/tools.js` is the list the pages read; a test compares it with the
Tools menu in `_quarto.yml`.

## Rules

- A module imports its own folder, `shared/`, or another module's
  `src/index.js`. `shared/test/boundary.test.js` fails otherwise.
- Every `index.js` offers the mount interface of `shared/src/tool.js`
  (`load`, `save`, `on`, `off`, `command`, `commands`, `panes`, `destroy`).
  `logic/requirements` is a data model with no page, so it has no mount.
- Colours and fonts come from CSS roles (`--role-*`, `--fig-*`), never literals.
- On-screen text lives in `src/strings.js`; `strings.md` beside the README is
  Blake's editable copy (see [scripts/README.strings.md](../scripts/README.strings.md)).
- `_metadata.yml` gives every page here the page frame, `noindex` and the
  `?embed` mode.

## Run and test

```
quarto preview                              # serves every tool page
quarto run tools/<name>/test/run.js         # one tool's suite
quarto run tools/logic/<name>/test/run.js   # one logic tool's suite
```

To add a tool, follow [docs/HOW_TO_add_a_tool.md](../docs/HOW_TO_add_a_tool.md).
The picture across tools is in [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md).
