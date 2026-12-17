---
title: "Architecture of the suite: how the repositories, formats and tools fit together"
module: suite
doc-type: explanation
updated: 2026-12-16
draft: true
---

# Architecture of the suite

> **Draft for Blake's approval.** Nothing on this page is approved. It is
> written from [VISION.md](../VISION.md) and the three repository pages
> (`docs/ARCHITECTURE.md` here, in `circuit-model` and in `manimations`), and
> checked against the pin files in this repository on 2026-11-28. Where this
> page and a repository's own architecture page disagree, that page and the
> code win, and this page is wrong. The repository pages hold the detail; this
> one holds the picture that spans them.

## 1 What the suite is

One idea runs through the project: **a concept is described once and rendered
everywhere** (VISION.md section 1). A circuit, a scenario that drives it and a
simulator that runs it produce every output: a figure, a timing diagram, a
slide, an animation, an interactive. Because behaviour comes from one
simulator, no renderer invents its own.

Three repositories carry the work. They never import each other's code. They
meet only through **versioned file formats** and **release tags**.

## 2 The three repositories

| Repository | Role | Layer (VISION.md section 4) | Language | Visibility |
|---|---|---|---|---|
| `circuit-model` | The core model: formats, schemas, four-valued simulator, Boolean-function and state-machine libraries, importers and exporters, and the committed symbol pack | 2, with part of 1 (importers) | JavaScript, plus a Python twin of the validators and Boolean core | Private |
| `manimations` | The circuit toolbox: draws every element symbol with CircuiTikZ, animates with Manim, and **generates the symbol pack** | 3, with a slice of 1 (the symbol drawings are the source of every element's picture) | Python, LaTeX | Private |
| `blakeaaronroberts.github.io` | The Quarto site and the browser tools; holds the canonical `VISION.md` | 4, with browser-side parts of 3 (SVG, PNG, slide and ZIP export) | JavaScript, Quarto | Public |

A fourth repository, `reviews`, holds reviewer reports and no code. It is
private for good and is not read by any tool or by the docs viewer.

The rule that keeps this tidy is one-way dependency (VISION.md section 4): the
toolbox and the site depend on `circuit-model`, never the other way round, and
`circuit-model` never imports Manim or any drawing library.

## 3 The file formats: the contract between modules

These are the interfaces (VISION.md section 4). The schemas live in
`circuit-model/schema/`. A change to a schema needs a version change, which
`scripts/check_tag.py` in `circuit-model` enforces.

| Format | What it carries | Versions in `circuit-model/schema/` | Who writes it | Who reads it |
|---|---|---|---|---|
| `circuit` | Elements, pins, nets, wire routes, parameters, annotations, figure style | 0.2 to 0.4 (0.4 adds `modules` for hierarchy) | Schematic Editor; importers; the Boolean library's `toCircuit`; the FSM library | Simulator, exporters, every renderer |
| `scenario` | Inputs over time | 0.1, 0.2 (0.2 adds `initial` and `force`) | Schematic Editor (hand-set levels); SystemVerilog testbench import | Simulator |
| `trace` | Every net's value at every step | 0.1 | Simulator | Timing Diagram, frames (animation: the intended route, see section 5) |
| `function` | A Boolean function: truth table, expressions, variable names | 0.1 | Logic tools; `analyze/` | Logic tools, Figure Editor |
| `fsm` | A finite state machine | 0.1 | FSM library | Conversions to table, equations, circuit, scenario |
| Symbol pack | Each element as one SVG plus one JSON file of pins, grid and roles | schema 0.1; the pack itself is labelled `symbols/0.3` | `manimations` (`export_symbols.py`) | `circuit-model` (stores it), site editors (draw with it) |
| SystemVerilog | Source text in, source text out | the language itself | Exporter in `circuit-model` | Importer in `circuit-model` (slang for structure, Yosys for behaviour) |

The Schematic Editor reads `circuit/0.2`, `0.3` and `0.4` and writes `0.3` or
`0.4` (`MODEL_PIN.json`).

## 4 How the repositories connect

Modules never reach into another repository's working tree. Each link below is
a **tag** and a **script**.

```mermaid
flowchart LR
  subgraph tb["manimations (toolbox)"]
    EL["element .tex and .py<br/>registry.toml: draft or approved"]
    EXP["export_symbols.py"]
    ANI["Manim animations<br/>and exports"]
  end
  subgraph cm["circuit-model (core)"]
    PACK[("symbols/<br/>pack, tagged symbols-v…")]
    FMT[("schema/<br/>the formats")]
    SIM["sim/, logic/, fsm/,<br/>import/, export/, analyze/"]
  end
  subgraph site["site (public)"]
    PIN[["pinned copies<br/>MODEL_PIN.json + MANIFEST.json"]]
    TOOLS["tools/: Schematic Editor,<br/>Timing Diagram, Figure Editor,<br/>logic tools"]
  end
  EL --> EXP
  EXP -->|"files written to<br/>../circuit-model/symbols"| PACK
  FMT --- SIM
  PACK -->|"copy-symbol-pack.js<br/>git show symbols-v…:path"| PIN
  SIM -->|"copy-model.js<br/>git show model-v…:path"| PIN
  FMT -->|"copy-model.js"| PIN
  PIN --> TOOLS
  SIM -.->|"intended: trace drives a render"| ANI
```

Three things travel between repositories:

1. **The symbol pack goes from `manimations` to `circuit-model` to the site.**
   The exporter writes the pack into a sibling checkout (`../circuit-model/symbols`,
   a convention, not a checked path). `circuit-model` commits it and tags it
   `symbols-v…` (newest in the clone: `symbols-v0.3.0`). The site copies it
   into `tools/schematic-editor/symbol-pack/`, with a `MANIFEST.json` that
   names the tag and commit. The browser editors draw with it, so a symbol in
   the editor is the symbol the toolbox draws.
2. **The model goes from `circuit-model` to the site by copy.** The simulator,
   validator, schemas, SystemVerilog importer and Boolean library are copied
   from a `model-v…` tag by `copy-model.js`, which reads them with
   `git show <tag>:<path>` so uncommitted work cannot leak in. The one place
   the tags are written is `tools/schematic-editor/MODEL_PIN.json`.
3. **Traces go from the model to renderers.** A `trace` from the simulator
   drives the timing diagram and frames in the site. VISION.md intends the
   same `trace` to drive Manim renders, but that link is not built: today
   `manimations` has no simulator and no trace reader, and its animations use
   their own small `Signal` helper (`circuits.py`).

On 2026-12-16 the pins in the site (`tools/schematic-editor/MODEL_PIN.json`)
were: editors, simulator and SystemVerilog import `model-v0.19.0`; the logic
tools' model copy (`tools/shared/src/logic/model/`) `model-v0.20.0`; symbol
pack `symbols-v0.5.4`. How far a pin trails the newest tag is a decision, and
nothing reports it automatically.

## 5 How the pieces become one output

Every output comes from a `circuit` and, when it needs behaviour, a
`scenario`. The simulator is the only place behaviour lives.

```mermaid
flowchart LR
  SV["SystemVerilog design<br/>and testbench"] -->|import| C
  KC[".kicad_sch"] -->|import| C
  BE["Boolean expression<br/>or truth table"] -->|"toCircuit"| C
  DR["drawn in the<br/>Schematic Editor"] --> C
  C(["circuit"]) --> SIM["simulate"]
  S(["scenario"]) --> SIM
  SIM --> T(["trace"])
  C --> FIG["static figure: SVG, PNG, TeX"]
  T --> TD["timing diagram, frames"]
  C --> TD
  TD --> SL["slide, ZIP, LaTeX table"]
  FIG --> SL
  T -.->|"intended, not built"| AN["Manim animation"]
  C --> SVO["SystemVerilog module<br/>and testbench"]
```

The KiCad importer exists in `circuit-model`, but no site tool calls it yet
(batch F13 is open). The dotted arrow marks the one link in this picture that
VISION.md describes but no code implements.

## 6 The tools and how they connect

Each tool is small, has its own page and does one job (VISION.md sections 2
and 4). The site's `docs/ARCHITECTURE.md` holds the module map; the shape is:

- **Seventeen modules** (`tools/` and `tools/logic/`) share one **mount
  interface** (`tools/shared/src/tool.js`, interface 1): `mount(element,
  options)` returns `load`, `save`, `on`, `off`, `command`, `commands`, `panes`
  and `destroy`, and each `index.js` exports `meta` (what it reads and writes).
  A format a tool does not handle throws. Two modules have no mount yet
  (`logic/number-systems`, `logic/requirements`). The editors cover circuits
  (Schematic Editor, Timing Diagram, FSM Editor, Simulator), systems
  (Block Diagram, Requirements, Interface Definition, Documentation Generator),
  Slides, and the logic tools.
- The **Figure Editor** is the composite, served as the Workbench: it mounts
  the others as tabs and **injects** the slide, ZIP and LaTeX table parts into
  the Schematic Editor, so the Schematic Editor never imports the composite.
  A test (`tools/shared/test/boundary.test.js`) fails if a module imports
  another's internals. Logic tools also pass a `function` between them through
  `?expr=` links and `function` files, and send a result to the Figure Editor
  through a `?open=` address.
- **Everything runs in the browser.** There is no server, so nothing about a
  student is stored anywhere (VISION.md section 3). SystemVerilog import runs
  in a Web Worker with a 20-second limit; the Yosys engine is a large file
  fetched only after the person agrees, then cached in the browser.

The toolbox is the only place a symbol is drawn. The site's editors have no
drawing constants of their own and refuse a pack that lacks them.

## 7 Rules that hold across all three

Each is stated in VISION.md. The mechanism column says how it is kept true
today, taken from the repository pages.

| Rule | Mechanism |
|---|---|
| One source, many outputs | Behaviour only in `sim/`; drawing only from the symbol pack |
| Modules meet only through formats pinned by tag | `MODEL_PIN.json`, `MANIFEST.json` hashes recomputed by a test in CI; `check_tag.py` in `circuit-model` |
| Core never draws | Convention in `CLAUDE.md` and review; no import-direction check |
| Colour and fonts by role, in one settings file | `style.toml` in the toolbox; `themes/` on the site |
| Only approved symbols in public circuits | `registry.toml` status in the toolbox; hand-written lists on the consumer side |
| Everything is a draft until Blake approves | Registry status, front matter `draft: true`, and review stops in the handoff files |
| No student data; free and open-source tools only | No server; licences recorded in each repository's `DECISIONS.md` |

## 8 Where the seams leak

Collected from the three repository pages and the REV1 reviews (2026-12-17). Each is a fact from the code, not a
fault list. The repository pages say more.

1. **Pins can trail the model.** The site's pinned copies sit at two tags
   (`model-v0.19.0` for the editors, `model-v0.20.0` for the logic model); a
   fix upstream waits for a re-pin of each.
2. **The pack path is a convention.** The exporter writes to
   `../circuit-model/symbols`; nothing fails if the exporter and the consumer
   drift apart, and `manimations` has no schema check or release tag for the
   pack.
3. **Approval is partly a convention.** The pack in `circuit-model` holds
   approved and draft elements together; "approved only" is kept by hand-written
   lists on the consumer side, not by a check against each element's status.
4. **Pin geometry is copied by hand.** `circuit-model`'s default layout holds a
   literal table of pin tips copied from `symbols-v0.3.0`; no test compares it
   with the pack.
5. **Output depends on the poppler version.** The pack export differs between
   poppler releases, so a clean regeneration on another machine may not match
   the committed pack byte for byte (the `manimations` page, weakness 4).
6. **Interface coverage is not complete.** `logic/number-systems` and
   `logic/requirements` have no mount; CI runs 15 tool suites but not
   `doc-generator`, `logic/function-lab` or `logic/requirements`.
7. **A consumer's copy is not checked for completeness.** A copy can omit a
   file the module now needs, as happened once with `sim/flatten.mjs`.

## 9 Who does what

From VISION.md section 8.

| Role | Writes | Never touches |
|---|---|---|
| Blake | Decisions, approvals, his own page text | |
| Steward | `VISION.md`, `VISION_CHANGELOG.md`, `docs/STEWARD_HANDOFF.md`, `docs/handoff-archive.md`, memos in `proposals/` | Code |
| Builders (one per repository) | Code, README stubs, Status columns in the handoff | `VISION.md`, other docs |
| Scribe | READMEs, `docs/`, HOW_TO guides, `docs/SCRIBE_HANDOFF.md`, `docs/SCRIBE_TODO.md` | Code, config, `CLAUDE.md`, `VISION.md` |
| Reviewers | Reports in the private `reviews` repository | Everything else |

## 10 Where to read next

- This repository: `docs/ARCHITECTURE.md` (modules, classes, the mount
  interface, principles with how each is enforced), each tool's README, `docs/HOW_TO_add_a_tool.md`,
  `docs/HOW_TO_update_a_pinned_copy.md`.
- `circuit-model`: `docs/ARCHITECTURE.md` (formats, simulator, SystemVerilog
  import), `docs/HOW_TO_release.md`, `docs/HOW_TO_add_a_simulator_model.md`.
- `manimations`: `docs/ARCHITECTURE.md` (the hybrid split, creating one
  element), `HOW_TO_ADD_ELEMENT.md`, and the element reference pages.
- [VISION.md](../VISION.md): the charter, phases and open decisions.
