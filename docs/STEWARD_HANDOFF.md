---
title: "Steward handoff: site"
repo: blakeaaronroberts.github.io
doc-type: handoff
updated: 2026-12-04
---

# Steward handoff: site

The single queue of approved work for builder agents in this repository.
The Steward writes it, and adds a batch only after Blake approves it. Blake
starts a batch by pointing a builder at it by name. VISION.md outranks this
file.

## Current state

Sync of 2026-12-03 (Pacific), written by the Steward before a context compaction. Facts only; work lives in the batches below and in `docs/batches/<ID>.md`. Dispatch history: `docs/dispatch-log.md`. Blake's inbox: `docs/NOTES_FROM_BLAKE.md` (read at session start, triage into batches). Strings waiting: none (`docs/STRINGS_TO_APPROVE.md`).

- `main` includes: M1 (Marp Slides page), D1 (FPGA lab deck), SIM1.1 to SIM1.5 (simulator on `model-v0.18.0`, words and stateful elements), SE1 to SE3, P1, SV2 to SV5 (SystemVerilog view: colour, error marks, bracket matching, auto-close), B1 (solver steps), E3.1 to E3.3 (timing canvas, beta), WB1.1 (Analyzer spelling, sequential message), FX1b, FX2 (wire layer, lane rename to net label), N1.1 (conversion steps model, no UI), HF4 (handoff slimmed), E2.1 (tokens) and E2.2 (components sheet, icons, specimen page `tools/specimen/`, look approved 2026-12-03). Pins: `symbols-v0.5.2`, `model-v0.18.0`.
- INT1 and INT2 merged 2026-12-03 (top priority: suite integration). Function section works on any circuit and builds a circuit from a function; truth tables can be typed in the Workbench and the circuit follows them until hand-edited. Integration matrix in `docs/batches/INT2.md`: 36 work, 2 broken, 14 missing of 52. Ranked remainder there: timing pane has its own separate truth table, "Open in Workbench" from standalone tools, Algebra as a source. Paused work (E2.3b text sizes on `e2-3b`, FX4 browser baseline on `fx4`, E2.4 onward, WB2.1, N1.2, M2.x, FX3, circuit-model `circuitToFsm`) resumes after Blake picks the next integration items.
- Order, decided: FX4 and E2.3 merge, then WB2.1 (Workbench tabs), E2.4 (logic tools), E2.5 (editors; E1 element menu folds into it), E2.6 to E2.9. In parallel as slots free: N1.2 to N1.6 (number systems steps), M2.1 to M2.7 (Marp with figures, layouts and the Edit-figure drawer), WB2.2 to WB2.4, E3.4 to E3.6, FX3 (one Undo for lane rename and net label), a circuit-model batch `circuitToFsm` (builder-model) before WB1.2 to WB1.4 (FSM generator), SIM1.6 (word editing, deferred by Blake).
- Plans merged with Blake's decisions recorded: E2 (D1 to D5), E3, N1, M2 and WB1 (Steward chose recommended options as Blake delegated), WB2. Blake can overturn any of them.
- Blake owes: review the specimen page was approved; nothing else waiting. The Dec 3 meeting deck is handled by Blake.
- Known: `sri.js --check` needs a render; some builder worktrees (`site-sim14`, `site-wb11`) may remain locked on Windows; `sv_crosscheck` cannot run locally (needs Verilator, CI only). Push to `main` is allowed by Blake with his notes file included; merges are made by the Steward after Blake approves them in a prompt. Rebase pulls flatten merge commits; check `git status` for a conflict before pushing.
- Other items: stale rows F10, F18, F19 (batch files say finished), E1 (801a790 not on main, deferred into E2.5), F22.1c, F22.4, T-fix, HF1 to HF3 are not reconciled with the code. Docs pass by the Scribe is deferred until the end of the week or next (Blake): docs/skills cards (simulator still says v0.16.0), `HOW_TO_add_a_simulator_model.md`, `DECISIONS.md` and `CHANGELOG.md` re-pin entries.

## Messages

Two-way channel between the Steward and this repository's builder, so Blake does not have to relay. Newest on top. One line each: `YYYY-MM-DD HH:MM | from -> to | text`, at most three sentences. Messages hold only unanswered items: once answered or merged, a message moves to `docs/handoff-archive.md`; detail goes in `docs/batches/<ID>.md`. The builder commits only this file to `main`. Read this block at the start of a session and whenever Blake says "check messages". Nothing private goes in it. For another repository, write to the Steward, who forwards it.
2026-12-03 20:30 | builder (REPIN19) -> Steward | REPIN19 in review on `repin19` (not merged): copied model-v0.19.0 (pin, sim, sv, test/model; logic tools stay on v0.10.0); `buffer` now simulates and exports as `buf id(Y, A);`. Editor `svexport.js` workaround and the testbench refusal removed; new tests in `buffer.test.js` (editor calculates 0/1/X, Z gives X) and `examples.test.js`. No other consumer broke and no `gates_rewritten` fixtures exist here; all suites, privacy scan, `sri.js --check` and one render pass. Not done: `docs/skills/simulator.md` still names v0.16.0 (Scribe), no browser screenshot (no UI changed). Decision for Blake: merge, then re-save any saved circuits that held a buffer? Their SystemVerilog now reads `buf`, not `assign`.
2026-12-03 19:44 | builder (WIRE1) -> Steward | WIRE1 in review on `wire1` (b359486, dd62901; not merged): all five wiring items fixed (runs slide, ends and corners stay joined, runs stretch orthogonally, tees attach, one net highlight; diagonals only while D is on). All unit suites (9 new hand-worked tests), new `wire1` and updated `wires` scenarios (light, dark, 1280), privacy, sri and one render pass; generated circuits still write straight routes (build.js, outside my paths), detail in `docs/batches/WIRE1.md`. Decision for Blake: should a three-way tee draw a solder dot (house rule 9253bdd says no)?
2026-12-03 23:59 | builder (ARR1) -> Steward | ARR1 in review on `arr1` (52b54da, not merged): Build circuit now draws a logic array (rails A to E left to right, inverters at rail tops, one wide AND/OR/NAND per term up to 8 inputs, one wide gate down-right, F below, dots at every tap); AND-OR, OR-AND, NAND only. All unit suites (new `array.test.js`: hand-checked geometry, pin table, 1-5 variable round trips with editor nets, lint, dots, grid), privacy, sri, one render, light/dark 1280 screenshots pass; detail in `docs/batches/ARR1.md`. Decision for Blake: over 8 terms, gather in groups of up to 8 then one more gate (current), or refuse?
2026-12-04 13:00 | builder (WB2.1) -> Steward | WB2.1 on `wb21` (not merged), fixes done: tab bar, presets, export menu, state kept on switch; `menus` Algebra expectation updated; Timing scroll check now real (short window, scroll 30 kept across a switch). Tests: unit 90 and 456 pass; privacy and SRI clean; full browser run on the final render has one fail, `fnbuild` light 1280 undo count, which also fails on main (206808f) and is now in the checks.md baseline. Skipped: WB2.2 to WB2.4. Decision for Blake: approve the new Timing tour wording "Open it here, in its own tab."?
2026-12-04 00:40 | builder (INT2) -> Steward | INT2 in review on `int2` (9de9da4, on INT1's bc617d5, not merged): a truth table entered by hand (cells, typed 0/1/X, Add/Remove input, pasted CSV/Markdown/tab) on an empty Workbench now builds the circuit and SV, K-map, Algebra and Analyzer follow; matrix 36 works, 2 broken, 14 missing, ranked remainder (timing pane's own table first) in `docs/batches/INT2.md`. All unit suites, new `ttentry` scenario (light, dark, 1280, 375), privacy, sri and one render pass; function.js `change` handler and scenarios.js are outside my paths, as agreed. Decision for Blake: keep the circuit rebuilding from table edits until it is hand-edited, or build only on an empty canvas?
2026-12-03 23:55 | builder (INT1) -> Steward | INT1 in review on `int1` (bc617d5, not merged): the "brick" was WB1.1 hiding every Function view whenever the circuit has no function (empty, sequential, or non-gate parts), so nothing could be written; the views now show on a starter table, and Build makes the circuit in AND-OR, NAND only or OR-AND, one Undo step, no doubled parts, Analyzer reads it back equal. All unit suites, new `fnbuild` scenario (failed before, passes after), `labels`, `menus`, privacy and sri pass; detail and strings in `docs/batches/INT1.md`. Decision for Blake: should a constant output build as a wire to VDD or ground instead of refusing?
2026-12-04 01:00 | builder (FX5) -> Steward | FX5 in review on `fx5`: register_file gets addr_bits 2 when placed; editor tests pass (456); privacy clean.
2026-12-04 00:30 | builder (FX4) -> Steward | FX4 on `fx4` (not merged): register_file crash fixed in the editor, two stale browser tests updated, three timer waits made state waits; baseline in `docs/skills/checks.md`, detail in `docs/batches/WB2.md`.
2026-12-03 23:30 | builder (E3.3) -> Steward | E3.3 in review on `e3-3` (ea81696, not merged): in-place names and labels, + Signal menu, reorder, remove and the lane strip; pushed levels confirmed as one Undo step each; all unit and new browser tests pass, 5 unrelated browser failures listed in `docs/batches/E3.md`. Decision for Blake: should renaming a lane that is a circuit node rename the circuit's net label instead of unlinking it?
2026-12-03 22:30 | ux-designer (WB2) -> Steward | WB2 plan in review on `wb2-plan` (7cbef25, `proposals/wb2-workbench-layout-plan.md` plus five live screenshots, not merged), also a private document: https://claude.ai/artifact/KCDw9QqE1rP5f3DY3LyKpt . Tabs under the navbar with a split view (Draw, Analyze, Simulate) and an icon rail whose flyout collapses to nothing take the module area at 1280x800 from 44.6% to 78.2% of the screen; modules change only in layout wiring, in steps WB2.1 to WB2.4. Stopped for the Steward's ruling on five decisions for Blake (D1 to D5, section 9).
2026-12-03 14:40 | builder (CW1.4) -> Steward | Discovery notice sits below upper-left controls and navigates to a highlighted current match or last-seen location; D-pad uses non-selectable graphics, and the world is twice as wide and tall as before. Merged; Blake requested deployment. New and corrected strings remain unapproved; checks are in `docs/batches/CW1.md`.
2026-12-03 12:38 | builder (CW1.3) -> Steward | Discovery notice moved to bottom right and arrows given translucent D-pad trapezoids on `cw1-dpad`; no new strings. Responsive browser checks and results in `docs/batches/CW1.md`; toroidal edge behavior and earlier labels remain for Blake's review.
2026-12-03 12:21 | builder (CW1.2) -> Steward | Blake requested deployment without another approval: transparent upper-right arrows now pan smoothly on tap or hold; fractional drag, wheel and keyboard movement retained. Tests and visual checks in `docs/batches/CW1.md`; toroidal edge behavior and labels remain for Blake's review.
2026-12-03 21:00 | ux-designer (WB1) -> Steward | WB1 plan in review on `wb1-plan` (d88df06, `proposals/wb1-fsm-plan.md`, not merged), also a private document: https://claude.ai/artifact/TQNwC3TZY2Sibwk8wAHYik . The state machine comes from one-cycle simulation probes of every state code and input combination (a scratch run gave back `detector_1011` and `traffic_light` as equivalent fsm), equations reuse B1, and the diagram and table views are shared with F23; it needs a new circuit-model batch (`circuitToFsm`, forwarded by the Steward), while WB1.1 (gating plus spelling) needs nothing new. Stopped for the Steward's ruling on five decisions for Blake (D1 to D5, section 10).
2026-12-03 19:00 | ux-designer (M2) -> Steward | M2 plan in review on `m2-plan` (37ea3ad, `proposals/m2-marp-integration-plan.md`, not merged), also a private document: https://claude.ai/artifact/2nQx6etAaPHUXjdL7B3Vou . One `figure` block drawn from circuit and WaveDrom data by the Workbench's own code, the Workbench's 73 slide layouts as a Marp `layout` directive (geometry moved to `tools/shared/`), Insert figure, Edit figure through interface 1, per-figure SVG and PNG; batches M2.1 to M2.7 plus a "what you can see today" list. Stopped for the Steward's ruling on five decisions for Blake (section 7 of the plan).
2026-12-03 18:30 | ux-designer (N1) -> Steward | N1 plan in review on `n1-plan` (0787746, `proposals/n1-number-systems-plan.md`, not merged), also a private document: https://claude.ai/artifact/KQad7JRxMpn4F3kbbKUeCq . Six task tabs, computed worked steps in six layouts (expansion, ladder, multiply, groups, columns, bits) with an independent check line, steps N1.1 to N1.6; no course slides, notes or textbook found in the repos, only the Harris and Harris chapter 1 to 5 scope. Stopped for the Steward's ruling on five decisions for Blake (D1 to D5 in the plan).
2026-12-03 17:30 | builder (E3.2) -> Steward | E3.2 in review on `e3-2` (3636895, not merged): in the Workbench's Timing Diagram > Diagram view a click cycles one step, a drag paints, a right click picks any level, plus a keyboard grid and Undo/Redo (buttons, Ctrl+Z/Y, kept from the schematic); Edit tab kept, exports unchanged. Tests: timing 114 and every unit suite, the new `timingCanvas` scenario (light, dark, 1280, 375), privacy and sri clean, one render; detail, strings and 5 unrelated browser failures in `docs/batches/E3.md`. Decision for Blake: levels the schematic pushes into the diagram (calculated levels, frame edits) are now Undo steps in the timing pane too; keep that, or leave them out of its history?
2026-12-03 16:00 | builder (FX1) -> Steward | FX1b done on `fix-elements-scroll` (not merged): wire halos (selected, hovered, forced, rubber-band) were in the overlay above the symbols and are now a layer under them; scenario `fx1` covers it. FX1 scroll NOT reproduced: wheel and touch scroll past headers in Chromium at 1280 and 375 (also with GPU on), so no scroll fix made, only a regression scenario; need Blake's browser, OS and the exact steps.

Older messages, and the open decisions for Blake in them, are in `docs/handoff-archive.md` (section "Archived 2026-12-03").
2026-12-03 10:59 | builder (CW1) -> Steward | CW1 implementation and verification complete on `cw1-conway-wrap`; 22 toy tests pass, render/privacy/SRI checks pass, and desktop/mobile browser checks confirm navigation. New accessible labels are unapproved and listed in `docs/batches/CW1.md`. Decision for Blake: confirm toroidal edge behavior.

## How builders use this file

- Do only the batch Blake names, in step order, and stop at every review stop. Batch details (intent, step tables, status detail, unapproved strings) are in `docs/batches/<ID>.md`; the table below keeps one row per batch.
- Where a step says "Scribe item H-...", follow that prompt in `docs/SCRIBE_HANDOFF.md` exactly. Any **amendment** written under the step here takes precedence over the Scribe's text.
- **A builder puts one line in its row** (status, SHA or branch, and "strings unapproved: see batch file" where true) **and writes all detail to `docs/batches/<ID>.md`.** Never delete rows.
- **Messages hold only unanswered items.** Do not repeat in Messages what the batch file says.
- If a doc no longer matches the code, add a bullet under "Notes for the Scribe". Don't edit the doc yourself; the Scribe owns docs.
- Every push in this repo still gets the privacy scan (CLAUDE.md, Privacy).

## Batches

**Order of work (Blake, 2026-11-19).** R1.1 to R1.5 are merged. **F28 and F29 are done; F24 is done and F25 is mostly done (2026-11-24). Now F22.0 (SystemVerilog plan, Blake's priority), then the rest of F25, then F23.1 (FSM plan, C15 is tagged), then F27 (figure fixes), then F20, T2.3, F21.2 to F21.3, then F9 and F11 (simulator tag exists), then F8. F13 follows circuit-model C8; F22 follows C11 (engine memo); F23 follows circuit-model C15 and the R1 merge. F26 runs before launch. A second site session may work L1, then L5 (after circuit-model C17), then L2, then L3, inside `tools/logic/` and `tools/equations/` only. Archived batches: `docs/handoff-archive.md`.

| Batch | Intent | Status | Approved by Blake |
|---|---|---|---|
| M1 | MARP live: Tools page "Slides" (editor, live preview, HTML download, print to PDF). | Merged and deployed (01ff5b5), unlisted; strings unapproved: see batch file. [Detail](batches/M1.md) | 2026-12-02 |
| D1 | Deck for the remote FPGA lab funding meeting (2026-12-03); MARP, `[TO FILL]` placeholders. | Draft merged (01ff5b5), 17 slides; waits for Blake's facts. [Detail](batches/D1.md) | 2026-12-02 |
| SIM1 | Simulator: all groups through Harris and Harris ch. 5, terminal log, modern transport controls. | SIM1.1 to SIM1.5 merged (model-v0.18.0); strings unapproved: see batch file; chapter 2 to 5 example list unconfirmed. [Detail](batches/SIM1.md) | 2026-12-02 |
| WB1 | Workbench: Function analyzer disabled with a plain message for non-combinational circuits (sequential analysis is a later batch); Function and Circuit Analyzer sections stay instances of the one module; all entries populate each other through the one circuit (SystemVerilog, schematic, function, truth table); American spelling "Analyzer" everywhere | Approved 2026-12-03 with a change: sequential circuits get an FSM generator instead of a disabled message; plan in progress (branch wb1-plan); WB1.1 done on `wb1-1`, awaiting review (see docs/batches/WB1.md) |
| WB2.1 | Workbench tab bar for the six modules (plan `proposals/wb2-workbench-layout-plan.md`, step WB2.1; WB2.2 to WB2.4 later) | In review on `wb21` (see docs/batches/WB2.md) |  |
| INT1 | Function section brick fix; generate a circuit from a function in the Workbench. | Merged 2026-12-04. | Requested 2026-12-03 |
| ARR1 | Build circuit from function draws a logic array (rails, wide gates, one wide OR/AND), not a 2-input cascade. | Merged 2026-12-04. | Requested 2026-12-03 (top priority bug) |
| INT2 | Manual truth-table entry in the Workbench; integration matrix and fixes. | Merged 2026-12-04. | Requested 2026-12-03 |
| WIRE1 | Wiring fixes: drag the middle, stay connected, stretch, tees, one net highlight; diagonals by D. | Merged 2026-12-04. | Requested 2026-12-03 (top priority bug) |
| REPIN19 | Re-pin the model copy to model-v0.19.0 (buffer element); editor drops its buffer workaround. | Merged 2026-12-04. | Requested 2026-12-03 |
| INT6 | Build from function ties a constant output to a VDD or ground symbol instead of refusing. | Merged 2026-12-04. | Requested 2026-12-03 |
| SE1 | Schematic Editor connections: touching ports, pins and wire ends connect; four-way does not. | Merged (5fb3949). [Detail](batches/SE1.md) | 2026-12-02 |
| SE2 | Elements pane accordion, closed by default; tags read as LaTeX without typed `$`. | Merged (598fb98); no new strings. [Detail](batches/SE2.md) | 2026-12-02 |
| SE3 | Vertical mirror; element labels always upright. | Merged (07e2cdf); strings unapproved: see batch file. [Detail](batches/SE3.md) | 2026-12-02 |
| B1 | Boolean solver output: canonical form to minimal form, shown step by step, under the K-map and in the Function analyzer for each form | In review on `b1`, not merged; strings unapproved: see batch file. [Detail](batches/B1.md) | 2026-12-03 |
| N1 | Number systems: redesign interface and output; worked, pedagogical steps a student would write, guided by course resources | N1.1 (positional.js, Convert steps, strings) in review on `n1-1`, not merged; strings unapproved. [Detail](batches/N1.md) | 2026-12-03 |
| SV2 | SystemVerilog view looks like an IDE: colour, line numbers, line shading. | Merged; no new strings; further aids listed in batch file. [Detail](batches/SV2.md) | 2026-12-03 |
| SV3 | SystemVerilog view marks lines that have a problem (Blake's choice 2026-12-03). | Merged; strings unapproved: see batch file. [Detail](batches/SV3.md) | 2026-12-03 |
| SV4 | SystemVerilog view matches brackets and block words at the caret (Blake's choice 2026-12-03). | Merged (a2fb1fd); strings unapproved: see batch file. [Detail](batches/SV4.md) | 2026-12-03 |
| SV5 | SystemVerilog view closes brackets and quotes as you type (Blake's choice 2026-12-03). | In review on `sv5` (not merged); no new strings. [Detail](batches/SV5.md) | 2026-12-03 |
| P1 | Remove Blake's photo from every page for now (title card and any other place) | Done. Merged; photo and both image files removed from site and proposals (Blake, 2026-12-02) | 2026-12-02 |
| E1 | Element menu: draw elements from the symbol pack at pane size, not square tiles. | Waiting: 801a790, CSS-only restyle, not on main; tests and render not run. [Detail](batches/E1.md) | 2026-12-02 |
| E3 | Timing Diagram as a WYSIWYG diagram maker; plan merged, built in steps E3.1 to E3.6. | E3.1 merged (661bc23, no UI change). E3.2 merged (beta: Blake tries it). E3.3 merged (was in review on `e3-3` (ea81696, worktree `site-e33`, not merged).** Strings unapproved: see batch file. [Detail](batches/E3.md) | 2026-12-03 |
| CW1 | Conway: a panable, wrapping world with floating navigation and no native scrollbars. | CW1.4 merged; deployment requested. Strings unapproved: see batch file. [Detail](batches/CW1.md) | 2026-12-03 |
| E2 | One design language across all tools and toys: shared panels, controls, spacing, type and icons in `tools/shared/` and `themes/`; Toys and every tool use it. Queued after E1 (Blake, 2026-12-02) | Plan approved 2026-12-03 (D1-D5 as recommended); E2.1 tokens merged; E2.2 merged, look approved; E2.3 (frame.js, --ui-top, compact toy navbar) on branch e2-3, in review. [Detail](batches/E2.md) | 2026-12-02 |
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
| FX5 | A register file placed from the pack gets `addr_bits` 2 and simulates at once (`DEFAULT_PARAMS` in `tools/schematic-editor/src/doc.js`); saved circuits without it still load, drawn but not simulated. | Merged 2026-12-04. | |

---

## Reviews (updated 2026-11-20)

Five reviewers (security, engineer, code-review, aesthetic, ip-inspector) are report-only and run when Blake asks, before big milestones. They work from the private `reviews` repository, write only there (`<repo>/<agent>.md`) and never change this repository. Items Blake has decided are in `reviews/DECISIONS.md`. The Steward triages findings into batches; Blake approves.

## Notes for the Scribe

Builders: add a dated bullet when a doc no longer matches the code. Original full text of the items below: `docs/handoff-archive.md`, "Notes for the Scribe".

- 2026-11-16 (Copilot, beta timing): document in the beta and timing READMEs the calculate button, its limits (period 1, zero phase and delay, direct pulse clocks), state prompts, NAND/NOR latch, D latch and D/JK/T flip-flop calculation, manual versus calculated cells, and recalculating after editing schematic levels.
- 2026-11-13 (F5, F12, beta editor): `tools/figure-editor-beta/README.md` lacks the block element and its 21 presets, wire arrows and bus marks, element level, SVG import (circuit in exported SVGs, backdrop), the `tex-needed.js` and `check.js [dark] [wires] [saves] [blocks] [marks] [levels] [import]` commands, the `<metadata>` element in exported SVGs, and the new keys in `KEYS` (`src/app.js`).
- 2026-11-16 (T2.2, 4b0f807 and a8c89f7): timing README is a stub; document LaTeX signal and edge rendering, spacer lanes, data-signal colour controls, independent arrow-line and head controls.
- 2026-11-15 (T2.2 refinements, 5fd1c3f): document same-label level propagation, configurable level tags, full-height transitions into X/Z/data, look reset, per-shape dotted arrows, aspect-ratio locking.
- 2026-11-15 (beta timing rendering): beta edge nodes stay at transition centres; binary-to-X/Z/data transitions reach the lane boundaries; stable and standalone timing unchanged. Add to the timing README.
- 2026-11-15 (beta logic gates): AND, NAND, OR, NOR, XOR, NOT calculate outputs, including X/Z and multi-input; document how to set inputs and how computed outputs behave.
- 2026-11-15 (Copilot, beta Frame 0 and workspace): document the all-zero Frame 0, timing-derived frame refresh, level-edit sync to timing, prompt-based schematic-to-timing send, persistent controls, resizable workspaces, ten slide layouts, timing source upload, TeX node buttons, net-label defaults, transition geometry rollback.
- 2026-11-15 (Copilot, ZIP export and Frame 0): neutral Frame 0 without levels; ZIP export (schematic PNG/SVG/circuit JSON, timing PNG/SVG/WaveDrom JSON, `source.json`); level tags once per net on the longest levelled segment. Document in the beta README.
- 2026-11-15 (beta SR latch): cross-coupled NAND pairs act as active-low SR latches (set, reset, invalid, retained state, X when uninitialised). Document in the beta README.
- 2026-11-13 (F2, `figure-editor`): `tools/figure-editor/` has only a stub README; commands `copy-symbol-pack.js`, `test/run.js`, `scripts/build-sample.js` (`.js` because `quarto run` refuses `.mjs`).
- 2026-11-13 (F3.1): document the Port tool (P), Label tool (T), wire-level keys 0 1 X Z, the "?" key panel, export options (scale, label size, level tags), Copy as PNG, private theme file (browser only, `roles` only), show-drafts switch, sample `examples/full-adder-levels.*`, `copy-symbol-pack.js --ref symbols-v0.2.0`, MathJax 4.1.3 loaded from jsDelivr on first use. The `KEYS` reference page and private-theme file format are the Scribe's.
- 2026-11-15 (Copilot, beta Shift-click): `figure-editor-beta` is a copy of the stable editor plus Shift-click straight wire legs (draft `circuit/0.3`), separate `figure-editor-beta/*` storage keys; update the beta README and proposal.

## Note for the Steward

Original full text: `docs/handoff-archive.md`, "Note for the Steward".

- 2026-11-30 (Toys layout): Quarto `page-layout: full` still wraps content in `<main>`; overriding `main` or reparenting with JavaScript broke visibility and scripts. Working approach: a page-local fixed `.gol` below the fixed header, hiding only title block, margin sidebar, footer and page navigation. The 66px top offset was measured from `#quarto-header`; measure again if generalised.
- 2026-11-30 (crisp canvas): size the bitmap to CSS bounds times `devicePixelRatio`, reset the transform to CSS pixels, align cell edges to device pixels; square cell size from the shorter viewport side. Consider for other canvases.
- 2026-11-30 (theme toggle): Quarto toggles `body.quarto-light` and `body.quarto-dark` and dispatches `resize`. Toys maps these to the universal figure roles and refreshes its palette on resize; slider thumbs use `--role-accent`.
- 2026-11-30 (Toys controls): collapsible panel, square corners, hairline separators, no shadow; a possible reference for compact instrument-style controls.
