---
title: "Steward handoff: site"
repo: blakeaaronroberts.github.io
doc-type: handoff
updated: 2026-11-13
---

# Steward handoff: site

The single queue of approved work for builder agents in this repository.
The Steward writes it, and adds a batch only after Blake approves it. Blake
starts a batch by pointing a builder at it by name. VISION.md outranks this
file.

## Current state

Sync of 2026-12-02 (Pacific). Facts only; work lives in the batches below. Finished rows and Messages older than 2026-11-30 are in `docs/handoff-archive.md`.

- `main` is at `62eb290` (Toys: Still Point, Harmonic Loom, Orbit Loom, Conway). Workbench, the logic modules, F22.1 to F22.3 (SystemVerilog import, hierarchy, export) and W1 to W5 are merged and deployed. Pins: `symbols-v0.5.2`, `model-v0.15.2`.
- Not approved: all new on-screen strings since HF4, and slide layout names. Rows E1 (Waiting, `e1`, not merged), F22.1c, F22.4, T-fix and HF1 to HF3 may show a stale status: not reconciled with the code.
- Repository cleaned 2026-12-02: 115 merged local branches and 10 worktrees removed. Kept: `marp-m0` (MARP spike, `21f736b`), `u1-2-3-wip` (Blake's U1.2/U1.3 edits, not reviewed), `w5-wip`, `sliding-sections`, `copilot-wip`, `gh-pages`, and `archive/dirty-f22-1c-3-2026-12-02`. A Quarto process still holds the folder `blakeaaronroberts.github.io-conway`; delete it after stopping that preview.
- Blake's priorities (2026-12-02, from `UPDATE.md`): MARP live and a funding deck for the remote FPGA lab (meeting 2026-12-03, STSF project members); a working simulator with modern transport controls and a terminal output, through Harris and Harris chapter 5; Workbench stays one circuit and the Function analyzer is disabled for sequential circuits (or upgraded later); Schematic Editor connection and drag behaviour; timing diagram as WYSIWYG (E3); one design language (E2); photo off the title card everywhere.
- Roles audited 2026-12-02: skill cards in `docs/skills/`, reviewer and deck roles in `.claude/agents/`, weekly routine in `docs/WEEKLY.md`.
- Proposed rows M1, D1, SIM1, WB1, SE1, SE2, B1, N1, SV2, P1 come from Blake's `UPDATE.md` and await his approval and order. E1 to E3 stay queued.
- No builder batch is recorded as running.

## Messages

Two-way channel between the Steward and this repository's builder, so Blake does not have to relay. Newest on top. One line each: `YYYY-MM-DD HH:MM | from -> to | text`, at most three sentences; detail goes in the batch's Status column. The builder writes its reports here and commits only this file to `main`. The Steward writes replies and go-aheads here. Read this block at the start of a session and whenever Blake says "check messages". Nothing private goes in it. For another repository, write to the Steward, who forwards it.
2026-12-02 23:30 | builder (P1) -> Steward | P1 in review on `p1-photo` (1f92541, not merged): photo removed from the title block (index and home), photo CSS and grid column dropped, both jpg files deleted. Tests all pass, privacy scan clean, one render, no `headshot` in `_site`, light and dark screenshots of index and home look right. Left as is: proposals README asset row and `proposals/first-run-redesign/design/First Run v2.dc.html` still mention the file (not built). Decision: also strip those two proposal references?


2026-12-02 23:00 | builder (SIM1.3) -> Steward | SIM1.3 in review on `sim1-3` (52c256b, not merged): re-pinned to model-v0.16.0 and fixed the `outputs` call sites (`outputPins`, and `drivenWireIds`, which had Y, Q, Qn hard-coded). 13 named examples with scenarios in `tools/simulator/examples/` (picker, Workbench `?open=sim-examples/<id>`); the pane now prints which element types do not simulate. Tests: simulator 42, editor 406, figure-editor 49, shared 136, timing 78, logic and toys all pass; privacy and sri clean; one render; light and dark seen at 1280 px. Decision for Blake: the pack draws comparators as 4-bit by default but the model simulates them as 1-bit when `bits` is absent, so a hand-placed comparator silently simulates wrong; make circuit-model (or the pack) agree before CM2?

2026-12-02 22:00 | builder (SE1-SE3) -> Steward | SE1, SE2, SE3 in review on `se1-schematic` (5fb3949, 598fb98, 07e2cdf): touching ports, pins and wire ends connect and a four-way does not, accordion Elements pane, unmarked tags read as maths unless words, vertical mirror, symbol text upright. Tests: editor 425, all other suites pass; privacy scan and sri clean; one render; dark and light checked. Decision for Blake: a tag with no `$` is maths unless it holds a word of two letters (`Clk`, `Carry out` stay text; `A_0`, `Y` become italic maths); ok, or should every unmarked tag be maths?
2026-12-02 18:00 | builder (SIM1) -> Steward | SIM1.1 and SIM1.2 in review on `sim1-1` (035289f, 9b7a4f9, 1794426): `tools/simulator/` core (playback, log, scenario) plus the pane (transport, log, stimulus grid, breakpoints), standalone at `tools/simulator/` (unlisted, noindex, no search) and as a Workbench "Simulator" section. Tests: simulator 25 new, and editor 401, figure-editor 49, shared 136, timing 78 all pass; privacy scan and sri clean; one full render; light and dark checked at 1280 and 375 px (live browser, not saved images). Decision for Blake: approve the strings and the look (listed in the Status cell), and say whether initial state and forces in the grid are wanted before SIM1.3.
2026-12-02 15:00 | builder (SIM1) -> Steward | SIM1 plan in review: `sim1-plan` 3f0f595, `proposals/sim1-simulator-plan.md` (no code). Only 17 of 170 pack types simulate; every `bits=N` block needs a word model in circuit-model, so SIM1.1/1.2 (pane, log, transport, stimuli) ship first on today's engine, then CM1-CM3 batches and re-pins. Note: `format.mjs` prints JSON, not a terminal log, and is not in the pin. Decisions for Blake: (1) word model = per-bit signals `net.0..N` (keeps trace/0.1) vs vector levels (trace/0.2); (2) dispatch circuit-model CM1-CM3; (3) confirm Ch. 2-5 example list vs his edition (unconfirmed); (4) ship SIM1.1+1.2 first on the 17 working types; (5) log format.
2026-12-02 12:00 | builder (M1) -> Steward | M1 in review on `m1-marp` (79cb54d): Slides page with slide-fit preview, text and image entry, Present, HTML download, print to PDF, a 14-slide test deck; checks, privacy scan and sri pass, one render and light/dark screenshots done. Decision for Blake: marp is vendored (committed bundle, hash in MANIFEST), not a CDN, so there is no SRI; ok?
2026-12-01 07:21 | builder (TOYS) -> Steward | Deployed 4dfe888 to main; Pages run 46677708994 succeeded. Orbit Loom now fills the viewport under the navbar with an overlay panel; Harmonic Loom adds an audio sequencer, filter response and FFT winding. Quarto render, desktop/mobile browser checks and privacy scan passed.
2026-12-01 07:01 | builder (TOYS) -> Steward | Started Blake's follow-up: make Orbit Loom full-screen with overlaid controls, then add a small sequenced audio synth with filter and Fourier visualizations.
2026-12-01 01:29 | builder (TOYS) -> Steward | Deployed `e2abcb5` to `main`; Pages run `46616507340` succeeded. Added the Toys hub and Orbit Loom, moved Conway and its session history under `toys/`, verified mobile and desktop behavior, and confirmed all four pages return HTTP 200 with `noindex`.
2026-12-01 01:12 | builder (TOYS) -> Steward | Started Blake's follow-up Toys request on branch `toys-orbit-loom`: make Conway and its history subpages under a Toys hub, add Orbit Loom, and deploy without review.
2026-11-30 23:48 | builder (TOYS) -> Steward | Deployed commit `8911b30` to `main`; Pages run `46601051597` passed and `/simulation-history.html` responds HTTP 200.
2026-11-30 23:41 | builder (TOYS) -> Steward | Final scan found no email or phone data in changed files; the two phone-pattern hits in rendered `explorations/kmaps/index.html` are the same DOI link in its href and text (host `doi.org`), not contact information.
2026-11-30 23:37 | builder (TOYS) -> Steward | Contact-pattern scan found no matches in changed files, but found two phone-like matches in rendered `index.html` (unadjudicated and not changed by this batch); no commit or deployment, stopping at review.
2026-11-30 23:37 | builder (TOYS) -> Steward | Full Quarto render and mobile/browser flow checks pass; session history is isolated per tab, with page open/reset/randomize/grid-size/density reinitialization as run boundaries and pause/resume/settings adjustments within a run. Stopping at the review point; no commit or deployment.
2026-11-30 23:21 | builder (TOYS) -> Steward | Started TOYS on branch `toys-mobile-history` from `main` at `18c0a9e`; implementing mobile controls and session-scoped run history, with a review stop before merge.
2026-11-30 | Steward -> builder (TOYS) | Blake approved the TOYS batch (side project); scope and limits are in its row under Batches. `main` is at `93a1e09` after today's mirror, label and pane hot fixes, so pull first.
## How builders use this file

- Do only the batch Blake names, in step order, and stop at every review stop.
- Where a step says "Scribe item H-…", follow that prompt in
  `docs/SCRIBE_HANDOFF.md` exactly. Any **amendment** written under the step
  here takes precedence over the Scribe's text.
- When a step is finished, set its Status (Open, In progress, Done, Blocked,
  Waiting) and add a one-line note: the commit SHA, or why it was kept or
  blocked. Change nothing else in this file, and never delete rows.
- If a doc no longer matches the code, add a line under "Notes for the Scribe"
  at the bottom. Don't edit the doc yourself; the Scribe owns docs.
- Every push in this repo still gets the privacy scan (CLAUDE.md, Privacy).

## Batches

**Order of work (Blake, 2026-11-19).** R1.1 to R1.5 are merged. **F28 and F29 are done; F24 is done and F25 is mostly done (2026-11-24). Now F22.0 (SystemVerilog plan, Blake's priority), then the rest of F25, then F23.1 (FSM plan, C15 is tagged), then F27 (figure fixes), then F20, T2.3, F21.2 to F21.3, then F9 and F11 (simulator tag exists), then F8. F13 follows circuit-model C8; F22 follows C11 (engine memo); F23 follows circuit-model C15 and the R1 merge. F26 runs before launch. A second site session may work L1, then L5 (after circuit-model C17), then L2, then L3, inside `tools/logic/` and `tools/equations/` only. Archived batches: `docs/handoff-archive.md`.

| Batch | Intent | Status | Approved by Blake |
|---|---|---|---|
| M1 | MARP live: promote the `marp-m0` spike to a Tools page "Slides": Markdown editor beside a live preview, text and image entry, the current SVG and PNG single-figure outputs kept, HTML download and print to PDF, a Marp theme from `themes/` roles. Card: `docs/skills/marp-slides.md`. Top priority, needed first for D1 (Blake, 2026-12-02) | Merged and deployed (01ff5b5), unlisted draft; strings unapproved; 375 px and post-nav screenshots not checked | 2026-12-02 |
| D1 | Deck for the remote FPGA lab funding meeting (2026-12-03, STSF project members): the lab and its uses (digital logic, high-performance computer architecture, AI/ML acceleration, full RTL in matrix configuration), our tools that apply (simulator, autograder, live FPGA feed, FPGA oscilloscope against simulation; mockups labelled), and the case: pedagogy, cost to students and school, infrastructure, less live-verification load. Built in MARP by the `deck` role; costs, options and plan are `[TO FILL]` placeholders with sources, and a reading list for Blake. Waits for M1 | Draft merged (01ff5b5): 17 slides, many [TO FILL]; waits for Blake's facts | 2026-12-02 |
| SIM1 | Simulator: everything in the combinational, sequential, arithmetic and selection groups simulates (Harris and Harris through chapter 5); a simulator output separate from the timing diagram, with terminal log and modern transport controls (run, pause, step, step back, reset, speed, run to time). Plan first. Timing export is a stretch. Card: `docs/skills/simulator.md` | Plan merged (`proposals/sim1-simulator-plan.md`). Blake (2026-12-02): per-bit signals for now; UI first (SIM1.1, SIM1.2 on the 17 types that simulate); log is text plus a copyable scenario-and-trace pair; circuit-model CM1 to CM3 follow in order. Chapter 2 to 5 example list still unconfirmed. **SIM1.1 and SIM1.2 in review: branch `sim1-1`, commits 035289f, 9b7a4f9, 1794426 (not merged).** Core, DOM-free, in `tools/simulator/src/`: `playback.js` (cursor over instants; step, back, reset, seek, run to t, step by scenario step, breakpoints on a net and level or any change; step back undoes recorded changes, no re-simulation), `log.js` (terminal lines `t=40  U3.Q  0 -> 1`, step headers, `warning:` and `note:` lines, filter, bug report = scenario and trace as JSON, circuit optional), `scenario.js` (grid model, edits, clock/hold/count generators, fit to circuit, run). Elements with no model get `note: <id> (<type>) has no simulation model; nothing drives its outputs.` from `describe()`. Pane: `pane.js`, `index.js` (meta + mount, interface 1; reads circuit, scenario; writes scenario, trace), `simulator.css` (roles only). Page `tools/simulator/index.qmd` (examples from the pinned model); Workbench section between Timing Diagram and Function (`figure-editor/src/{index,menus}.js`, `schematic-editor/src/app.js` and `editor.css`, `workbench/index.qmd`); the pane gets the one circuit through `load("circuit", ...)` after each edit. CI step added to `publish.yml`; `shared/test/boundary.test.js` lists the new module folder. Tests: `quarto run tools/simulator/test/run.js` (25), plus editor, figure-editor, shared, timing suites pass. Not done: initial state and forces in the grid header, poking an input to append a step, scenario `circuit` path is the circuit id; the stored scenario is keyed by circuit id; `docs/skills/checks.md` still needs the simulator test line (Scribe; I may not edit it). Unapproved strings: Run, Pause, Step, Back, Reset, Speed (1 per s, 2 per s, 5 per s, 10 per s, 50 per s), Go to t, Go, Unit delays, Filter, Show element outputs, Copy log, Copy report, Save log, Include circuit in report, Stimulus, Fill, with, period, Apply, Clock, Hold 0/1/X/Z, Open scenario, Save scenario, Circuit..., Open circuit, Breakpoints, Break on, any change, Set, None set., No circuit loaded., The circuit has no input ports., Before the run. Press Step or Run., Copied., Could not copy. Select the log and copy it by hand., End of the run., Log, Label, Dur, #, Simulator (section bar and page title), the Workbench Simulator section menu (Copy log, Save log, Copy report, Save scenario), and status lines (`t=2   step 2 of 4   instant 3 of 7`, `Stopped at breakpoint: Q = 0, t=2.`, `Cannot simulate: <engine reason>`). **SIM1.3 in review: branch `sim1-3` (worktree `C:\Users\blake\site-sim13`), commit 52c256b, not merged.** Pin `model-v0.16.0` (077711a) in `MODEL_PIN.json`; `copy-model.js` rewrote `src/sim`, `src/sv`, `test/model` (logic tools stay on v0.10.0). Call sites: `simlevels.js` and `scenario.js` use `outputPins`; `drivenWireIds` now counts every model output pin (it was hard-coded Y, Q, Qn). 13 examples in `tools/simulator/examples/` (XNOR equality check, half adder, 2:1 multiplexer, 4:1 multiplexer with enable, 2-to-4 decoder with enable, tristate buffer, 2:1 multiplexer from tristate buffers, 1-bit equality and magnitude comparators, D latch, SR latch from NAND gates, D flip-flop, full adder from gates), each with a scenario; built by `scripts/build-examples.js` with the editor's own edit functions. Standalone page picker loads circuit and scenario; "Open in the Workbench" opens `workbench/?open=sim-examples/<id>`; the pane prints a coverage line (`Every element in this circuit simulates.` or `Not simulated: adder (1), register (2). Nothing drives their outputs.`). Pane layout changed from grid to flex column so the extra row cannot overlap. Tests: simulator 42, editor 406 (new `outputpins.test.js`), figure-editor 49, shared 136, timing 78, logic 39/17/25/10/19, toys 22; privacy and sri clean; one render; light and dark checked at 1280 px. New unapproved strings: "Open in the Workbench", the two coverage lines. Noted: the pack's default `bits` for comparators is 4 but the model's is 1 (examples set `bits: 1`); mux4's S0 wire trips the editor lint ("runs through", pack bbox). Not done: the Workbench opens the circuit but not the example's scenario; the card `docs/skills/simulator.md` still says v0.15.2 (Scribe).
 | 2026-12-02 (SIM1.3 in review) |
| WB1 | Workbench: Function analyzer disabled with a plain message for non-combinational circuits (sequential analysis is a later batch); Function and Circuit Analyzer sections stay instances of the one module; all entries populate each other through the one circuit (SystemVerilog, schematic, function, truth table); American spelling "Analyzer" everywhere | Proposed | |
| SE1 | Schematic Editor connections: ports, element pins and wire ends connect when they touch; wires follow when a port or element is moved; a four-way crossing does not connect | In review on `se1-schematic` (5fb3949). `src/connect.js`: a wire free end on a pin, port or junction is anchored (follows when it moves); on another wire's run it taps it (T junction); a tap that makes a four-way is created unconnected (solder-dot state), so a crossing does not join by itself. A port or element placed or moved with a pin on a wire run is tapped onto it (editor data `port_taps`, new `pin_taps`, no format change); moved off, released. Wired into place, port, wire, move, arrow keys, rotate, mirror, paste, wire-end drag; each is one Undo step. Pin-to-pin and pin-to-port at one point were already one net; same-name ports unchanged. Tests first for each rule (connect.test.js). Not done: free end to free end is connected but not anchored; paste of pin taps. | 2026-12-02 |
| SE2 | Elements pane: sections closed by default, opening one closes the others (absorbs the pane part of E1); tags read as LaTeX without typed `$` | In review on `se1-schematic` (598fb98). Elements sections all closed by default and an accordion (native `name` group plus `toggled` and `openSection` in categories.js; those helper tests were written alongside, not before). Label rule for text with no `$` (labels.js `readsAsMaths`, test failed first): it is TeX maths unless it has `%`, `&`, `#` or `~`, an unbalanced brace, a trailing `_`, `^` or `\`, is a plain number, or holds a word (two letters in a row once TeX commands and braced groups are removed). So `A_0`, `C_{out}`, `\overline{A}`, `A+B`, `Y` are maths; `Clk`, `Carry out`, `bit_0_fa`, `4-bit adder` stay upright words. Typed `$...$` unchanged. New on-screen strings: none. | 2026-12-02 |
| SE3 | Schematic Editor: a vertical mirror option next to the horizontal one; element labels always stay upright (never rotated or mirrored) when the symbol is rotated or mirrored. Added at Blake's request 2026-12-02 | In review on `se1-schematic` (07e2cdf). Vertical mirror needs no format change: it toggles `mirror` and sets rotation to 180 minus r, the same fields the horizontal one uses (tests: every pose, double flip, save and open). Button "Mirror vertically", key V, Keys row. Text drawn inside symbols (D, Q, CLK, mux digits) is counter-turned about each run's centre in a derived copy of the symbol (`src/upright.js`, `pack.drawStem`), so it stays upright in canvas and SVG/PNG export; the editor's own labels, block titles and pin labels were already upright and are tested in all eight poses. New on-screen strings (unapproved): "Mirror vertically", "Mirrored vertically.", Keys row "Mirror the selected parts top to bottom (the same elements)"; the M row now says "left to right". Checks: editor 425, timing 78, figure-editor 49, shared 136, logic 39/17/25/10/19, toys 22; privacy scan and sri clean; one `quarto render`; dark and light browser checks of connections, mirrors and upright text done (screenshots not saved to the repo). Elements the pack does not mark mirrorable (flip-flops) are still refused. | 2026-12-02 |
| B1 | Boolean solver output: canonical form to minimal form, shown step by step, under the K-map and in the Function analyzer for each form | Proposed | |
| N1 | Number systems: redesign interface and output; worked, pedagogical steps a student would write, guided by course resources | Proposed | |
| SV2 | SystemVerilog editor looks like an IDE: syntax colouring, line numbers, alternating line shading; suggested further aids listed for Blake | Proposed | |
| P1 | Remove Blake's photo from every page for now (title card and any other place) | In review on `p1-photo` (1f92541). Title block photo cell, its CSS and `images/headshot.jpg` removed (also the proposals copy); no `headshot` in `_site`. | 2026-12-02 |
| E1 | Element menu (Elements pane of the Schematic and Figure Editors): drop the small square image tiles; show the elements themselves, drawn at pane size from the symbol pack, in a sleek, calm list or grid. Top priority (Blake, 2026-12-02). Builder prompt: Sonnet, medium effort. Absorbs the pane part of F21 | Waiting: 801a790, CSS-only restyle; tests and render not run (no quarto here) | 2026-12-02 |
| E2 | One design language across all tools and toys: shared panels, controls, spacing, type and icons in `tools/shared/` and `themes/`; Toys and every tool use it. Queued after E1 (Blake, 2026-12-02) | Open | 2026-12-02 |
| E3 | Timing Diagram: hard to work with. Redesign as a WYSIWYG diagram maker (edit directly on the drawn diagram: drag edges, click to set levels, type names in place) instead of form-driven editing. Needs a short design plan and Blake's approval before building. Queued (Blake, 2026-12-02) | Open | 2026-12-02 |
| F4 | Figure editor options before launch: grid, whole-figure line weight (thin, regular, bold) and a dark theme, saved with the figure | Open | 2026-11-13 |
| F8 | Figure editor: box select, copy and paste, align and distribute, label editing, shortcuts | Open | 2026-11-13 |
| F10 | Figure editor: slide frame for arranging the schematic and timing diagram | Open | 2026-11-13 |
| F9 | Figure editor: play a scenario, timing diagram linked to the wires | Open | 2026-11-13 |
| F11 | Figure editor: animated SVG, animated PNG and per-transition exports | Open | 2026-11-13 |
| F13 | Figure editor: KiCad import | Open | 2026-11-13 |
| F14 | Promote the beta editor to stable | In progress | 2026-11-13 |
| T2 | Timing tool: transition timing, arrows between transitions, per-transition exports | Open | 2026-11-13 |
| F18 | One stable Figure Editor with a minimisable Timing pane | Open | 2026-11-14 |
| F19 | Slide export: sizes, regions, layouts, parts and whole | Open | 2026-11-14 |
| F20 | Frames: frame window or playhead, per-frame export | Open | 2026-11-14 |
| F21 | N-input and N-output variants and a calmer Elements pane | Open | 2026-11-14 |
| F22 | SystemVerilog in the Figure Editor (blocked on C11; import runs in the browser only if the C11.0 spike passes, otherwise the editor loads the importer's JSON) | Open | 2026-11-14 |
| L1 | Logic mini-tools: truth table, K-map, SOP and POS, Boolean solver | Draft, merged for review | 2026-11-14 |
| L5 | Circuit analyser: from a drawn circuit (later also SystemVerilog) say whether it is fully combinational and, if so, show truth table, minterms and maxterms, SOP, POS, minimal forms and LaTeX (Blake's request, 2026-11-23; modelled on his ModelSim `module_generic.do`) | Draft, merged for review | 2026-11-23 |
| L2 | Converters from chapters 1 to 5 | Open | 2026-11-14 |
| L3 | Equation library, core 100 to 300 level | Open | 2026-11-14 |
| U1 | First run: a quieter pre-launch page, a release home where Projects, Explorations and Tools sit side by side, and a Figure Editor that asks how to start and shows a short tour | Open | 2026-11-24 |
| F30 | Small logo for browser tabs (favicon), light and dark; the design is shown to Blake before it goes live. Soon (Blake, 2026-11-28) | Open | 2026-11-28 |
| F24 | Editor uses scenario `initial` and `force` (circuit-model C14) instead of its own hand-set Frame 0 values | Open | 2026-11-19 |
| F25 | Hardening and records from the 2026-11-20 reviews: CI gates, privacy scan, integrity hashes, housekeeping, licence table | Open | 2026-11-20 |
| F26 | Self-host fonts, MathJax, WaveDrom and DigitalJS (before launch) | Open (before launch) | 2026-11-20 |
| F27 | Figure fixes from the Aesthetic review: K-map page, DigitalJS plate, editor demo | Open | 2026-11-20 |
| F23 | FSM tool: state diagram, transition table and equations kept in sync (waits for circuit-model C15) | Open | 2026-11-19 |
| R1 | Reconcile the Copilot beta into modular tools: Schematic Editor (drawing pane) and Figure Editor (composite), one copy of the code, simulator from circuit-model | Open | 2026-11-19 |

---

### S4: commit identity

All steps finished; the batch is in `docs/handoff-archive.md`.

### F4: figure editor options before launch (grid, line weight, dark theme)

**Why now.** Blake wants these in the editor before it goes live (2026-11-13).
They build on the `figure-editor` branch, after F3.

**Blake's decisions (2026-11-13).**
- **Grid option.** Show or hide the grid dots, and snap on or off. The grid
  is a view setting kept in the browser, never in the saved file and never in
  an export. Dot spacing and colour come from the pack's `theme.json`.
- **Line weight.** Three presets: thin, regular (the default) and bold. One
  choice for the whole figure, never per element. The editor does **not**
  scale strokes itself, because that leaves gaps and notches at joints. It
  loads the matching pack (`symbols`, `symbols-thin`, `symbols-bold` in
  `circuit-model`), whose files the toolbox drew at that weight. Wires and
  junction dots take their widths from that pack's `theme.json`.
- **Theme.** `default` (Okabe-Ito on light) and `dark`. Each symbol colour is
  marked with a `data-role` attribute; the editor recolours by role from the
  chosen theme (`theme.json`, or `theme-dark.json` beside it). The VISION.md line for
  the dark theme was approved by Blake on 2026-11-13.
- The figure's weight and theme are saved in the figure's optional `style`
  block (batch C4 in `circuit-model`), so a reload looks the same. Private
  themes are never named in a saved figure.
- A private theme loaded from a local file keeps working.

**Prerequisites.** F3 is done, and `circuit-model` has tag `symbols-v0.3.0`
(toolbox batch E0.3 and `circuit-model` batch C4). Do not start before then.

| Step | What | Source | Status | Note |
|---|---|---|---|---|
| F4.1 | Grid option: show or hide, snap on or off, as a view setting kept in the browser. Exports never contain the grid | Steward, approved by Blake 2026-11-13 | Open | |
| F4.2 | Weights: extend the copy script to pin all three packs from the tag, with a manifest and hashes for each; a weight selector that loads the matching pack. Check that every element has the same pin positions in all three packs, and stop if not | Steward, approved by Blake 2026-11-13 | Open | |
| F4.3 | Theme: recolour symbols by `data-role` from the chosen theme; theme selector; canvas background; wire level colours in each theme; the export uses the chosen weight and theme. No hard-coded colour in the editor | Steward, approved by Blake 2026-11-13 | Open | VISION.md line approved by Blake 2026-11-13 |
| F4.4 | Save and load the `style` block (weight and theme); validate against `circuit.schema.json`; load figures without one as regular and default | Steward, approved by Blake 2026-11-13 | Open | |
| F4.5 | Tests and checks: Deno tests for the style round trip, recolouring and pack switching; a sample figure exported at thin, regular and bold and in dark; the 4x zoom check on a joint, a corner and a four-way junction at every weight and in dark; privacy scan | Steward, approved by Blake 2026-11-13 | Open | |

**Scope limits.** No change in `manimations` or `circuit-model`. No per-element
weights. No new dependency without asking.

**Mandatory.** Draw only from the packs. Exported SVG has no external
references, fonts or CSS variables. Keep the F2 and F3 tests passing.

**Review stop.** Show Blake the sample at all three weights and in dark, plus
a screenshot with the grid on and off, then wait. Going live (merging into
`main`) is Blake's separate decision.

---

### F8: editing tools

**Why now.** Faster figure building (Blake, 2026-11-13). Waits until F5 ships.

**Blake's decisions.** Box select; copy, paste and duplicate; align and
distribute; in-place label editing (including LaTeX); keyboard shortcuts
(Delete, rotate, undo, copy and paste, arrow-key nudge) with a cheat sheet.
If budget runs out, drop in this order: align, label editing, the rest.

| Step | What | Source | Status | Note |
|---|---|---|---|---|
| F8.1 | Box select and move | Steward, approved by Blake 2026-11-13 | Open | |
| F8.2 | Copy, paste, duplicate and shortcuts | Steward, approved by Blake 2026-11-13 | Open | |
| F8.3 | Label editing in place | Steward, approved by Blake 2026-11-13 | Open | |
| F8.4 | Align and distribute | Steward, approved by Blake 2026-11-13 | Open | |

---

### F10: slide frame

All steps finished; the batch is in `docs/handoff-archive.md`.

### F9: play a scenario

**Prerequisites.** circuit-model tag with C6 and C7 (copied in with the pinned
copy script, like the symbol pack; never import from the circuit-model repo
directly).

**Blake's decisions (2026-11-13).**
- Load or create a scenario (input ports, steps). Play, pause and step. Wires
  and level-coloured elements take their colour from the trace at each step; no
  moving marks.
- A timing diagram drawn from the same trace, in the lecture look, beside or
  below the schematic, with the current step marked, and arrangeable in the F10
  slide frame.
- Signal state never relies on colour alone: show the value as text on request.

| Step | What | Source | Status | Note |
|---|---|---|---|---|
| F9.1 | Scenario editing and playback driven by the pinned simulator | Steward, approved by Blake 2026-11-13 | Open | |
| F9.2 | Linked timing diagram with current-step marker | Steward, approved by Blake 2026-11-13 | Open | |
| F9.3 | Tests: full adder and D flip-flop scenarios match the simulator's trace | Steward, approved by Blake 2026-11-13 | Open | |

---

### F11: animation exports

**Blake's decisions (2026-11-13).**
- Animated SVG (self-playing, CSS or SMIL, no script), animated PNG (APNG,
  built in the browser with no new dependency), and **per-transition** export:
  one SVG or PNG per step, numbered, so the steps go on successive slides.
- Each export works for the slide frame, the schematic alone or the timing
  diagram alone. Default theme unless the dark-export option is on.

| Step | What | Source | Status | Note |
|---|---|---|---|---|
| F11.1 | Animated SVG | Steward, approved by Blake 2026-11-13 | Open | |
| F11.2 | Per-transition SVG and PNG sequence | Steward, approved by Blake 2026-11-13 | Interim, no simulator | Beta editor only. Frames panel: Capture frame, select (shows its levels), rename, reorder, update, delete; Export frames (one SVG + PNG per frame, 01, 02..., schematic alone or slide frame) and Export all on one slide (grid of small figures, names as outlined paths, slide size). **Frames are stored in the figure's `groups` map under `"frames"`** (the only free-form map the editor round-trips); NOT in a schema field: Blake or circuit-model should confirm `groups` accepts that shape. Tests: test/levelframes.test.js, browser scenario `frames`. |
| F11.3 | APNG | Steward, approved by Blake 2026-11-13 | Open | |

---

### F13: KiCad import in the editor

**Prerequisites.** circuit-model tag with C8. An "Import KiCad" action that runs
the pinned importer in the browser and opens the result; report unknown parts
(imported as blocks) in a short list.

| Step | What | Source | Status | Note |
|---|---|---|---|---|
| F13.1 | Import action, error reporting, fixture test | Steward, approved by Blake 2026-11-13 | Open | |

---

### F14: snapshot the beta to stable

All steps finished; the batch is in `docs/handoff-archive.md`.

### F17: configurable level colours

All steps finished; the batch is in `docs/handoff-archive.md`.

### T2: timing tool, timing and arrows

**Blake's decisions (2026-11-13).**
- Adjust timing of transitions: a per-signal phase and a diagram-wide step width
  (WaveDrom `phase` and `hscale`), and per-step spacing by editing the wave.
- Arrows from one transition to another: a small UI that adds WaveDrom edge
  markers (`node` letters and `edge` strings) between chosen steps, with a label.
- Export a figure per transition: one SVG and one PNG per step, numbered, each
  with the diagram's step marker, and, once frames exist, the schematic at that
  step.

| Step | What | Source | Status | Note |
|---|---|---|---|---|
| T2.3 | Per-transition export of the diagram, then with schematic frames | Steward, approved by Blake 2026-11-13 | Open | Schematic frames exist in the editor (see F11.2). Timing tool now reads the frames from the editor autosave or an opened circuit .json (`groups.frames`), a Frame list marks that step (frame i = wave character i, so a frame is one step; hscale respected) with a rounded translucent band, and Export frames writes one SVG per frame with its marker (timing-diagram-01.svg, ...; SVG only, no PNG yet). Not done: T2.1, T2.2, the combined schematic-plus-diagram slide per frame (needs F9 layout). Rounded line ends and corners on the timing diagram (stroke-linecap/linejoin round, rule kept inside the exported SVG): done, tools/timing-diagram/src/app.js. |

---

_Finished rows are in `docs/handoff-archive.md`._

### F18: Figure Editor: one stable tool, Timing pane inside

All steps finished; the batch is in `docs/handoff-archive.md`.

### F19: Slide export: layouts, regions, auto-scale

All steps finished; the batch is in `docs/handoff-archive.md`.

### F20: Frames: frame window or playhead, per-frame export

Intent: frame-by-frame export. The timing diagram shows the current frame window. A switch chooses what defines a frame: the playhead (one step) or the frame window (a span of steps). Each frame exports on its own and as a slide grid using F19. Frames come from the simulator trace once C7 exists; until then manual frames stay. Review stop after F20.3.

| Step | What | Source | Status | Note |
|---|---|---|---|---|
| F20.1 | Frame window drawn on the timing diagram; drag its edges; switch playhead or window | Steward, approved by Blake 2026-11-14 | Open | |
| F20.2 | Per-frame export of schematic and diagram together or separately (uses F19 slots), numbered files | Steward, approved by Blake 2026-11-14 | Open | |
| F20.3 | Frames from a `trace` when one is loaded; manual frames remain as fallback | Steward, approved by Blake 2026-11-14 | Open | |

---

### F21: N-input and N-output variants, with a calm palette

Intent: any gate with N inputs, muxes and decoders of any size, without crowding the Elements pane. The pane shows one entry per family; a small popover on placing it chooses the number of inputs, outputs or select lines. Symbols come from the symbol pack (toolbox batch E8). Add a search box and a recents row to the pane. Review stop after F21.3.

| Step | What | Source | Status | Note |
|---|---|---|---|---|
| F21.2 | Search box and recents row in the Elements pane; keyboard usable | Steward, approved by Blake 2026-11-14 | Open | |
| F21.3 | Tests and one screenshot of the pane in light and dark | Steward, approved by Blake 2026-11-14 | Open | |

---

_Finished rows are in `docs/handoff-archive.md`._

### F22: SystemVerilog in the Figure Editor

Intent: the finished editor and simulator speak SystemVerilog (VISION section 6, item 2). Import a module (synthesizable subset taught in the course) and get a schematic with its hierarchy, and a timing diagram from a testbench or scenario. Export a circuit as a SystemVerilog module and testbench. The language handling lives in circuit-model batch C11 and its tag; the editor only calls it. Blocked until C11 exists and the engine memo has been decided by Blake.

| Step | What | Source | Status | Note |
|---|---|---|---|---|
| F22.1 | Import panel: paste or open a .sv file, show errors with line numbers, place the result with auto layout that Blake can then tidy | Steward, approved by Blake 2026-11-14 | Waiting | Plan only, no code: proposals/f22-systemverilog-plan.md (uncommitted), waiting for Blake's OK and five decisions in its section 8. REVIEW STOP |
| F22.1c | Behavioural code (`always_comb`, `always_ff`) through YoWASP; plan in tools/figure-editor/PLAN-sv-yosys.md | Blake, 2026-11-24 | In progress | Plan done 2026-11-25. Blake decided: pre-gzipped engine committed (+18 MB in git), fetch wrapper in the Worker, warm Worker (5 minutes idle), 20 s run limit with a 3-minute cold-download cap and Cancel (200 KB cap unchanged), Cache Storage only after the two-deploy ETag measure, ask first when Data Saver is on, the ten author emails in the resources tar accepted, inert engine files may go to `main`. Strings (plan section 7) still for Blake to approve at the panel review stop. |
| T-fix | 8 failing browser scenarios in `check.js` (timing viewer and arrows, per-shape arrow styles, slide timing bounds, separate sizes, large outlined labels, clock of period 2). Not part of F22.1b | none | Unowned | Found 2026-11-25: they fail identically on main (checked on a clean build of origin/main), and on f22-1b; one more scenario (`interface`) timed out on the main run only. Likely stale after F28/F29 (clipPath and pattern gone, see F28.5's note) and the clock limit lifted in R1.4. Needs an owner and Blake's decision on which expectations change. |
| F22.2 | Hierarchy: instantiate modules as blocks, open a block to see its inside | Steward, approved by Blake 2026-11-14 | Done. Merged (635b932) | `f22-2` `acd662c`, REVIEW STOP. Double-click a module block (or Selection, Open block) shows the module inside; Back (bar over the canvas, with the path) folds changes into `modules` only when something changed, as one Undo step; Undo works inside. Every instance's pins follow its module's ports (new inputs left, outputs right; a removed pin leaves its wire a free end). An edited module keeps its SystemVerilog net names. Editor data made inside a module is kept in annotations as `module_data`. Save, autosave, Project ZIP and the host's save always write the whole file. Elements gains a Modules section; a module that would contain itself is disabled. New code `src/hierarchy.js`, tests `test/hierarchy.test.js` (9). Pin unchanged: `model-v0.15.1` adds nothing hierarchy needs. New strings: Open block; Back; Modules; Instance of module; the status lines for open, back, changed module and pin sync; the Modules tile tooltips. Not checked: dark theme, the Schematic Editor's own page (Figure Editor page only), touch. |
| F22.3 | Export circuit as .sv module and testbench; download; round trip check on the course examples | Steward, approved by Blake 2026-11-14 | Done. Merged and deployed (40741b9) | `f22-3` `6155c49`, REVIEW STOP. **Net names:** saving keeps an imported file's own net names (`sum0` stays `sum0`): `parse` records them as `doc.netNames`, `serialize` applies `keepNetNames` (moved from `hierarchy.js` to `doc.js`); a net drawn in the editor still gets `n1`. **Export:** the Export dialog gains SystemVerilog (the whole file as one `.sv`, modules first, even when a module is open) and Testbench (`<id>_tb.sv`, one `#10` step per frame with the frame names as comments, only changed inputs written; with no frame after Frame 0, every input row for a combinational circuit with 1 to 8 inputs; otherwise refused). The exporter gets the saved file with the top level's nets joined by net labels, as the simulator sees them; module bodies go as saved. Refusals (floating input, SR latch, storage with no frames, hand-set levels...) show the first reason in the status bar. New code `src/svexport.js`. **Pin:** `model-v0.15.2` (Steward's addition; `export/sv.mjs` added to the copy script's SystemVerilog set). Among the copied files only `engine-core.mjs`, `layout.mjs`, `races.mjs`, `sim/logic.mjs`, `sim/simulate.mjs` and the sim README changed; nothing else needed a fix. C19 checked: a seven-segment decoder with `default` inside the `case` loads into the analyser (table equals the hand-drawn `bcd_to_7seg` for 0 to 9, 10 to 15 blank) and into the editor (round trip). The HF5 test that expected the ROM refusal now expects the table. **Tests:** `test/svexport.test.js` (13): net names (top level, after an edit, inside and back out of a module); import, edit, export and re-import with the same truth table or trace for `sum3`, the hierarchical full adder, a 2-bit adder with vectors, a mux, an edit at the top and one inside a module, `demo.sv` (hierarchy and `always_ff`), an enable register and the seven-segment decoder; testbench round trips (rows and frames); refusals. All seven suites (schematic editor 362, shared 25), render, SRI check and privacy scan pass. **Browser** (headless Chrome, `_site` on port 8792): import `add2` in the panel, drag a block, export both files, re-import the downloaded `.sv`: the same 32-row truth table, `carry1` kept, no page errors. **HDL tools:** the exported files (`add2`, `enreg`, `demo` with testbenches) compile with Questa Starter 2025.2 `vlog -sv -lint` and ModelSim ASE 18.1 with 0 errors and 0 warnings; ModelSim's run agrees with our simulator at every strobed value (194). Questa `vsim` has no licence here. New strings: SystemVerilog; Testbench; their two tooltips; the Export tooltip's "or the circuit as SystemVerilog"; "Exported X.sv"; "Exported X_tb.sv: N steps; it needs X.sv beside it."; "Not exported: ... (and N more)."; the testbench refusal "capture frames first: ...". Not done: a timing-pane pulse is not in the frames, so a pulsed clock is missing from a frames testbench (F22.4); the dialog title still says "Export current view". Not checked: dark theme, the Schematic Editor's own page, touch. |
| F22.4 | Testbench or scenario drives the Timing pane through the simulator | Steward, approved by Blake 2026-11-14 | Open | |

---

_Finished rows are in `docs/handoff-archive.md`._

### U1: first run (design handoff, 2026-11-24)

Intent: a quieter pre-launch page, a release home with Projects, Explorations and Tools as three equal sections, and a Figure Editor that asks how to start (and fixes the first-open hint that is overwritten at once) and shows a short tour. Package: `proposals/first-run-redesign/` (`STEWARD_NOTE.md`, `README.md` the builder's spec, `design/First Run v2.dc.html` the clickable reference; a design reference, not code to copy). Approved by Blake 2026-11-24 as a batch; **no on-screen string is approved yet**, and U1.0 returns the list.

Rules for every step: site repository only; colours and fonts through existing roles (the one new token is `--role-rule-soft`, derived from rule and background); no new dependency; no copyright or licence notice (so **drop the "© 2026" footer** from U1.3); do not write Blake's prose, use his text or a placeholder; the pre-launch page links to nothing; keep every existing command, key and storage key; signal state never by colour alone, visible focus, `prefers-reduced-motion` respected; privacy scan before any push. U1.1 to U1.5 touch `tools/schematic-editor/src/app.js` and `tools/figure-editor/src/index.js`, as F22.1b does: **do not run them at the same time as F22.1b**; take the one that is already merged first. The unzipped package replaces the zip; never commit the zip.

| Step | What | Source | Status | Note |
|---|---|---|---|---|
| U1.2 | Pre-launch page: more room above the title block, "Site under construction" with its status dot; still no navigation and no internal links | README "Screen 1" | Open | |
| U1.3 | Release home: bio (verbatim), sticky three-part section bar, three listings with one card style (Projects, Explorations from Quarto listings; Tools from a small YAML file). No copyright footer | README "Screen 2" | Open | Goes live only at launch. REVIEW STOP (light and dark) |
| U1.6 | Editor layout: settings panes in a right column, Timing Diagram and Slide as tabs under the canvas, Elements search | README "Screen 4, layout" | Deferred (Blake, 2026-11-24: after F22.1b merges) | Overlaps F21.2 (Elements search): decide which batch owns the search field |

Note for the Scribe once built: a "First open" section in the Figure Editor and Schematic Editor READMEs. Note for the IP Inspector: `proposals/first-run-redesign/design/support.js` is the design tool's runtime for the reference file; confirm its provenance, and it never ships on the site.

---

_Finished rows are in `docs/handoff-archive.md`._

### F28: Timing diagram: bar-to-level transitions and PowerPoint-safe hatching (top priority)

All steps finished; the batch is in `docs/handoff-archive.md`.

### F29: Timing diagram: right edge, phase and delay fill, hidden signals (top priority)

All steps finished; the batch is in `docs/handoff-archive.md`.

### F24: Editor hands Frame 0 and forced levels to the simulator

Intent: finish the R1 simulator hand-over. Circuit-model C14 (tag `model-v0.8.0`; C15 is tagged `model-v0.9.0`, pin the newest) gave `scenario` two fields, `initial` (start state of flip-flops and latches) and `force` (a net held at a level over a range of steps), and `trace.forced` (forced stretches). The Schematic Editor stops keeping private hand-set values and forced levels and writes them into those fields; the simulator remains the only source of behaviour. Approved by Blake 2026-11-19.

| Step | What | Source | Status | Note |
|---|---|---|---|---|
| F24.4 | Adapter fixes from the Code Review (reviews/site/code-review.md), each with a failing test first: re-pin to the newest circuit-model tag; `resolveLogic` returns and shows simulator warnings; when the 64-step history window trims, keep the replayed state as `initial` so a latch does not revert to X; pulse-only keys are added to the input keys so a pulsed clock gets its edge; `knownDriven` memoises only results computed without a cycle cut (test on a cross-coupled circuit); level tag and bus label no longer overlap | Steward, approved by Blake 2026-11-20 | Open | |
| F24.5 | Handover: tests pass, privacy scan, report in 5 lines. REVIEW STOP | Steward, approved by Blake 2026-11-20 | Open | |

_Finished rows are in `docs/handoff-archive.md`._

### F23: FSM tool

Intent: a standalone tool, one job: describe a finite state machine as a state diagram, a transition table or next-state and output equations, and edit any of the three while the others follow. Reads and writes the `fsm` format (circuit-model C15, tag `model-v0.9.0`); all conversions and simulation come from circuit-model, never reimplemented here. Follows the tool rules in VISION section 4: own page under `tools/fsm/`, a Tools-menu entry, the standard mount interface, import-boundary test. Approved by Blake 2026-11-19. Waits for C15 and for R1 to be merged.

| Step | What | Source | Status | Note |
|---|---|---|---|---|
| F23.1 | Plan, no code: file layout, mount interface, how the three views stay in sync, state-diagram layout approach (automatic first placement, then drag), edge routing for curved arrows and self-loops, labels through MathJax. REVIEW STOP | Steward, approved by Blake 2026-11-19 | Open | |
| F23.2 | Transition table view and equations view (editable), encoding and flip-flop choices, Moore and Mealy | Steward, approved by Blake 2026-11-19 | Open | |
| F23.3 | State diagram view: draw and edit states and arrows, conditions on arrows, outputs on states or arrows; three views in sync; errors from C15 shown against the state and input combination | Steward, approved by Blake 2026-11-19 | Open | |
| F23.4 | Run it: step through inputs, highlight the current state, trace to the Timing Diagram; send the circuit to the Figure Editor; download the diagram as SVG in the default theme; `fsm` file download and upload | Steward, approved by Blake 2026-11-19 | Open | |
| F23.5 | README stub, tests, REVIEW STOP | Steward, approved by Blake 2026-11-19 | Open | |

Later, not queued: state minimisation, encoding comparison, SystemVerilog `case` export and recovery (with C11), a state-diagram animation in the toolbox.

---

### L1: Logic mini-tools: truth table, K-map, SOP and POS, Boolean solver

All steps finished; the batch is in `docs/handoff-archive.md`.

### L5: Circuit analyser (combinational check, truth table, SOP and POS, LaTeX)

Intent: Blake's ModelSim script `module_generic.do` forces every input combination on a module, reads the output, and writes a Markdown report. This batch does the same in the browser, from a circuit, with no ModelSim. Folder `tools/logic/analyze/`. Waits for circuit-model C17 (tagged). Plan first, stop for Blake's OK, then one step at a time. Draft until Blake approves. Student-facing text never says "simply", "obviously" or "trivially".

What the script produces, which the tool must match: the truth table with one column per input bit and per output bit (named `a[3]`, `y[0]`); the table as a LaTeX `tabular`; for every output bit the minterm list (sigma m) and maxterm list (pi M), the canonical SOP and POS with term counts, shown rendered and as copyable LaTeX; combined `aligned` blocks for all outputs; and a "best implementation" pick per output.

What the tool does better (all from the existing `logic/` library):
- A verdict first: "combinational" or not, with the reasons from C17 (sequential element, feedback loop with the nets named, tri-state, too many inputs). Not combinational means no table, and a pointer to the FSM tool when it is a clocked circuit.
- Minimal SOP and POS by Quine-McCluskey beside the canonical ones. The script's "best" only compares canonical term counts, which is not the cheapest form.
- Outputs that are X or Z on some rows are shown as don't-cares and flagged. The script counts anything not 1 as 0, so those rows would pass silently.
- Several inputs and several outputs, any bus width up to the C17 cap, with a clear message above it.

| Step | What | Source | Status | Note |
|---|---|---|---|---|
| L5.5 | Send to: K-map tool, Boolean solver (L1.3) with the chosen expression, Figure Editor (minimal circuit) | | Partly done | Figure Editor: downloads the minimal form's circuit (logic/circuit.mjs), tested by analysing it again and getting the same table; open it in the Figure Editor with its Open command (no hand-off channel without changing the editor). K-map tool and Boolean solver do not exist yet (L1.2, L1.3): they will read the function files. |

Ideas for later, not in this batch (Blake decides): hazard finder (static-1 hazards from the K-map groups, Chapter 2); gate count and longest path; NAND-only and NOR-only rewrites of the minimal form; a printable worksheet with blanks; and a "predict first" mode where the student fills in the table before it is revealed.

---

_Finished rows are in `docs/handoff-archive.md`._

### L2: Small converters from Harris and Harris chapters 1 to 5

Intent: quick wins for lectures. Folder `tools/logic/`. Each tool is one page with a short explanation and an example.

| Step | What | Source | Status | Note |
|---|---|---|---|---|
| L2.2 | IEEE 754 and fixed-point converter showing the bit fields | Steward, approved by Blake 2026-11-14 | Open | |
| L2.3 | Adder delay comparison (ripple versus lookahead) and a critical-path calculator | Steward, approved by Blake 2026-11-14 | Open | |
| L2.4 | Setup and hold timing calculator with a small timing figure | Steward, approved by Blake 2026-11-14 | Open | |

---

_Finished rows are in `docs/handoff-archive.md`._

### L3: Equation library, core 100 to 300 level

Intent: a toolbox of the equations a student meets in 100 to 300 level ECE (Ohm and Kirchhoff, dividers, RC and RL step response, RMS, power, op-amp gains, filters, diode and transistor basics). Each entry: the equation in STIX Two, a plain explanation, variables with units, a solver that rearranges for any variable, and a graph. Folder `tools/equations/`. All text original; no copying from books. Review stop after the first five entries; Blake approves the entry template first.

| Step | What | Source | Status | Note |
|---|---|---|---|---|
| L3.1 | Entry template and one worked entry for review | Steward, approved by Blake 2026-11-14 | Open | |
| L3.2 | Next four entries and an index with search | Steward, approved by Blake 2026-11-14 | Open | |
| L3.3 | Remaining core list agreed with Blake after review | Steward, approved by Blake 2026-11-14 | Open | |

---

### R1: Reconcile the beta into modular tools

Intent: GitHub Copilot's Nov 15-16 work (see Current state) is kept in full, but the fork goes away and the code becomes modular, so the same drawing pane can serve the Figure Editor now and a simulator later.

**Blake's decisions (2026-11-19; VISION sections 4 and 6).**
- **Schematic Editor** = the drawing pane: elements, wires, labels, levels, frames of levels, import and export of `circuit`. Its own page, `tools/schematic-editor/`.
- **Timing Diagram** = the timing module already in `tools/timing/`; its own page stays.
- **Figure Editor** = the composite at `tools/figure-editor/`: Schematic Editor plus Timing Diagram plus slide export, ZIP export and the links between them.
- Each tool mounts on its own page and inside a composite through one small documented interface (for example `mount(el, options)` returning `load`, `save`, `on("change")`, plus the shared formats `circuit`, `scenario`, `trace`, `function`). No tool imports another tool's internals.
- Every tool gets its own entry in the site's Tools menu.
- Keep every Copilot feature: straight wire legs, manual logic mode (manual values override computed ones), level sync both ways between schematic and timing, Frame 0 neutral frame, ten slide layouts, ZIP export, LaTeX truth-table export, net-level tags, resizable and maximisable panes, all timing-module additions.
- Behaviour comes from circuit-model's simulator (tag `model-v0.7.0`, batch C13): delete `logic.js` and `sequential.js` only after the same tests pass against the simulator. Lift Copilot's calculation limits (period 1, zero phase and delay, direct pulse clocks) where the simulator allows; report any it cannot.
- Wire legs: `circuit/0.3` from the C13 tag; snap to 45 degrees by default, a modifier key for a free angle; remove `pending_schema` from MODEL_PIN.json.
- Beta URL redirects to the Figure Editor; saved work under `figure-editor-beta/*` and `figure-editor/*` keys migrates once, nothing lost; tag `editor-before-r1` first.
- Replace the hard-coded colour defaults in `tools/timing/src/draw.js` with role lookups.

| Step | What | Source | Status | Note |
|---|---|---|---|---|
| R1.1 | Plan only: a feature inventory (stable vs beta, every Copilot feature listed), the module boundaries and the mount interface, the file moves, and the test plan. REVIEW STOP for Blake | Steward, approved by Blake 2026-11-19 | Open | |

---

_Finished rows are in `docs/handoff-archive.md`._

### F25: Hardening and records from the reviews

Intent: close the CI, privacy and record-keeping gaps the Security, Engineer and IP Inspector reported (`reviews/site/*.md`, private). Approved by Blake 2026-11-20. Branch protection on `main` is a GitHub setting only Blake can change; the builder must not claim it is done.

| Step | What | Source | Status | Note |
|---|---|---|---|---|
| F25.5 | Records in DECISIONS.md: a dated licence table (DigitalJS 0.14.2 BSD-2-Clause, WaveDrom 3.7.0 MIT, MathJax 4.1.3 Apache-2.0 with the mathjax-stix2 font OFL, IBM Plex, STIX Two and Fira Mono OFL, Quarto with Deno and Observable Plot, the IEEE CSL style CC BY-SA 3.0 used unmodified and kept separate); Blake's decisions of 2026-11-20 (the work email in early commits is accepted; AI commits keep the AI as author; the published circuit-model copies are accepted and their paths listed; planning documents stay public until launch; the shared Pages `localStorage` origin noted); an open item that co-author consent for the PLL project and the advisor's or IP office's OK for the CSNN project are not recorded yet (Blake confirms, the builder never writes them as done). REVIEW STOP | Steward, approved by Blake 2026-11-20 | Partly done | Licence table in DECISIONS.md (2026-11-20 entry) with the delivery safeguards; co-author consent and the advisor's OK are listed as open items, not recorded. |

---

_Finished rows are in `docs/handoff-archive.md`._

### F26: Self-host third-party assets (before launch)

Intent: the public pages stop calling outside services, so visitors' addresses go nowhere and every file has a recorded licence. Fonts (IBM Plex, STIX Two, Fira Mono as woff2 with their OFL texts), MathJax 4 with the mathjax-stix2 bundle, WaveDrom and DigitalJS move under `assets/`, pinned, with licence texts. Remove every CDN reference; remove the integrity-hash interim. Plan first and stop: sizes, where each file lives, how the Quarto build copies them. Approved by Blake 2026-11-20; runs before launch.

---

### F27: Figure fixes from the Aesthetic review

Intent: make the first things a visitor sees consistent with the figure rules. No prose by the builder; figures and notation only. Approved by Blake 2026-11-20.

| Step | What | Source | Status | Note |
|---|---|---|---|---|
| F27.1 | K-map page: the Q-bar in the timing figure uses the TeX signal name (`\overline{Q}`) instead of a combining character; the figure uses overbars like the text, not primes; `kmap.svg` regenerated from the role colours with outlined STIX Two glyphs and no literal hex colours; each loop labelled with its term or given its own dash pattern | Steward, approved by Blake 2026-11-20 | Open | |
| F27.2 | DigitalJS plate: wire and port colours from `--fig-high` and `--fig-ink`, labels in the figure font, paper sized to the circuit | Steward, approved by Blake 2026-11-20 | Open | |
| F27.3 | Editor demo: name the ports (A, B, Cin, S, Cout) and draw unselected port markers at full opacity. One screenshot of each changed page. REVIEW STOP | Steward, approved by Blake 2026-11-20 | Open | |

---

## Reviews (updated 2026-11-20)

Five reviewers (security, engineer, code-review, aesthetic, ip-inspector) are report-only and run when Blake asks, before big milestones. They work from the private `reviews` repository, write only there (`<repo>/<agent>.md`) and never change this repository. Items Blake has decided are in `reviews/DECISIONS.md`. The Steward triages findings into batches; Blake approves.

## Notes for the Scribe

(Builders: add a dated line here when a doc no longer matches the code.)

- 2026-11-16 (Blake authorized Copilot): beta timing can calculate NAND/NOR latches, D latches, and D/JK/T flip-flops from Frame 0 and timing inputs; manual cells take priority and remain distinct from calculated cells. Calculation prompts for unknown or invalid state and keeps completed steps on cancellation. Rising edges are detected between steps; pulse lanes trigger after the first step. Calculation currently requires period 1, zero phase and delay, and direct pulse clocks. After editing a timing frame's schematic levels, recalculate timing to refresh computed levels. Scribe: document the calculation button, limits, and state prompts in the beta and timing READMEs.
- 2026-11-13 (F5, F12, beta editor): `tools/figure-editor-beta/README.md` does not describe the block element and its 21 presets, wire arrows and bus marks, element level, SVG import (the circuit inside exported SVGs; backdrop), or the commands `quarto run tools/figure-editor-beta/scripts/tex-needed.js` and `.../test/browser/check.js [dark] [wires] [saves] [blocks] [marks] [levels] [import]`. Exported SVGs now hold a `<metadata>` element with the circuit text. The KEYS list in `src/app.js` has the new keys.
- 2026-11-16 (Blake authorized Copilot): T2.2 beta work is in 4b0f807 and a8c89f7. In addition to the details in the T2.2 row, the timing module README remains a stub; Scribe should document the LaTeX signal/edge rendering, spacer lanes, data-signal colour controls, and independent arrow-line/head controls. No dependencies added; stable-editor working changes were not included.
- 2026-11-15 (T2.2 beta refinements; Blake asked to push): commit 5fd1c3f adds same-label level propagation, configurable level tags, full-height transitions into X/Z/data, look reset, per-shape dotted arrows, and aspect-ratio locking. Scribe: document the new controls and same-label behavior in the beta and timing READMEs. Stable-editor working changes were not included.
- 2026-11-15 (beta timing transition rendering): beta edge nodes stay at transition centres as lean changes; binary-to-X/Z/data transitions reach full lane boundaries. Stable and standalone timing keep their existing rendering. Scribe: add this behaviour to the timing README.
- 2026-11-15 (beta logic gates): AND, NAND, OR, NOR, XOR and NOT gates calculate their output nets from input levels, including X/Z handling and multi-input variants. Scribe: document how to set inputs and how computed outputs behave.
- 2026-11-15 (Blake authorized Copilot): beta editor now keeps an all-zero Frame 0, refreshes timing-derived frames on workspace return, syncs selected-frame logic-level edits back to timing, and adds a prompt-based schematic-to-timing send. It also adds persistent controls, resizable/maximizable workspaces, ten slide layouts, timing source upload and TeX node buttons; net labels default to 18 pt and left/right anchors use wire extremes. Transition geometry rollback and these beta changes need documenting in the beta and timing READMEs.
- 2026-11-15 (Blake authorized Copilot): beta Frame 0 is now an explicit neutral frame with no logic levels; its schematic export has no net highlighting, and sending it to timing reports that it has no levels. The beta toolbar adds a client-side ZIP export containing schematic PNG/SVG/circuit JSON, timing-diagram PNG/SVG/WaveDrom JSON, and `source.json` combining both editable sources. Logic-level tags now appear once per connected or named net, on its longest levelled wire segment. No dependency added; Scribe: document the ZIP contents, project JSON format, and net-level tag behavior in the beta README.
- 2026-11-15 (Blake requested): beta logic now recognizes cross-coupled two-input NAND pairs as active-low SR latches. It resolves set, reset and the invalid both-active case, retains a known state while both controls are inactive, and shows X when the inactive latch has no initialized state. Scribe: document latch behavior and state initialization in the beta README.

## Note for the Steward

- 2026-11-30: Toys display/layout findings: Quarto's `page-layout: full` still wraps page content in `<main>`, and overriding `main` or reparenting the game with JavaScript caused visibility and script-inclusion problems in earlier iterations. The working approach is a page-local fixed `.gol` below the fixed header, hiding only the title block, margin sidebar, footer and page-navigation. Its current 66px top offset was measured from `#quarto-header`; measure the header if this is generalized rather than copying that constant.
- 2026-11-30: For crisp canvas output, size the backing bitmap to the rendered CSS bounds multiplied by `devicePixelRatio`, set the context transform back to CSS-pixel coordinates, and align cell edges to device pixels. The simulation also derives square cell size from the shorter viewport dimension. This sharpened the cells without changing the simulation's visual style; consider applying the technique to other canvas visuals.
- 2026-11-30: Quarto's theme toggle switches `body.quarto-light` / `body.quarto-dark` and dispatches a `resize` event. Toys maps those modes to the universal light and dark figure roles and refreshes its canvas palette on resize. Its slider thumbs use the site's `--role-accent` rather than a hard-coded or figure-palette color.
- 2026-11-30: Toys' controls are collapsible; the panel uses the site's square corners and hairline separators with no shadow. It may be a useful reference for future compact instrument-style controls.

- 2026-11-13 (F2, branch `figure-editor`): new page `tools/figure-editor/` and commands
  `quarto run tools/figure-editor/scripts/copy-symbol-pack.js`, `.../test/run.js` and
  `.../scripts/build-sample.js`. Only a stub `tools/figure-editor/README.md` exists. The
  copy script is `.js`, not the `.mjs` the proposal names (`quarto run` refuses `.mjs`).
- 2026-11-13 (F3.1, branch `figure-editor`): the editor page gained a Port tool (P), a Label tool
  (T), keys 0 1 X Z for wire levels, a "?" panel of keys, export options (scale, label size, level
  tags), Copy as PNG, a private theme loaded from a local file (browser only; `roles` only) and a
  show-drafts switch. New commands: none; `copy-symbol-pack.js` now takes `--ref symbols-v0.2.0`.
  The labelled sample is `examples/full-adder-levels.*`. Labels load MathJax 4.1.3 and its font
  data from jsDelivr on first use. A reference page for the key list (`KEYS` in `src/app.js`) and
  the private-theme file format is the Scribe's.
- 2026-11-15 (Blake authorized Copilot): `tools/figure-editor-beta/` is now a copy of the current stable editor plus Shift-click straight wire legs, using draft `circuit/0.3`; ordinary clicks still route orthogonally. The stable editor stays orthogonal. Beta storage uses separate `figure-editor-beta/*` keys. Scribe: update the beta README/proposal. Blake explicitly authorized Copilot to make this change.

### HF: lecture hotfixes (Blake, 2026-11-28)

**Why now.** Blake lectures from these tools this week. Order (Blake, 2026-11-28): the shell first (HF3, then HF2 in the same session), because the Logic Workbench (Stage 2) mounts every tool into it; HF1 beside it; HF4 last. Blake's direct authorization (2026-11-28) for HF1 only: a builder may set "approved" on every symbol that is already approved in the toolbox registry (`manimations` `registry.toml`, 73 elements), and on nothing else.

**Shared files.** HF2, HF3 and HF4 all touch `tools/logic/`. One session does HF3 then HF2; HF4 starts after both are merged. HF1 touches only `tools/schematic-editor/symbol-pack/`, `src/categories.js`, the copy script and CI, so it can run beside the shell session.

| Step | What | Source | Status | Note |
|---|---|---|---|---|
| HF1.1 | Re-pin the symbol pack from the new circuit-model `symbols-v0.4.0` tag with the copy script (never by hand); MANIFEST and VERSION updated | Blake, 2026-11-28 | In review | Branch `hf-symbol-pin` (8813106, pushed, not merged). Pinned `symbols-v0.4.0` @ 72ed389 with the copy script (162 elements, registry_sha bd8dce57…). **Draft to approved: 141 elements (variants) of 57 types, exactly as the pack marks them, nothing else** (x n = n variants). **Logic gates** (33): `and_gate` x6, `or_gate` x6, `nand_gate` x6, `nor_gate` x6, `xor_gate` x6, `schmitt_inverter`, `open_drain_buffer`, `bus_transceiver` | **Sequential** (46): `d_flipflop_sr`, `jk_flipflop`, `t_flipflop`, `sr_latch`, `register` x6, `shift_register` x6, `counter` x6, `register_file` x6, `sram` x9, `rom` x9 | **Arithmetic and selection** (21): `half_adder`, `adder` x6, `alu`, `comparator`, `mux` x3, `demux` x3, `decoder` x3, `encoder` x3 | **Data converters** (12): `adc` x6, `dac` x6 | **Passive and semiconductor** (20): `variable_resistor`, `potentiometer`, `electrolytic_capacitor`, `variable_capacitor`, `coupled_inductors`, `transformer`, `transformer_center_tap`, `zener_diode`, `schottky_diode`, `varactor`, `photodiode`, `pnp_bjt`, `njfet`, `pjfet`, `opamp`, `opamp_supplies`, `spdt_switch`, `push_button`, `relay`, `fuse` | **Sources, ground and meters** (9): `current_source`, `dep_voltage_source`, `dep_current_source`, `ac_source`, `battery`, `ammeter`, `voltmeter`, `test_point`, `dc_motor`. Already approved before: 21. Superseded `full_adder`, `decoder2to4`, `mux2` hidden unless an open figure uses them. Importer PINS table matches the pack; the 4 sample figures meet their pins. New `APPROVED.json` and `test/packsync.test.js`; suites 340/78/30 pass, privacy scan clean. Screenshot rendered without the site theme. |
| HF1.2 | Palette: hide superseded elements (`full_adder`, `decoder2to4`, `mux2`) unless an open figure uses them; sections unchanged otherwise; no element shows "draft" if the pack says approved | Blake, 2026-11-28 | In review | See HF1.1 |
| HF1.3 | CI check: a test that reads the pinned pack and fails when any element the palette shows as draft is approved in the pack, or the reverse; and when the pack's `registry_sha` (written by the toolbox exporter, HF-M1) differs from the one in `symbol-pack/APPROVED.json` | Blake, 2026-11-28 | In review | See HF1.1 |
| HF1.4 | Open every sample figure; confirm wires still meet pins (geometry changed with the portrait redraws); one screenshot of the Elements pane, light and dark. REVIEW STOP | Blake, 2026-11-28 | In review | See HF1.1 |
| HF3.1 | Tool shell: every tool page (Figure Editor, Schematic Editor, Timing Diagram, the logic tools) shows the site navbar; the tool's controls sit in one toolbar row beneath it, in the Figure Editor's look (shared CSS moved out of `schematic-editor/editor.css` and the tool list out of `timing/src/nav.js` into `tools/shared/`; Scribe H-S008) | Blake, 2026-11-28 | Open | First. Blake's number one site goal; the Workbench mounts into it |
| HF3.2 | Layout: tables and outputs centred; no inner scrollbars (remove `max-height` and `overflow: auto` on output containers such as `.an-table-wrap`); output grows and pushes the page down. The editors' canvas keeps its own pan and zoom | Blake, 2026-11-28 | Open | |
| HF3.3 | Checks: one screenshot per tool page, light and dark, at 1280 px and 1920 px; keyboard focus order still reaches every toolbar control. REVIEW STOP | Blake, 2026-11-28 | Open | |
| HF2.1 | Maths in every tool through the pinned MathJax 4 STIX2 bundle: find each place TeX shows raw (the truth table never calls `typeset`; a failed load is swallowed silently). One loader (`tools/logic/common/src/ui.js`), typeset after every redraw, a visible note if MathJax cannot load. The URL and hash written once, read everywhere (Scribe H-S011) | Blake, 2026-11-28 | In review | Branch `hf-shell-maths` (`e7570e7`, pushed, not merged): MathJax's speech worker path fixed; checked on the real CDN, `shell-check.mjs` not run. |
| HF2.2 | Browser check: no `\\(`, `\\overline`, `\\Sigma` text left in any tool's rendered output after typesetting; light and dark screenshots of each logic page. REVIEW STOP | Blake, 2026-11-28 | Open | |
| HF4.1 | Number systems: fixed-point (Qm.n, signed and unsigned) and IEEE 754 half, single and double: encode, decode and the bit-field view; add, subtract and multiply in both, with the rounding shown step by step; overflow and special values (zero, subnormal, infinity, NaN) flagged | Blake, 2026-11-28 | Done | Branch `hf-features` (`31dde86`, pushed, not merged), main merged in. Number Systems has Integers, Fixed point and IEEE 754 modes in the shared shell; the page says m counts the sign bit. Fixed point: convert, add, subtract, multiply, rounding mode, wrap or saturate; IEEE half, single, double the same with flags and special values written out. The old 32-bit weights table and sum now wrap (they widened the page). Toolbar wraps to two rows at 1280 px in all three modes, and in Fixed point at 1920 px. New on-screen strings are not approved. |
| HF4.2 | Truth table: minterm and maxterm lists, canonical and minimal SOP and POS for every output, reusing `analyze/src/forms.js` (no second implementation); every export the suite already has for these (list them first: Markdown, LaTeX, CSV, `function` file; SVG or PDF of the table only if an exporter exists, otherwise say so) | Blake, 2026-11-28 | Done | Same branch. Every output shows minterms, maxterms, canonical and minimal SOP and POS and the cheapest; existing exports kept (Markdown, LaTeX table, CSV, function files), new copy buttons for forms as Markdown, LaTeX (per output, one block), CSV, Verilog assign; no SVG or PDF table exporter exists, and the page says so. Constant outputs read 0 or 1 in all four forms (`common/src/termforms.js`; minterm and maxterm lists keep row numbers; a table with don't cares is not treated as constant). `analyze/` untouched. **What `forms.js` needs:** in `formsOf`, when the table is all 0 or all 1, return the minimal forms as the canonical ones (the analyser still shows A' + A and AA'); function files' `sop` and `pos` come from the pinned model's `fromTable` and would need the same in circuit-model. Long equations wrap term by term; 8-input parity takes about 11 s to typeset. |
| HF4.3 | Tests for every new conversion and form (hand-checked values from the course); one screenshot per changed page. REVIEW STOP | Blake, 2026-11-28 | Done | Suites pass: schematic editor 340, timing 78, figure editor 30, shared 7, logic common 86, number systems 28, truth table 17, analyser 24, K-map 10, solver 18; common, number systems and truth table runners added to `publish.yml`. `quarto render`, `sri.js --check` and the privacy scan pass. Headless pane on the real CDN (port 8791): both pages, light and dark, maths idle with no raw TeX after redraws, no sideways scroll at 1280 px. Hand-checked: single 0.1 = 0x3DCCCCCD, half 1/3 = 0x3555, single 0.1 + 0.2 = 0x3E99999A, half 65504 + 16 = infinity, Q4.4 -2.75 = 0xD4, Q1.15 0.1 = 0x0CCD, Q4.4 7.5 + 1 wraps to -7.5. Not checked: keyboard focus order, `shell-check.mjs`, the new CI steps (run on main only); at phone width a 64-bit fixed-point sum can still widen the page. |
| HF5.1 | SystemVerilog input for the logic tools now: a shared input module (`tools/shared/`) that sends a pasted or opened `.sv` module through the existing Worker (`svjob.js`; slang, and Yosys for `always_comb`), then the C17 check, into the circuit analyser. Problems listed with file and line; a sequential module is refused with the reason. Built to mount unchanged in the Logic Workbench (W2) | Blake, 2026-11-28 | Done | Branch `hf5` (`dac5da9`, pushed, not merged). Shared module `tools/shared/src/svinput.js` and `svinput-panel.js` with `svinput.css` (`mountSvInput(element, { onCircuit, onRefused })`, README stub): the existing Worker (slang, Yosys), the combinational check from the shared pin (`model-v0.14.0`), then a flat circuit into the analyser; also from the toolbar's Open file. Refusals and compile errors list file and line, and the analyser's earlier results are cleared. `svpanel.js` now takes `lineRange` from the shared module. Two limits of the pinned importer (circuit-model, not edited): a large constant `case` table with its default inside the `case` is synthesised as a ROM and refused (assigning the default before the `case` loads); an `always_comb` that misses a path comes back as a feedback loop, which this module words as sequential at the block's line. 15 new on-screen strings, not approved; the rest are reused from the Figure Editor's import panel. |
| HF5.2 | Tests: the course's combinational `.sv` examples give the same truth tables as their hand-drawn circuits; a refused module names its line. One screenshot, light and dark. REVIEW STOP | Blake, 2026-11-28 | Done | Same branch. `tools/shared/test/svinput.test.js` (real slang and Yosys; in the shared suite, already in `publish.yml`): SystemVerilog full adder (assign and hierarchical), 2-bit comparator and BCD decoder (rows 0 to 9) match the hand-drawn sample circuits; no course `.sv` files were found in the repositories, so these are our own. Suites pass: schematic editor 340, timing 78, figure editor 30, shared 24, logic common 86, number systems 28, truth table 17, analyser 24, K-map 10, solver 18; `quarto render`, `sri.js --check` and the privacy scan pass. Built-in browser on `_site` (port 8793), real CDN: `always_comb`, structural, sequential, missed-path and broken modules, light and dark, no raw TeX, no sideways scroll at 1280 px or phone width, no console errors; screenshots seen, not saved to the repo. Not checked: keyboard focus order, the Data Saver question, a cold engine download with a slow network, the Figure Editor's import dialog in the browser. |

**Mandatory for every HF step.** Existing suites pass; privacy scan before each push; new on-screen strings built as written and marked "not approved" until Blake approves them; no "simply", "obviously" or "trivially"; every page keeps its noindex include; employer-agnostic names. Never mark anything approved except what HF1 allows.
