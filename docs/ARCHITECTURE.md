---
title: "Architecture: site repository"
module: site
doc-type: explanation
updated: 2026-12-29
---

# Architecture: the site repository

Written for an engineer who did not build this. Refreshed on 2026-12-29
against the code at commit `ac9e2324`. Where an older document
and the code disagree, the code wins. Per-module detail is in each module's own
README under `tools/`; this page holds the picture that spans them.

## 1 Purpose and place in the suite

This repository is the suite's public home and the home of its **browser
tools**. It is a Quarto website, published to GitHub Pages, that holds Blake's
pages (landing, about, explorations, projects) and a folder of small
JavaScript tools (`tools/`): the drawing editors (Schematic Editor, Timing
Diagram, FSM Editor, Block Diagram), the Figure Editor that combines them and
is served as the Workbench, the systems tools (Requirements, Interface
Definition, Documentation Generator, Markdown to LaTeX), Slides, the Simulator
and the logic tools (Function Lab, truth table, K-map, Boolean solver, circuit
analyzer, number systems, adder delay, setup and hold). It also holds the
canonical copy of [VISION.md](../VISION.md).

In the four layers of VISION.md section 4 this repository implements:

- **Layer 4, products:** every tool under `tools/`, each on its own page and
  mountable inside another tool through the shared interface.
- **Layer 3, renderers:** the SVG, PNG, slide, ZIP and LaTeX-table exports, and
  the timing-diagram drawing code.
- **Layer 2, core model: not implemented here.** It lives in `circuit-model`.
  The site holds **pinned, byte-exact copies** of the parts it runs (the
  simulator, the Boolean-function library, the SystemVerilog importer, the
  symbol pack). It never edits them.
- **Layer 1, sources:** read through those copies (circuit files, SystemVerilog
  text) and through the editors' own file formats.

There is no server and no build step for the tools. The browser loads the ES
modules in `tools/*/src/` as they are in git.

## 2 Module map

"Depends on" and "Used by" mean ES-module imports in source (tests excluded),
unless the row says otherwise. A **module** is a folder under `tools/` or
`tools/logic/` that has a `src/` folder (20 today, found automatically by
`tools/shared/test/boundary.test.js`).

### 2.1 Site and build

| Module (path) | One job | Depends on | Used by |
|---|---|---|---|
| Site pages: `index.qmd`, `home.qmd`, `about.qmd`, `explorations/`, `projects/`, `toys/` | Blake's pages (his text; the Scribe writes none of it) and the toys | `themes/`, `custom.scss`, `assets/js/`, `_includes/` | Visitors |
| `guides/` | One short user guide per tool (drafts); also shown in a pop-up from a tool's rail with `?embed=1` | `_includes/guide-embed.html` | Visitors, `tools/shared/src/guide-panel.js` |
| `themes/`, `custom.scss` | The only place colours and fonts are set; publishes figure roles as `--fig-*` and site roles as `--role-*`; the visitor's palette picker | nothing | every page and tool (as CSS) |
| `assets/` | `figtools.js` (numerics and plot style for the projects' OJS cells), toy code and styles, fonts, vendored WaveDrom and DigitalJS, the bug reporter | `--fig-*` properties, `tools/shared/src/` (tooltips, frame, select) | pages |
| `_includes/`, `_csl/` | Page fragments, the `{{< tool >}}` shortcode, the IEEE citation style | `assets/`, `tools/shared/`; MathJax from a CDN, pinned | pages |
| `embeds/` | Manifests of curated embeds, built after render | `tools/` module sources | pages, other sites |
| `scripts/` | Privacy scan, integrity hashes, embed builder, version stamp, colour and contrast checks, strings, browser checks, agent workflow | git, `_site/` | CI, Quarto post-render, the commit hook |
| `.github/workflows/publish.yml` | Test, build, privacy-scan and deploy on every push to `main` | all of the above | GitHub |
| `docs/`, `proposals/`, `decks/` | Documentation, agent handoffs, plans, Marp decks | nothing | people and agents |

### 2.2 Tool modules

| Module | One job | Tool dependencies (index.js only) |
|---|---|---|
| `tools/shared/` | What every tool shares: `src/tool.js` (mount interface), `tools.js` (tool registry), `roles.js`, `history.js` (undo), `openurl.js`, `manifest.js`, the SystemVerilog import job (`svjob.js`, `sv-worker.js`, `svinput*.js`), engine loader (`yowasp-*`), the editor core (`src/editor/`), the shell (`src/editor/shell/`, `shell.js`), tooltips (`tips.js`, `tips/`), guide pop-up (`guide-*.js`), the design-flow data contract (`src/design/`), the logic library glue (`src/logic/`), ZIP and project files, `frame.js`, `embed.js`, and **pinned copies** (`sim/`, `sv/`, `logic/model/`) | the pinned copies |
| `schematic-editor/` | Draw a circuit; export SVG and PNG; calculate levels with the simulator; import SystemVerilog; owns the pinned symbol pack | `shared` |
| `timing/` | Timing diagram as WaveDrom-format data: step editor, own SVG drawing | `shared`, `schematic-editor` |
| `fsm-editor/` | Draw a finite-state machine (a configuration of the shared editor core) | `shared` |
| `block-diagram/` | Block diagram editor | `shared` |
| `simulator/` | Run the circuit: terminal log, stimulus grid, transport controls | `shared` |
| `slides/` | Marp deck editor with vendored marp-core; figure blocks | `shared`, `schematic-editor`; `figure-editor` on demand (its Edit-figure drawer mounts the Workbench) |
| `requirements/` | Engineering requirements form tool and exports | `shared`, `logic/requirements` |
| `interface-definition/` | Interface form tool | `shared` |
| `doc-generator/` | Build a design document from an outline; compile to LaTeX | `shared`, `block-diagram`, `logic/requirements` |
| `md-to-latex/` | Convert a Markdown file to LaTeX with the Documentation Generator's converter | `shared`, `doc-generator` |
| `figure-editor/` | The composite (served as the **Workbench**, `tools/workbench/`): mounts the editors as tabs and injects slide, ZIP and LaTeX parts | `schematic-editor`, `timing`, `simulator`, `fsm-editor`; the other tabs load on first use (`modules.js`) |
| `logic/analyze/` | Circuit analyzer: verdict, truth tables, SOP/POS forms, check-my-answer | `shared` |
| `logic/truth-table/`, `kmap/`, `solver/`, `number-systems/` | One small logic tool each | `shared` |
| `logic/function-lab/` | One function shown four ways | `shared`, `analyze`, `kmap`, `solver`, `truth-table`, `schematic-editor` |
| `logic/adder-delay/`, `logic/setup-hold/` | Two calculators: carry-chain delay, and setup and hold slack | `shared` |
| `logic/requirements/` | DOM-free requirements model (no mount) | `shared` |
| `tools/specimen/`, `tools/workbench/`, `tools/timing-diagram/`, `tools/logic/adder-flagship/`, `tools/figure-editor-beta/` | Pages only (no `src/`): control catalogue, the Workbench page, the standalone Timing Diagram, a worked adder page, and a redirect | their modules |
| `tools/*/scripts/` | The only writers of the pinned copies and sample builders: `shared/scripts/copy-model.js`, `copy-yowasp.js`, `schematic-editor/scripts/copy-symbol-pack.js` | `circuit-model` git (read through `git show <tag>:<path>`) |

The dependency list is from a scan of the import lines on 2026-12-29; the
tools' READMEs hold each module's inputs and outputs.

## 3 Key classes and data structures

The code is mostly plain functions on plain data. The site's own code has only
three classes (`History`, `ExportError`, `EngineError`); the event bus is an
object returned by `emitter()`.

| Name | Where | Responsibility | Main members |
|---|---|---|---|
| **circuit document** | a JSON object of the `circuit` format; edited by `tools/schematic-editor/src/doc.js` | The figure: elements, wires, ports, labels, style, and `annotations` for the editor's own data. Every edit is a pure function: it takes a document and returns a new one. Wire corners, junctions and nets are derived, never stored | `newDoc`, `addElement`, `addWire`, `moveSelection`, `normalize`, `deriveNets`, `SCHEMA` (`circuit/0.3`), `SCHEMA_04` (`circuit/0.4`, adds `modules`) |
| `History` | `tools/shared/src/history.js` | Snapshot undo and redo: stores each earlier document as a JSON string, about 200 deep | `record(before)`, `undo(current)`, `redo(current)`, `canUndo`, `canRedo` |
| **symbol pack** | `loadPack` in `schematic-editor/src/pack.js`, data in `schematic-editor/symbol-pack/` | The only source of element drawings, pin data, roles and sizes; the editor has no drawing constants of its own (`checkTheme` refuses a pack that lacks them) | `loadPack(read)`, `parsePrivateTheme`, `symbolParts` |
| **drawing** | `drawing()` in `schematic-editor/src/export.js` | Turns a document into the scene (placements, polylines, joints, dots, labels, level tags). The canvas (`view.js`) and the SVG export both draw from it, so screen and file agree | `drawing`, `exportSvg`, `exportDocument`, `ExportError` |
| **block** | `schematic-editor/src/block.js`, `presets.js` | The built-in labelled box (rect, chevron, triangle, circle) that is not in the pack; presets only pre-fill its parameters | `blockGeometry`, `normalizeBlock`, `PRESETS` |
| **frames** | `schematic-editor/src/levelframes.js` | Named snapshots of logic levels on wires and elements (Frame 0, then one per timing step), stored in the figure's `groups` | `framesOf`, `captureFrame`, `applyFrame`, `setCalculatedFrames` |
| **scenario record** | `schematic-editor/src/scenario.js` | Hand-set levels on driven nets, kept as `scenario/0.2` fields (`initial`, `force`) so the simulator, not the editor, applies them | `setHandLevel`, `liveScenario`, `convertHandLevels` |
| **simulator adapter** | `schematic-editor/src/simlevels.js` | Builds the simulator's network from the document (nets joined by labels), runs `simulate`, returns levels per net and per timing step | `networkOf`, `resolveLogic`, `calculateSteps` |
| **timing source** | `timing/src/model.js` | The timing diagram as WaveDrom-format data (`{signal:[{name, wave, data, delay}], config}`) and every step-editor edit as a pure function | `addSignal`, `setCell`, `setClock`, `addEdge`, `setSteps` |
| `drawTiming` | `timing/src/draw.js` | WaveDrom source and a size in, vector SVG out. Size is a layout input: lines keep their weight | `drawTiming`, `lanesOf`, `stepsOf`, `parseEdge` |
| **slide** | `figure-editor/src/slide.js`, `frame.js` | A slide-size frame (16:9 or 4:3), header and footer bands, and regions that hold a schematic, a timing diagram or text | `defaultSlide`, `withLayout`, `slideSvg`, `regions` |
| **tool interface** | `tools/shared/src/tool.js` | The contract every tool's `index.js` offers (section 5). `emitter()` is the event bus; it refuses unknown event names | `EVENTS`, `FORMATS`, `emitter`, `unsupported` |
| **import job** | `tools/shared/src/svjob.js` | The page's side of SystemVerilog import: cap input at 200 KB, run the Worker, stop it after 20 s, report problems as `file:line:column construct: message` | `prepareFiles`, `runImport`, `formatProblem`, `candidateTops`, `endWarmWorker` |
| `EngineError`, **engine cache** | `tools/shared/src/yowasp-fetch.js`, `yowasp-cache.js` | Answers the Yosys bundle's five fixed file requests from pre-gzipped files, reports progress, and keeps the files in Cache Storage keyed by the MANIFEST hashes | `installYowaspFetch`, `createEngineCache` (`get`, `put`, `finish`) |
| **function / expression** | pinned `tools/shared/src/logic/model/logic/*.mjs` | The Boolean library (parse, truth table, Quine-McCluskey, K-map, rewrite laws, `toCircuit`). The logic tools only reshape its output | `parse`, `truthTable`, `minimize`, `kmap`, `simplify`, `toCircuit`, `compareFunctions` |
| **logic hand-off** | `tools/shared/src/logic/handoff.js` (and `tools/shared/src/handoff.js`) | Move a function between logic tools and into the Figure Editor | `circuitFor`, `solverHref`, `kmapHref`, `sendToFigureEditor` |
| **manifest** | `MANIFEST.json` in each pinned folder; `tools/shared/src/manifest.js` | Records tag, commit, size and SHA-256 of every copied file; `verifyManifest` reports a missing, resized or changed file | `verifyManifest(manifest, read)` |

## 4 Diagrams

The diagrams are Mermaid text. GitHub draws them; Quarto draws them from
`{mermaid}` blocks. They were checked with Mermaid 11 (see the Scribe notes in
`SCRIBE_TODO.md`).

### 4.1 Module dependencies

Arrows point from the importer to what it imports (static imports, tests
excluded). Dashed arrows are files copied by a script.

```mermaid
flowchart LR
  subgraph circuit_model["circuit-model repo (tagged)"]
    CM[("schemas, simulator,<br/>logic library, importer,<br/>symbol pack")]
  end
  subgraph site["this repository: tools/"]
    SH["shared/src<br/>tool.js, editor core, shell,<br/>svjob, design, logic glue"]
    PIN[["pinned copies<br/>shared/src/sim, sv, logic/model,<br/>schematic-editor/symbol-pack"]]
    SE[schematic-editor]
    TD[timing]
    SIM[simulator]
    FSM[fsm-editor]
    BD[block-diagram]
    SL[slides]
    IF[interface-definition]
    REQ[requirements]
    LR["logic/requirements"]
    DG[doc-generator]
    MD[md-to-latex]
    FL["logic/function-lab"]
    LT["logic/analyze, truth-table,<br/>kmap, solver, number-systems,<br/>adder-delay, setup-hold"]
    FE["figure-editor<br/>(Workbench)"]
  end
  CM -.->|"copy-model.js, copy-symbol-pack.js<br/>read git at a tag"| PIN
  SH --> PIN
  SE & TD & SIM & FSM & BD & SL & IF & REQ & DG & LT --> SH
  TD --> SE
  SL --> SE
  SL -.->|"on demand"| FE
  REQ --> LR
  DG --> BD & LR
  MD --> DG
  FL --> LT
  FL --> SE
  FE --> SE & TD & SIM & FSM
  FE -->|"import() on a tab's first use"| BD & SL & IF & REQ & DG & LT
```

`import()` loads a module when the line runs, not with the page. Since
2026-12-23 the Workbench uses it for every tab that is not a drawing editor,
so a failed import breaks only its own tab.

### 4.2 Data flow, source to output

One idea: every output is made from one circuit document (or one function),
and levels come from the simulator, not from the drawing code.

```mermaid
flowchart LR
  SVSRC["SystemVerilog text"] -->|"import (Worker)"| CIRC
  EXPR["Boolean expressions<br/>or truth table"] -->|"logic library toCircuit"| CIRC
  FILE["saved .json or exported .svg<br/>(circuit in metadata)"] -->|open| CIRC
  CIRC["circuit document<br/>(circuit/0.3 or 0.4)"]
  CIRC -->|"simlevels.js + simulate()"| LEV["levels per net<br/>and per step (frames)"]
  CIRC -->|"timing nodes.js"| TSRC["timing source<br/>(WaveDrom format)"]
  LEV -->|"steplevels / frames"| TSRC
  CIRC -->|"drawing()"| SVG["schematic SVG, PNG"]
  LEV -->|"level tags and colours"| SVG
  TSRC -->|"drawTiming()"| TSVG["timing SVG, PNG"]
  SVG --> SLIDE["slide SVG,<br/>ZIP, LaTeX table"]
  TSVG --> SLIDE
```

### 4.3 Sequence: importing SystemVerilog

The most involved process in the repository. The Worker is the safety
boundary: the pasted text is untrusted, slang is synchronous, so a long run is
stopped by terminating the Worker.

```mermaid
sequenceDiagram
  actor U as Person
  participant P as svpanel.js (page)
  participant J as svjob.js (page)
  participant W as sv-worker.js (Worker)
  participant I as importer: sv/index.mjs (pinned)
  participant Y as Yosys engine files (.gz)
  U->>P: paste or open .sv files, pick top module
  P->>J: prepareFiles(list)
  J-->>P: files, or an error (over 200 KB, empty)
  P->>J: runImport(files, {top}, {onProgress, onAsk, signal})
  J->>W: { id, files, top, synthesis, askFirst }
  W->>I: importSystemVerilog(files, {top, engines})
  Note over I: slang elaborates the design
  alt module has always_comb / always_ff / always_latch
    I->>W: needs synthesis
    W-->>J: event ask (bytes) when askFirst
    J-->>P: onAsk
    P-->>J: consent true or false
    J->>W: { id, consent }
    W->>Y: fetch .gz (or read Cache Storage)
    Y-->>W: engine files, progress events
    W->>I: Yosys result
  end
  I-->>W: { circuit, problems }
  W-->>J: { id, ok, result }
  J-->>P: circuit, or problems formatted file:line:column
  P->>U: confirm, then replace the figure (one Undo restores it)
  Note over J,W: 20 s run limit, stalled-download limit,<br/>on timeout the Worker is terminated
```

### 4.4 How a pinned copy gets into the repository

```mermaid
flowchart TD
  PINFILE["MODEL_PIN.json<br/>tag + commit"] --> COPY["copy-model.js"]
  CMGIT[("circuit-model git")] -->|"git show tag:path"| COPY
  COPY -->|"refuses if tag's commit<br/>differs from the pin"| FILES["copied files<br/>+ MANIFEST.json (SHA-256)"]
  FILES --> TEST{"manifests.test.js<br/>in CI"}
  PINFILE --> TEST
  TEST -->|"hash, size or tag differs"| FAIL["CI fails, nothing deploys"]
  TEST -->|"all match"| OK["deploy continues"]
```

## 5 The mount interface

Every module that has a `src/index.js` exports `meta` and
`mount(element, options)` (`tools/shared/src/tool.js`, interface version 1).
One module has no mount: `logic/requirements`, a data model with no page.
(`NO_MOUNT` in the boundary test still names `logic/number-systems` too, which
has had a mount since it became a Workbench tab.) `mount` returns the same shape:

- `load(format, text)` and `save(format)`, where `format` is one of `FORMATS`:
  `circuit`, `scenario`, `trace`, `function`, `fsm`, `wavedrom`,
  `block-diagram`. A format the tool does not handle **throws**; it is never
  ignored. `load` returns `{ shown: true }` or `{ shown: false, code, message,
  detail }` with a code from `CANNOT_SHOW`.
- `on(event, fn)` and `off`, with events `change`, `status`, `frame`, `levels`,
  `nodes`, `selection`. An unknown event name throws, so a typo fails loudly.
- `command(name, args)` and `commands()`, `panes()`, `destroy()`.
- `meta`: `{ id, name, interface: 1, reads, writes, options, cannotShow }`.
- Common options: `embedded`, `storage`, `theme`, `readonly`, `initial`,
  `features`, `links`. The page, not the tool, reads the address bar.

```js
export const INTERFACE = 1;
export const EVENTS = ["change", "status", "frame", "levels", "nodes", "selection"];
export const FORMATS = ["circuit", "scenario", "trace", "function", "fsm", "wavedrom", "block-diagram"];
export const COMMON_OPTIONS = ["embedded", "storage", "theme", "readonly", "initial", "features", "links"];
```

The Figure Editor does not subclass the others. It **injects** them: it passes a
`parts` object (slide, timing, ZIP, LaTeX table) into the Schematic Editor's
`mount`, so the Schematic Editor never imports the composite.

## 6 Design principles and how each is enforced

"Test" means a Deno test that runs in CI (`.github/workflows/publish.yml`) and
blocks the deploy. "Convention" means only people and review keep it true.

### 6.1 One source, many outputs; modules meet only through pinned formats

The site never imports `circuit-model` code. It keeps copies, written by one
script, from a git tag.

**How it is enforced**
- `tools/schematic-editor/MODEL_PIN.json` is the single place the model tags
  and commits are written. `copy-model.js` reads it and **refuses** a tag whose
  commit differs from the pin. *Mechanism: script.*
- Every pinned folder has a `MANIFEST.json` with the SHA-256 and size of each
  file. `tools/schematic-editor/test/manifests.test.js` recomputes them, checks
  that each manifest names the pinned tag and commit, and checks the Yosys
  engine files both as committed (`.gz`) and after gunzip. *Mechanism: test, in
  CI.*
- `.gitattributes` marks the folders `-text` or `eol=lf` so a Windows checkout
  cannot rewrite line endings and change a hash. *Mechanism: git attribute.*
- The files are read with `git show <tag>:<path>`, not from a working tree, so
  uncommitted work in `circuit-model` cannot leak in. *Mechanism: script.*
- **Only a convention:** nothing checks that code uses only fields the pinned
  schema defines, or that a tool's own saved JSON stays valid against it. The
  validator copy in `tools/shared/test/model/` is used by tests that write
  files, so some of this is covered case by case, not as a rule.

### 6.2 One tool, one job; tools connect through the mount interface

**How it is enforced**
- `tools/shared/test/boundary.test.js` finds every module (a folder under
  `tools/` or `tools/logic/` with a `src/` folder; **20 today**, listed in its
  first test so a new module fails until it is added) and scans every `.js` and
  `.mjs` file under each module's `src/`. It fails if one imports anything
  except its own folder, `tools/shared/`, or another module's `src/index.js`.
  `tools/shared/src` may import nothing outside `tools/shared/`. It also checks
  each `index.js` offers the mount interface (except the two modules listed in
  `NO_MOUNT`) and that the event bus refuses
  unknown events. *Mechanism: test, in CI (the "Shared tests" step).*
- **Not covered:** it scans `src/` only, so `tools/simulator/scripts/build-examples.js`
  importing `schematic-editor/src/pack.js` and `doc.js` goes unseen (REV1 E4).
  The test checks that `mount` exists, not that the returned object has every
  method.

### 6.3 Core code has no DOM

Most modules begin with "No DOM." and run unchanged under Deno.

**How it is enforced**
- The tests import these modules directly in Deno, where there is no
  `document`, so a DOM call on a tested path throws. *Mechanism: tests, in CI,
  partial.*
- **Convention:** the comment itself, and the rule that DOM code lives only in
  `app.js`, `view.js`, `mathjax.js` and the `*ui.js` files. Nothing lists the
  allowed files.

### 6.4 Edits are pure functions; undo is a snapshot

`doc.js` functions return a new document; `History` stores JSON snapshots.

**How it is enforced**
- `history.test.js` and `roundtrip.test.js` cover undo and save/load.
  *Mechanism: tests.*
- **Convention:** nothing freezes documents, so a new edit function that
  mutates its input would break undo and be found only if a test exercises it.

### 6.5 Colour and fonts by role, set only in `themes/`

**How it is enforced**
- `themes/` and `custom.scss` are the only files that name colours
  (CLAUDE.md). `theme.test.js` checks that the editor's drawing takes joint
  size, colours and label sizes from the pack (`checkTheme` refuses a pack
  without them), that a private theme accepts only `#RRGGBB` roles, and that the
  dark mapping produces no external references. `wavedrom-skin.test.js` checks
  that the WaveDrom skin names only the figure fonts. *Mechanism: tests.*
- `shared/src/roles.js` returns `undefined` when there is no page, so code
  cannot silently pick a colour. *Mechanism: code.*
- `scripts/colour-lint.js` counts colour literals in every tracked source file
  outside `themes/` and fails when a file holds more than
  `scripts/colour-allow.json` allows; the allowance may only go down.
  `scripts/contrast.js` checks text and control contrast in both themes and
  the three picker palettes. `no-google-fonts.test.js` keeps web-font services
  out. *Mechanism: scripts and tests, in CI.*
- **Convention:** no check looks for font names outside `themes/`. The site's
  SCSS rule (`$fig-*` only in `themes/okabe-ito/figures.scss`) is a CLAUDE.md
  rule only.

### 6.6 Static hosting; nothing stored about students; untrusted input is bounded

**How it is enforced**
- `scripts/privacy-scan.js` runs in CI after the render (tracked files and
  `_site/`) and in the commit hook `scripts/githooks/pre-commit` (staged
  files), once a clone turns the hook on. It fails on a tracked `*_CV_*.pdf`, phone
  numbers, GPAs, and email addresses that are not in
  `scripts/privacy-allow.json`. It prints the file and the kind of match, never
  the text. *Mechanism: script, in CI.* It cannot see student data of other
  shapes (names, ids): that is a rule, not a check.
- `?open=` accepts only same-origin files and same-origin `blob:` addresses
  (`shared/src/openurl.js`, `openurl.test.js`); `data-circuit` on a DigitalJS
  plate is same-site only. *Mechanism: code and tests.*
- SystemVerilog input is capped at 200 KB and 20 s, run in a Worker that is
  terminated on a timeout (`svjob.js`, `svjob.test.js`). WaveDrom source is read
  as data, never evaluated (`timing/src/wave.js`); circuit files are parsed as
  untrusted in `timing/src/nodes.js`. *Mechanism: code and tests.*

### 6.7 Third-party code is pinned and checked

**How it is enforced**
- `scripts/sri.js` runs after render (`project.post-render` in `_quarto.yml`)
  and adds `integrity` to each external `<script>` listed in
  `scripts/third-party.json`; in CI `sri.js --check` **fails** if any external
  script in `_site/` has no pinned hash. *Mechanism: script, in CI.*
- WaveDrom and DigitalJS are served from `assets/vendor/`; `selfhost.test.js`
  checks their bytes and licences. Fonts are self-hosted too. MathJax is the
  one library still loaded from a CDN. *Mechanism: test, in CI.*
- GitHub Actions are pinned to commit hashes; `.github/dependabot.yml` proposes
  updates. Quarto is pinned to 1.11.9 in the workflow. *Mechanism: pin.*
- The Yosys engine is pinned by npm integrity in `copy-yowasp.js` and checked by
  the manifest test. *Mechanism: script and test.*
- **Not covered:** scripts that code loads at run time (MathJax inside the
  editors) are not in `_site/` HTML, so `sri.js` does not see them. The MathJax
  address is written in `_quarto.yml`, `_includes/mathjax-config.html`,
  `scripts/third-party.json` and `tools/shared/src/mathjax.js`; a test in the
  shared suite checks the pin agrees.

### 6.8 Pre-launch access: public but unlisted

**How it is enforced**
- `index.qmd` is the landing page; every other page loads
  `_includes/noindex.html`. `tools/_metadata.yml`, `explorations/_metadata.yml`,
  `projects/_metadata.yml`, `toys/_metadata.yml`, `guides/_metadata.yml` and
  `docs/_metadata.yml` apply it to whole folders.
  `manifests.test.js` checks the tools' file and that the beta page does not
  override it. *Mechanism: test for `tools/` only.*
- **Convention:** the top-level pages (`about.qmd`, `explorations.qmd`,
  `projects.qmd`, `home.qmd`) carry the include in their own front matter, and
  nothing checks that a new page does.

### 6.9 Nothing deploys unless checks pass; drafts are invisible

**How it is enforced**
- The workflow has three jobs chained with `needs`: `test`, then `build`, then
  `deploy`. Permissions are empty by default and granted per job. *Mechanism:
  CI.*
- Drafts live in `docs/_drafts/`; Quarto never renders folders that begin with
  an underscore, and `draft-mode: gone` is a backstop. *Mechanism: Quarto
  behaviour, not a project test.*
- **What CI runs** (`.github/workflows/publish.yml`, checked 2026-12-29): the
  colour, font, strings, version-stamp and contrast checks; the `run.js` of 21
  tool suites; the script tests; then the render, the integrity check and the
  privacy scan on the tracked files and `_site/`. The full list is in
  [.github/README.md](../.github/README.md).
- **What CI does not run:** `tools/md-to-latex/test/run.js`,
  `tools/specimen/test/`, `tools/workbench/test/run.js`, `toys/test/`,
  `scripts/test/navbar-tools-owner.test.js`, the Playwright checks in
  `scripts/browser/`, and every `test/browser/` check. A failure in those
  blocks nothing.

### 6.10 Rules with no mechanism

These are stated in CLAUDE.md or VISION.md and nothing in the code checks them:
figures come from real data only; Blake's prose is not rewritten; no licence
notice anywhere; focus-area wording; language rules ("simply", "obviously");
employer-agnostic names in code; approval gates (drafts until Blake approves);
render cadence. The privacy scan catches phone numbers, GPAs and emails, not
institution names.

## 7 Extension points

One guide per extension point (VISION.md section 7), plus short pointers:

| To add or change | Read |
|---|---|
| A new tool under `tools/` | [HOW_TO_add_a_tool.md](HOW_TO_add_a_tool.md) |
| A newer circuit-model tag, or a symbol pack | [HOW_TO_update_a_pinned_copy.md](HOW_TO_update_a_pinned_copy.md) |
| A new page (landing, exploration, project) | [HOW_TO_add_a_page.md](HOW_TO_add_a_page.md) |
| An element in the Elements pane | add its line to `tools/schematic-editor/src/categories.js`; the element itself comes from the symbol pack, so see the pinned-copy guide. A type no section lists falls into "Other" |
| A block preset | add to `PRESETS` in `tools/schematic-editor/src/presets.js` (pre-filled parameters only) |
| A theme | `themes/<name>/light.scss` and `dark.scss`, selected in `_quarto.yml`; set only `$role-*`, never `$fig-*` |
| A documentation page | start from `docs/templates/`, put the draft in `docs/_drafts/` |

## 8 Known weaknesses: where the modularity leaks

For Blake. Each is a fact from the code or from the REV1 engineering review
(2026-12-17, `reviews/site/engineer.md`); none is hidden. Questions that need a
builder are in [SCRIBE_HANDOFF.md](SCRIBE_HANDOFF.md).

1. **CI skips a few suites.** `md-to-latex`, `specimen`, `workbench` and the
   toys have tests that the workflow never runs (section 6.9).
2. **`slides` and `figure-editor` import each other.** The Workbench mounts
   Slides as a tab, and Slides mounts the Workbench in its Edit-figure drawer.
   Both use `import()`, so loading works, but neither can be taken without the
   other.
3. **Two requirements models.** `tools/logic/requirements/src/model.js` (v1)
   and `tools/requirements/src/model.js` (v2) both export `VERSION` and
   `KINDS`; `requirements/src/core.js` imports the first.
4. **The boundary test scans `src/` only.** `simulator/scripts/build-examples.js`
   imports schematic-editor internals. `figure-editor` is a hub: its modules
   reach eleven other `index.js` files.
5. **Duplicated helpers.** A local ZIP writer (`figure-editor/src/zip.js`, a
   copy of `shared/src/zip-write.js`); three `texEscape`s with different
   character sets (`doc-generator/src/markdown.js`, `figure-editor/src/report.js`,
   `requirements/src/exports.js`); `latexTable` in `figure-editor/src/latex-table.js`
   and `shared/src/logic/`; the same session and storage-key pattern three times
   (`doc-generator`, `interface-definition`, `requirements` `state.js`; and
   `storageFor` in `figure-editor`, `simulator`, `slides`).
6. **Two registries and two hand-off modules.** `shared/src/tools.js` and
   `shared/src/design/nav.js` both export `toolHref` with different meaning;
   hand-off logic is split between `shared/src/handoff.js` and
   `shared/src/logic/handoff.js`. `functionOfLine` and `circuitFor` are used
   only by tests.
7. **Pins at two tags.** The editors' copies (`shared/src/sim/`, `shared/src/sv/`,
   `schematic-editor/symbol-pack/`) follow `MODEL_PIN.json` `tag`
   (`model-v0.19.0`); `shared/src/logic/model/` follows `logic_tag`
   (`model-v0.20.0`). A bug fixed upstream stays until each is re-pinned;
   nothing reports how far behind a pin is.
8. **Six tools read and write no shared format.** `interface-definition`,
   `requirements`, `doc-generator`, `md-to-latex`, `slides` and
   `number-systems` have empty `reads` and `writes`: a host can mount them but
   not pass them a design through `load` and `save`. The boundary test does not
   check the Number Systems mount, because `NO_MOUNT` still lists it.
9. **A pinned README is wrong.** `shared/src/sim/README.md`, a pinned copy,
   lists a `cli.mjs` the copy does not contain. It can only be fixed in
   `circuit-model`.
10. **Browser checks are outside CI.** `scripts/browser/` and the
    `test/browser/` checks need Chrome and are run by hand.
11. **The pre-launch rule for top-level pages depends on memory** (6.8): nothing
    checks that a new top-level page carries the `noindex` include.
12. **Unused code.** 15 exports had no importer at the REV1 review (appendix
    B), including one in the pinned `shared/src/sim/words.mjs`, which must be
    reported to `circuit-model`, not edited. Not recounted since.
