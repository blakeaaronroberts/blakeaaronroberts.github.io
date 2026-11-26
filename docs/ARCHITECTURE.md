---
title: "Architecture: site repository"
module: site
doc-type: explanation
updated: 2026-11-25
---

# Architecture: the site repository

Written for an engineer who did not build this. Everything below was checked
against the code on `main` (commit `fb9ae0b`, 2026-11-25). Where an older
document and the code disagreed, the code won.

## 1 Purpose and place in the suite

This repository is the suite's public home and the home of its **browser
tools**. It is a Quarto website, published to GitHub Pages, that holds Blake's
pages (landing, about, explorations, projects) and a folder of small
JavaScript tools (`tools/`): the Schematic Editor, the Timing Diagram, the
Figure Editor that combines them, and the logic tools (truth table, K-map,
Boolean solver, circuit analyser, number systems). It also holds the canonical
copy of [VISION.md](../VISION.md).

In the four layers of VISION.md section 4 this repository implements:

- **Layer 4, products:** every tool under `tools/`, each on its own page and
  (for the three editors) mountable inside another tool.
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
unless the row says otherwise.

| Module (path) | One job | Depends on | Used by |
|---|---|---|---|
| Site pages: `index.qmd`, `home.qmd`, `about.qmd`, `explorations/`, `projects/` | Blake's pages (his text; Scribe writes none of it) | `themes/`, `custom.scss`, `assets/js/figtools.js`, `_includes/` | Visitors |
| `themes/`, `custom.scss` | The only place colours and fonts are set; publishes figure roles as `--fig-*` CSS properties | nothing | every page and tool (as CSS) |
| `assets/js/figtools.js` | Numerics and plot styling for the project pages' OJS cells (`polyMul`, `roots`, `freqz`, `stepResponse`, `ellipK`, `lowpassOrders`, `palette`, `plotStyle` and others) | `--fig-*` properties | `projects/*/index.qmd` |
| `_includes/` | Page fragments: `noindex.html`, `captions.html`, `wavedrom.html`, `digitaljs.html` (third-party embeds) | CDN scripts pinned in `scripts/third-party.json` | pages |
| `tools/shared/src/` | What every tool shares: the mount interface and event bus (`tool.js`), figure-role colours (`roles.js`), the `?open=` address rule (`openurl.js`), the manifest check (`manifest.js`), the SystemVerilog import job and its Worker (`svjob.js`, `sv-worker.js`), the synthesis-engine loader and cache (`yowasp-fetch.js`, `yowasp-cache.js`) | the pinned copies below | the editors |
| `tools/shared/src/sim/` (**pinned copy**) | Four-valued logic simulator: `simulate(circuit, scenario, options)` returns a `trace` | nothing | Schematic Editor |
| `tools/shared/src/sv/` (**pinned copy**) | circuit-model's SystemVerilog importer (slang), its layout, the Boolean library parts it needs, and the Yosys engine files in `third_party/yowasp/` | nothing | `sv-worker.js` only |
| `tools/shared/test/model/` (**pinned copy**) | circuit-model's validator and JSON schemas, used by tests to check what the tools write | nothing | tests |
| `tools/schematic-editor/` | Draw a circuit; export SVG and PNG; calculate levels with the simulator; import SystemVerilog; first-run chooser and tour, toolbar and status-bar readouts (`bars.js`) | `shared/src` (`tool.js`, `openurl.js`, `sim/`, `svjob.js`), its own `symbol-pack/` (**pinned copy**) | `figure-editor`, `timing` (through `src/index.js` only) |
| `tools/timing/` | Timing diagram as WaveDrom-format data: step editor, own SVG drawing, calculate from a circuit's levels | `shared/src` (`tool.js`, `roles.js`), `schematic-editor/src/index.js` | `figure-editor`, the Timing Diagram page |
| `tools/figure-editor/` | The composite: Schematic Editor + Timing Diagram + slide frame, ZIP export, LaTeX truth table | `schematic-editor/src/index.js`, `timing/src/index.js` | its page; the logic tools open it by URL, not by import |
| `tools/timing-diagram/`, `tools/figure-editor-beta/` | Pages only: the standalone Timing Diagram, and a redirect to the Figure Editor | `timing/src`, the Figure Editor | visitors |
| `tools/logic/analyze/` | Circuit analyser: verdict, truth tables, SOP/POS forms, check-my-answer, exports. Holds the logic tools' pinned model copy in `model/` | `model/` (**pinned copy**), `common/` | other logic tools (`forms.js`, `export.js`) |
| `tools/logic/truth-table/`, `kmap/`, `solver/`, `number-systems/` | One small tool each | `analyze/model/`, `common/`; `kmap` also `truth-table/src/table.js`; `truth-table` also `analyze/src/export.js`, `forms.js` | their pages |
| `tools/logic/common/` | Hand-off between logic tools (`function` files, `?expr=` links, Send to Figure Editor) and small page helpers | `analyze/model/` | the logic tools |
| `scripts/` | `privacy-scan.js`, `sri.js` and `third-party.json`, `privacy-allow.json` | git, `_site/` | CI, Quarto post-render |
| `tools/shared/scripts/`, `tools/schematic-editor/scripts/` | The only writers of the pinned copies (`copy-model.js`, `copy-yowasp.js`, `copy-symbol-pack.js`); sample builders | `circuit-model` git (read through `git show <tag>:<path>`) | developers |
| `.github/workflows/publish.yml` | Test, build, privacy-scan and deploy on every push to `main` | all of the above | GitHub |
| `docs/`, `proposals/` | Documentation, agent handoffs, research memos and plans | nothing | people and agents |

## 3 Key classes and data structures

The code is mostly plain functions on plain data. The site's own code has only
three classes (`History`, `ExportError`, `EngineError`); the event bus is an
object returned by `emitter()`.

| Name | Where | Responsibility | Main members |
|---|---|---|---|
| **circuit document** | a JSON object of the `circuit` format; edited by `tools/schematic-editor/src/doc.js` | The figure: elements, wires, ports, labels, style, and `annotations` for the editor's own data. Every edit is a pure function: it takes a document and returns a new one. Wire corners, junctions and nets are derived, never stored | `newDoc`, `addElement`, `addWire`, `moveSelection`, `normalize`, `deriveNets`, `SCHEMA` (`circuit/0.3`), `SCHEMA_04` (`circuit/0.4`, adds `modules`) |
| `History` | `schematic-editor/src/history.js` | Snapshot undo and redo: stores each earlier document as a JSON string, about 200 deep | `record(before)`, `undo(current)`, `redo(current)`, `canUndo`, `canRedo` |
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
| **function / expression** | pinned `tools/logic/analyze/model/logic/*.mjs` | The Boolean library (parse, truth table, Quine-McCluskey, K-map, rewrite laws, `toCircuit`). The logic tools only reshape its output | `parse`, `truthTable`, `minimize`, `kmap`, `simplify`, `toCircuit`, `compareFunctions` |
| **logic hand-off** | `tools/logic/common/src/handoff.js` | Move a function between logic tools and into the Figure Editor | `circuitFor`, `solverHref`, `kmapHref`, `sendToFigureEditor` |
| **manifest** | `MANIFEST.json` in each pinned folder; `tools/shared/src/manifest.js` | Records tag, commit, size and SHA-256 of every copied file; `verifyManifest` reports a missing, resized or changed file | `verifyManifest(manifest, read)` |

## 4 Diagrams

The diagrams are Mermaid text. GitHub draws them; Quarto draws them from
`{mermaid}` blocks. They were checked with Mermaid 11 (see the Scribe notes in
`SCRIBE_TODO.md`).

### 4.1 Module dependencies

Arrows point from the importer to what it imports. Dashed arrows are not
imports: they are a link opened at run time, or a file copied by a script.

```mermaid
flowchart LR
  subgraph circuit_model["circuit-model repo (tagged)"]
    CM[("schemas, simulator,<br/>logic library, importer,<br/>symbol pack")]
  end
  subgraph site["this repository: tools/"]
    SH["shared/src<br/>tool.js, roles.js, openurl.js,<br/>svjob.js, sv-worker.js"]
    PIN[["pinned copies<br/>shared/src/sim, shared/src/sv,<br/>schematic-editor/symbol-pack,<br/>logic/analyze/model"]]
    SE[schematic-editor]
    TD[timing]
    FE[figure-editor]
    LC[logic/common]
    LA[logic/analyze]
    LT["logic/truth-table,<br/>kmap, solver"]
    NS[logic/number-systems]
  end
  CM -.->|"copy-model.js, copy-symbol-pack.js<br/>read git at a tag"| PIN
  SE --> SH
  SE --> PIN
  TD --> SH
  TD -->|index.js only| SE
  FE -->|index.js only| SE
  FE -->|index.js only| TD
  SH --> PIN
  LC --> LA
  LT --> LA
  LT --> LC
  NS --> LC
  LA --> PIN
  LC -.->|"?open=blob: address"| FE
```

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

Each of `schematic-editor`, `timing` and `figure-editor` has a `src/index.js`
that exports `mount(element, options)`. It returns the same shape
(`tools/shared/src/tool.js`):

- `load(format, data)` and `save(format)`, where `format` is one of the shared
  formats. A format the tool does not handle **throws**; it is never ignored.
  The Schematic Editor handles `circuit`; the Timing Diagram handles `wavedrom`.
- `on(event, fn)` and `off`, with events `change`, `status`, `frame`, `levels`,
  `nodes`, `selection`. An unknown event name throws, so a typo fails loudly.
- `command(name, args)` and `commands()`, `panes()`, `destroy()`.

The Figure Editor does not subclass the others. It **injects** them: it passes
a `parts` object (slide, timing, ZIP, LaTeX table) into the Schematic Editor's
`mount`, so the Schematic Editor never imports the composite.

The logic tools (`tools/logic/`) do not use this interface. They each export a
`mount(element)` from their `src/app.js` and talk to each other through URLs
and `function` files.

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
- `tools/figure-editor/test/boundary.test.js` scans every `src/*.js` of
  `schematic-editor`, `timing` and `figure-editor` and fails if one imports
  anything except its own `src/`, `tools/shared/src/`, or another tool's
  `src/index.js`. It also checks each `index.js` exports `mount` and that the
  event bus refuses unknown events. *Mechanism: test, in CI.*
- **Not covered:** the logic tools and `tools/shared/` are not in that test (see
  section 8). The test checks that `mount` exists, not that the returned object
  has every method. Only `src/*.js` files directly in `src/` are scanned.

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
- **Convention:** no check greps the rest of the code for hard-coded hex
  colours or font names. The site's SCSS rule (`$fig-*` only in
  `themes/okabe-ito/figures.scss`) is a CLAUDE.md rule only.

### 6.6 Static hosting; nothing stored about students; untrusted input is bounded

**How it is enforced**
- `scripts/privacy-scan.js` runs twice in CI (tracked files before the build,
  tracked files and `_site/` after). It fails on a tracked `*_CV_*.pdf`, phone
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
- GitHub Actions are pinned to commit hashes; `.github/dependabot.yml` proposes
  updates. Quarto is pinned to 1.11.9 in the workflow. *Mechanism: pin.*
- The Yosys engine is pinned by npm integrity in `copy-yowasp.js` and checked by
  the manifest test. *Mechanism: script and test.*
- **Not covered:** scripts that code loads at run time (MathJax inside the
  editors) are not in `_site/` HTML, so `sri.js` does not see them. The MathJax
  address and hash are written by hand in four places (see section 8).

### 6.8 Pre-launch access: public but unlisted

**How it is enforced**
- `index.qmd` is the landing page; every other page loads
  `_includes/noindex.html`. `tools/_metadata.yml`, `explorations/_metadata.yml`
  and `projects/_metadata.yml` apply it to whole folders.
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
- **What CI runs:** the Schematic Editor (332 tests), Timing (78) and Figure
  Editor (30) suites, the privacy scan, the site render, the integrity check.
  The logic tools' five suites (90 tests in all) are **not** run in CI.

### 6.10 Rules with no mechanism

These are stated in CLAUDE.md or VISION.md and nothing in the code checks them:
figures come from real data only; Blake's prose is not rewritten; no licence
notice anywhere; focus-area wording; language rules ("simply", "obviously");
employer-agnostic names in code; approval gates (drafts until Blake approves);
render cadence. The privacy scan catches phone numbers, GPAs and emails, not
institution names.

## 7 Extension points

There are no HOW_TO guides for the site's tool code yet (VISION.md section 7
asks for one per extension point). These are short ones written from the code:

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

For Blake. Each is a fact from the code; none is hidden. Questions that need a
builder are in [SCRIBE_HANDOFF.md](SCRIBE_HANDOFF.md) (H-S005 onward).

1. **Three copies of the simulator and two of the logic library, at two tags.**
   `tools/shared/src/sim/` and `tools/shared/src/sv/sim/` both hold
   `model-v0.14.0`; `tools/logic/analyze/model/sim/` holds `model-v0.10.0`. The
   same is true of `expr.mjs`, `function.mjs`, `qm.mjs` and `combinational.mjs`
   (`shared/src/sv/` at v0.14.0, `logic/analyze/model/` at v0.10.0). The tags
   differ on purpose (MODEL_PIN.json), but a bug fixed in one copy is not fixed
   in the others until each is re-pinned.
2. **The boundary test covers three of the ten code folders under `tools/`.**
   `boundary.test.js` lists `schematic-editor`, `timing` and `figure-editor`;
   `shared` and the six `logic/` folders are not checked. The logic tools
   import each other's internals: `kmap/src/app.js` imports
   `truth-table/src/table.js`; `truth-table` imports `analyze/src/export.js` and
   `analyze/src/forms.js`. Nothing checks that.
3. **CI skips the logic tools' tests** (five suites, 90 tests), and
   `tools/shared/` has no suite of its own (`svjob`, `yowasp-*` and `openurl`
   tests live in `schematic-editor/test/`).
4. **Timing reaches into the Schematic Editor's CSS and into a hard-coded tool
   list.** `tools/timing-diagram/index.qmd` and `tools/figure-editor/index.qmd`
   load `../schematic-editor/editor.css` (the timing shell reuses the editor's
   `fe-*` classes). `tools/timing/src/nav.js` holds the list of tools for every
   toolbar and lists only three, so it is a place a fourth editor must remember
   to edit, and the logic tools are not in it. It lives in `timing/`, though it
   belongs in `shared/`.
5. **Module-level mutable state in the editor.** `schematic-editor/src/app.js`
   assigns the parts a host lends (`PARTS`, slide and timing helpers) to
   module-scope variables. Two editors on one page would share them. Today each
   page mounts one.
6. **Two interfaces.** The three editors use the mount interface; the logic
   tools do not, so a composite cannot embed a logic tool the way it embeds the
   Timing Diagram. `FORMATS` in `tool.js` lists `scenario`, `trace` and
   `function`, but no tool implements them through `load`/`save` yet.
7. **Duplicated code.** `latexTable` exists three times
   (`figure-editor/src/latex-table.js`, `logic/truth-table/src/table.js`,
   `logic/analyze/src/export.js`). The MathJax URL and SHA-384 are written by
   hand in `_quarto.yml`, `scripts/third-party.json`,
   `tools/schematic-editor/src/mathjax.js`, `tools/logic/common/src/ui.js` and
   `tools/logic/analyze/src/app.js`; a comment says they match, no test does.
8. **Stale comments in the code (found while reading).**
   `schematic-editor/src/index.js` says the format is "circuit/0.2 text" (the
   editor writes `circuit/0.3` or `0.4`); `shared/src/sim/README.md`, a pinned
   copy, lists a `cli.mjs` the copy does not contain. The pinned copy cannot be
   fixed here; the first is a builder item.
9. **Pinned files carry text the site did not write.** They are checked only
   against their own hashes. The editors pin `model-v0.14.0` while
   circuit-model has tagged `model-v0.15.1`; that is a decision, not a fault,
   but nothing reports how far behind the pin is.
10. **Failing browser checks.** `tools/figure-editor/test/browser/check.js`
    had 8 scenarios failing on `main` when last checked (row T-fix in STEWARD_HANDOFF.md, now assigned to a site session). The
    browser checks are not in CI at all; they need headless Chrome.
11. **`THIRD_PARTY.md` is named but absent.** `scripts/third-party.json` tells
    maintainers to update it; the file does not exist (licences are in
    `DECISIONS.md`).
12. **The pre-launch rules for top-level pages depend on memory** (6.8).
