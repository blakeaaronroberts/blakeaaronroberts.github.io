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

Sync of 2026-12-03 (Pacific), written by the Steward before a context compaction. Facts only; work lives in the batches below and in `docs/batches/<ID>.md`. Dispatch history: `docs/dispatch-log.md`. Blake's inbox: `docs/UPDATES_FROM_BLAKE.md` (read at session start, triage into batches). Strings waiting: none (`docs/STRINGS_TO_APPROVE.md`).

- `main` includes: M1 (Marp Slides page), D1 (FPGA lab deck), SIM1.1 to SIM1.5 (simulator on `model-v0.18.0`, words and stateful elements), SE1 to SE3, P1, SV2 to SV5 (SystemVerilog view: colour, error marks, bracket matching, auto-close), B1 (solver steps), E3.1 to E3.3 (timing canvas, beta), WB1.1 (Analyzer spelling, sequential message), FX1b, FX2 (wire layer, lane rename to net label), N1.1 (conversion steps model, no UI), HF4 (handoff slimmed), E2.1 (tokens) and E2.2 (components sheet, icons, specimen page `tools/specimen/`, look approved 2026-12-03). Pins: `symbols-v0.5.2`, `model-v0.18.0`.
- INT1 and INT2 merged 2026-12-03 (top priority: suite integration). Function section works on any circuit and builds a circuit from a function; truth tables can be typed in the Workbench and the circuit follows them until hand-edited. Integration matrix in `docs/batches/INT2.md`: 36 work, 2 broken, 14 missing of 52. Ranked remainder there: timing pane has its own separate truth table, "Open in Workbench" from standalone tools, Algebra as a source. Paused work (E2.3b text sizes on `e2-3b`, FX4 browser baseline on `fx4`, E2.4 onward, WB2.1, N1.2, M2.x, FX3, circuit-model `circuitToFsm`) resumes after Blake picks the next integration items.
- Order, decided: FX4 and E2.3 merge, then WB2.1 (Workbench tabs), E2.4 (logic tools), E2.5 (editors; E1 element menu folds into it), E2.6 to E2.9. In parallel as slots free: N1.2 to N1.6 (number systems steps), M2.1 to M2.7 (Marp with figures, layouts and the Edit-figure drawer), WB2.2 to WB2.4, E3.4 to E3.6, FX3 (one Undo for lane rename and net label), a circuit-model batch `circuitToFsm` (builder-model) before WB1.2 to WB1.4 (FSM generator), SIM1.6 (word editing, deferred by Blake).
- Plans merged with Blake's decisions recorded: E2 (D1 to D5), E3, N1, M2 and WB1 (Steward chose recommended options as Blake delegated), WB2. Blake can overturn any of them.
- Blake owes: review the specimen page was approved; nothing else waiting. The Dec 3 meeting deck is handled by Blake.
- Known: `sri.js --check` needs a render; some builder worktrees (`site-sim14`, `site-wb11`) may remain locked on Windows; `sv_crosscheck` cannot run locally (needs Verilator, CI only). Push to `main` is allowed by Blake with his notes file included; merges are made by the Steward after Blake approves them in a prompt. Rebase pulls flatten merge commits; check `git status` for a conflict before pushing.
- Other items: stale rows F10, F18, F19 (batch files say finished), E1 (801a790 not on main, deferred into E2.5), F22.1c, F22.4, T-fix, HF1 to HF3 are not reconciled with the code. Docs pass by the Scribe is deferred until the end of the week or next (Blake): docs/skills cards (simulator still says v0.16.0), `HOW_TO_add_a_simulator_model.md`, `DECISIONS.md` and `CHANGELOG.md` re-pin entries.

## Messages
## Steward state (2026-12-11, checkpoint; remove after restore)
- Agent running: ER6.0 (builder-logic, worktree ../blakeaaronroberts.github.io-er60, branch er60 cut from er6; ER v2 reader in logic core plus Doc Generator autofill). Waiting for its report; then ask Blake to merge.
- Merged locally, NOT pushed (privacy scan first): FX6, FX7, plan docs SHELL1, ER6, FSM2 (proposals/*-plan.md), row audit statuses.
- Blake's plan decisions are in docs/batches/SHELL1.md, ER6.md, FSM2.md. Not dispatched yet: SHELL1.1 onward (ux-designer pass before 1.3), ER6.1 to 6.7 (after ER6.0), FSM2.1 to 2.7 (logic steps; fsm/0.2 needs builder-model), DG2 (Proposed).
- Open for Blake: ER6 D1 (check IEEE 1233 vs ISO/IEC/IEEE 29148 property names on OSU copy); F11, F21, F22, F23, F24, F25, L2, L5, U1, T2 re-statused to In progress per audit.
- Hand-back count reset to 0.

2026-12-11 Steward | Decisions (Blake) on workbench domains recorded in docs/batches/EMB1.md: Digital single-circuit first with Comb/Seq mode; System = ER, Block+Interface, Doc Generator, Slides; FSM in Digital and standalone; Canvas test after SHELL1.
2026-12-11 Steward | Decision (Blake): Doc Generator uses one default outline for all documents; per-class outlines no longer awaited. Later: DG2 outline editing and adding outlines.
2026-12-11 Steward | Gameplan change: ER6 proposed (plan first): streamline the ER tool to short sentences (builder plus checker), grouped by customer requirement; supersedes extra ER fields. Not dispatched.
2026-12-11 Steward | Gameplan change: SHELL1 proposed (plan first): shared editor shell for Schematic, Block, Interface, FSM; precedes FSM2 build. Not dispatched.
2026-12-11 Steward | Gameplan change: FSM2 proposed (plan first) to extend fsm-editor; decisions in docs/batches/FSM2.md. Not dispatched.
2026-12-11 Steward | Resume: no agents running. Merged and pushed: SP2, SP3 (render checks RC1 to RC3 clean). Open defaults: fixture key test fix deferred (Blake: later); stale handoff rows unreconciled. Next three: (1) per-class outlines from Blake; (2) figures.test.js:36 fixture fix; (3) ER5 link to Block Diagram. Gameplan change: Slides draws and exports show: slide; schematic-editor gained slideopts.js.
2026-12-11 Steward | Later (Blake): tools/figure-editor/test/figures.test.js:36 writes the slide under annotations["schematic-editor"]; real key is "figure-editor" (annotations.js:14). Fix the fixture and add a real-key test.
2026-12-11 Steward | RC1 render check clean: render ok (34 pages), doc-generator, requirements, block-diagram, fsm-editor, interface-definition pages present, sri and privacy clean, tests 33 and 20 pass. Blake approved DG1 and ER strings and word list, kept TABLE I caption and red TODO marker on.
2026-12-11 builder-editor -> Steward | SP2 done on sp2: Slides draws `show: slide` through new `slidePart` in figure-editor figures.js; timing options extracted to schematic-editor slideopts.js (app.js now calls it). Tests: figure-editor 134, schematic-editor 542, slides 93, shared 311, timing 177, privacy clean. No render. Decision for Blake: should the Slides deck export (M2.7) now write `show: slide` for a custom layout, instead of a note?
2026-12-10 Steward | Resume: no agents running. Merged and pushed: DG1, SP1, SCH2 scenario rerun, CARDS7 to CARDS9 (cards-check clean). Open defaults: DG1 unrendered, strings unapproved; red TODO marker on by default; specimen links requirements.css. Next three: (1) Blake renders and checks Doc Generator; (2) slidePart fix; (3) per-class outlines from Blake. Gameplan change: Documentation Generator built; specimen has requirements controls; cards cover doc-generator and requirements.
2026-12-10 Steward | Resume: merged SCH2, IF2, IF3, ER1 to ER4 (3e6abda and later); FE1 merged; no agents running. Open defaults: LaTeX caption forced "TABLE I" pending Blake; word list and ER strings unapproved; main not pushed. Next three: (1) merge fe1 then slide-view slidePart; (2) specimen entries for kind card and trait meter; (3) Documentation Generator when Blake supplies documents. Gameplan change: Engineering Requirement tool built; interface types and props persist.
- 2026-12-10 21:00 | builder-editor -> Steward | DG1 done on dg1 (8781c76). Requirements page mounts with no storage, so ER autofill needs its JSON loaded in the tool. Outside my paths, minimal: boundary.test.js module list gained doc-generator. New strings unapproved (src/strings.js). Presets: system-doc, block-doc (inferred), jd1. Not browser-checked.
2026-12-10 Steward | Resume: EC1, EMB1, FSM1, IF1, REG1, SCH1, SCH1.5, SL1.1, CARDS5, CARDS6a and CARDS6b merged to main (e50a777 and later). No agents running. Blake approved all 36 strings in docs/approvals/ui-strings.md (FSM1 and IF1 strings accepted as defaults). Simulator stays out of the shared TOOLS list for now. Open: EMB1.11 Canvas iframe test; schematic pointer, export and status-line migration onto the editor core; Features 3 and 4 wait for Blake's documents.
2026-12-10 Steward | Gameplan change: modularity update merged to main; slides destroy() fixed; 36 UI strings approved; cards carry owner, status and stale-after fields. Next three dispatches: schematic migration to editor core, EMB1.11 iframe test, then Features 3 and 4 once Blake supplies documents.
2026-12-10 Steward | Resume: no agents running. Render and test steps for Blake are in FOR_BLAKE.md. EC1 (editor core), FSM1, IF1, REG1 and SCH1 (partial) are merged into local branch `ec1` in /home/user/site-ec1, NOT main; all deno suites green. EMB1 is on local branch `emb1` (/home/user/site-emb1), unmerged. Open defaults: schematic pointer, export and status line left unmigrated; ~40 new strings unapproved (docs/batches/EC1.md, EMB1.md, hand-backs). Next three: (1) on a Quarto machine: render, sri check, 67 browser scenarios, then merge ec1 and emb1; (2) schematic pointer/export migration with scenarios; (3) EMB1.11 Canvas iframe test. ER tool and Doc Generator wait on Blake. Gameplan change: editor core and three tools on it; Block Diagram, FSM and Interface registered.
2026-12-09 Steward | Resume: all merged and live to b91919a (TM3, TM4, NB2, NB3, EX1C, EX1D, FN1-5, BD1, BD2, E2.5, E2.6, IC1, EM1); headless suite clean as of FN5, full rerun not done. No agents running. Next: Junior Design tools (Block/Interface Definition first), BD1 architecture report, startup task 8, TikZ site-wide. Blake to try live site: Timing canvas, icons in both modes, Block Diagram, titles. UPDATES_FROM_BLAKE.md cleared for new input.
2026-12-09 Steward | Resume: all merged and live to 9f6bfa2 (TM3, TM4, NB2, NB3, EX1C, EX1D, FN1-3, BD1, BD2, E2.5, E2.6, IC1, EM1). Running: FN4 on fn4 (13 headless failures). Next: Junior Design tools (Block/Interface Definition first), BD1 architecture report, TikZ site-wide. Blake to try the live site.
2026-12-07 Steward | Resume: EX1 pushed and live (911e359); 1393 tests and privacy scan pass. No agents running. Gameplan for Blake is docs/GAMEPLAN.md. Next: E2.5, NB2, EX1C.
2026-12-07 Steward | Resume: EX1 on `ex1a` (28f0bbf): TeX maths and Markdown/TeX copy switch done, not merged or pushed. No agents running. Open for Blake: try the buttons, approve wording, merge. Output-actions card needs the switch behaviour. Later: EX1C, EX1D, EX1E typed inputs, real diagram formats.
2026-12-07 Steward | Resume: EX1 on `ex1a` (9f2d340), lossy exports fixed, not merged or pushed. No agents running. Open for Blake: TeX maths in Boolean-forms and solver Markdown, button wording, merge. Add tools/shared/src/logic/blocks.js to the logic library card.
2026-12-07 Steward | Resume: EX1A and EX1B reconciled with main on `ex1a` (.worktrees/ex1a, 934018c), not merged or pushed. No agents running. Open for Blake: fix conversion gaps before merge or accept them. ex1a handoff note is in stash@{0}. 10 browser scenarios fail, builder reports the same on main.
2026-12-07 Steward | Resume: TM1 merged and pushed (87c96f6). No agents running. EX1A (.worktrees/ex1a) and EX1B (.worktrees/ex1b) hold uncommitted work; EX1A touches tools/timing/src/app.js, so reconcile with TM1. Untracked, left alone: AGENTS.md, .agents, .codex, docs/UPDATES_FROM_BLAKE.md, docs/.json, EX1 card edits. Next three: EX1 builders, E2.5, NB2. Open: TM1 browser scenarios not run.
2026-12-07 Steward | Gameplan change: TM1 timing size controls, tick grid, one transition slope, signals start at tick 0.
2026-12-04 16:00 | Steward -> Blake | EX1 approved by your request; builders will add low-profile Copy/Export controls to every generated state in tools, with real LaTeX, Markdown, SVG and PNG conversions. Toys excluded per your reply. EX1A (editor/shared control) and EX1B (logic formats and tools) are first; two concurrent builders maximum.
2026-12-04 Builder-editor | E3.5 in review on `e3-5` (56fe12d, worktree site-e35, not merged): Edit tab retired in the beta (circuit row and Title and ticks moved into Diagram), sticky names, touch grips, 375 px layout, aria-describedby. Timing 150, editor 513, shared 221, figure-editor 101, privacy and sri clean; full browser run: only fnbuild fails. scenarios.js (outside my paths) edited, please review. Decision: show grips with a mouse too?
2026-12-04 Builder-editor | E3.4 in review on `e3-4` (0052418, worktree site-e34, not merged): drag changes and the end handle, ruler step, Add/Remove step, arrows by drag with strip (shape, label, remove). All suites pass, browser timingEdit/timingCanvas/timingText pass; strings unapproved in batches/E3.md. Decision: mouse hit tolerance 4 px for changes; keep or 2?
2026-12-04 Steward | Resume: all pushed to origin/main. Merged this session: WB2.2, WB2.3, WB2.4, CARDS4, NB1, E3.4, E3.5, E3.6, E2.4 (plus timing now declares shared format `trace`). No agents running. Open for Blake: WB2.4 `data-fit` vs a wrapper element for true container queries; full browser run for WB2.4 unfinished (targeted wbcontainer/wbrail/wbsplit/wbtabs pass); E2.4 card/solver labels in micro caps mono (confirm or revert); E3.6 underscores in step labels; E3.5 edited scenarios.js unreviewed; svyosys fails under load only. Next three: E2.5 (editors, folds E1 element menu), NB2 (project name in shell title, drop Figure pane), E2.6. Branch e2-3b (../site-e23) paused. Privacy scans were waived for 2026-12-04 only; run one before the next launch push.
- Resume (2026-12-05): K-map LaTeX hotfix merged and live (a099e46): K-map page select + Data section of the Schematic Editor export. Code now in tools/shared/src/logic/kmapmap.js and kmaplatex.js (old kmap paths re-export). Open: TikZ not compiled, wrapped groups on 4 inputs unchecked, one kind at a time on the K-map page. No agents running.
2026-12-04 Steward | Gameplan change: merged WB2.2-2.4 (Workbench tabs, split, rail, per-tab toolbar), NB1 (export names), E3.4-3.6 (timing, trace to diagram), E2.4 (logic tools on shared design language), CARDS4; timing now reads shared format `trace`. Scribe card refresh due.
Two-way channel between the Steward and this repository's builder, so Blake does not have to relay. Newest on top. One line each: `YYYY-MM-DD HH:MM | from -> to | text`, at most three sentences. Messages hold only unanswered items: once answered or merged, a message moves to `docs/handoff-archive.md`; detail goes in `docs/batches/<ID>.md`. The builder commits only this file to `main`. Read this block at the start of a session and whenever Blake says "check messages". Nothing private goes in it. For another repository, write to the Steward, who forwards it.
2026-12-04 16:00 | builder (WB2.2) -> Steward | WB2.2 in review on `wb2-2` at 4c814b9 (not merged): draggable divider (20 to 80, drag, keys), Split menu, Ctrl+, side by side from 1024 px, stacked below, one module under 600, pair restored on reload; scenario `wbsplit`, card host.md updated. Tests: figure-editor 101 and schematic-editor 503 pass; full browser run only the known fnbuild light 1280 failure; privacy scan and sri clean. Skipped: "Step changes a wire level in the schematic" (simulator does not drive schematic levels today); new strings unapproved (list in docs/batches/WB2.md). Decision for Blake: should the simulator drive wire levels in the schematic pane (a separate feature) or is the pair of panels enough for Simulate?
2026-12-04 builder (WB2.4) -> Steward | WB2.4 in review on `wb2-4` at e6b48d4 (not merged): toolbar groups per tab (no Tool on Simulator), width rules from `data-fit` on `.fe` (not a true @container: needs a wrapper), Schematic Editor page has the rail, one refit when the flyout pushes, scenario `wbcontainer` (all pass). Tests: unit 102 and 524 pass; privacy scan and sri clean. Full browser run NOT finished: a first run hit a port collision with another worktree (invalid), a rerun on port 9871 was still going; `svyosys` passes alone (likely a load race). `?embed=1` is a toys feature, untouched. Decision for Blake: accept `data-fit` or want a wrapper element for true container queries?

Older messages, and the open decisions for Blake in them, are in `docs/handoff-archive.md` (section "Archived 2026-12-03").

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
| DG1 | Documentation Generator: outline builder, Markdown sections, autofill from Block Diagram, Interface and ER tools, project-zip persistence, .tex plus figures zip. | Merged to main 2026-12-10 (84b3900); not rendered, strings unapproved. [Detail](batches/DG1.md) | 2026-12-10 |
| M1 | MARP live: Tools page "Slides" (editor, live preview, HTML download, print to PDF). | Merged and deployed (01ff5b5), unlisted; strings unapproved: see batch file. [Detail](batches/M1.md) | 2026-12-02 |
| SP2 | Slides draws `show: slide` (`slidePart` in the Figure Editor's `figures.js`). | Done; closed by Blake 2026-12-11 (SP3 carries export, merged a20408e). [Detail](batches/SP2.md) | 2026-12-11 |
| M2.1 | Marp step 1: shared slide layout geometry, `figure-ref.js`, `svg-png.js`; refactor, no behaviour change. | Merged 2026-12-04. [Detail](batches/M2.md) | |
| M2.2 | Marp step 2: DOM-free `figures.js` for every Workbench part; Workbench loads and saves `wavedrom`. | Merged 2026-12-04. [Detail](batches/M2.md) | |
| D1 | Deck for the remote FPGA lab funding meeting (2026-12-03); MARP, `[TO FILL]` placeholders. | Draft merged (01ff5b5), 17 slides; waits for Blake's facts. [Detail](batches/D1.md) | 2026-12-02 |
| SIM1 | Simulator: all groups through Harris and Harris ch. 5, terminal log, modern transport controls. | SIM1.1 to SIM1.5 merged (model-v0.18.0); strings unapproved: see batch file; chapter 2 to 5 example list unconfirmed. [Detail](batches/SIM1.md) | 2026-12-02 |
| WB1 | Workbench: Function analyzer disabled with a plain message for non-combinational circuits (sequential analysis is a later batch); Function and Circuit Analyzer sections stay instances of the one module; all entries populate each other through the one circuit (SystemVerilog, schematic, function, truth table); American spelling "Analyzer" everywhere | Approved 2026-12-03 with a change: sequential circuits get an FSM generator instead of a disabled message; plan in progress (branch wb1-plan); WB1.1 done on `wb1-1`, WB1.2 to WB1.4 merged 2026-12-04 (see docs/batches/WB1.md) |
| WB2.1 | Workbench tab bar for the six modules (plan `proposals/wb2-workbench-layout-plan.md`, step WB2.1; WB2.2 to WB2.4 later) | Merged 2026-12-04; strings unapproved: see batch file. [Detail](batches/WB2.md) |  |
| EX1 | Low-profile icon Copy and Export controls for every generated output stage in site tools; LaTeX, Markdown, SVG and PNG with real conversions; Toys excluded. | Pushed and live (911e359); awaiting Blake review of the buttons. Real diagram formats later. EX1C simulator and EX1D Slides queued. [Detail](batches/EX1.md) | Requested 2026-12-04 |
| TM3 | Timing Diagram: signal values can change on half and quarter cycles. | Merged and pushed 2026-12-09 (d4413f5), deployed without review; hscale 2 chosen. [Detail](batches/TM3.md) | 2026-12-08 |
| TM2 | Timing Diagram: title/tick and logic-level controls out of the editor; option for tick labels above grid lines. | Merged and live (6ea49fc), deployed without review; unapproved string "Tick labels above grid lines". [Detail](batches/TM2.md) | 2026-12-08 |
| TM1 | Timing Diagram: image and label size controls, grid line at each tick, smooth transitions between all levels. | Merged and pushed (87c96f6). [Detail](batches/TM1.md) | Requested 2026-12-07 |
| INT1 | Function section brick fix; generate a circuit from a function in the Workbench. | Merged 2026-12-04. | Requested 2026-12-03 |
| ARR1 | Build circuit from function draws a logic array (rails, wide gates, one wide OR/AND), not a 2-input cascade. | Merged 2026-12-04. | Requested 2026-12-03 (top priority bug) |
| INT2 | Manual truth-table entry in the Workbench; integration matrix and fixes. | Merged 2026-12-04. | Requested 2026-12-03 |
| WIRE1 | Wiring fixes: drag the middle, stay connected, stretch, tees, one net highlight; diagonals by D. | Merged 2026-12-04. | Requested 2026-12-03 (top priority bug) |
| REPIN19 | Re-pin the model copy to model-v0.19.0 (buffer element); editor drops its buffer workaround. | Merged 2026-12-04. | Requested 2026-12-03 |
| INT6 | Build from function ties a constant output to a VDD or ground symbol instead of refusing. | Merged 2026-12-04. | Requested 2026-12-03 |
| SE1 | Schematic Editor connections: touching ports, pins and wire ends connect; four-way does not. | Merged (5fb3949). [Detail](batches/SE1.md) | 2026-12-02 |
| SE2 | Elements pane accordion, closed by default; tags read as LaTeX without typed `$`. | Merged (598fb98); no new strings. [Detail](batches/SE2.md) | 2026-12-02 |
| SE3 | Vertical mirror; element labels always upright. | Merged (07e2cdf); strings unapproved: see batch file. [Detail](batches/SE3.md) | 2026-12-02 |
| B1 | Boolean solver output: canonical form to minimal form, shown step by step, under the K-map and in the Function analyzer for each form | Merged; strings unapproved: see batch file. [Detail](batches/B1.md) | 2026-12-03 |
| N1 | Number systems: redesign interface and output; worked, pedagogical steps a student would write, guided by course resources | N1.1 merged. N1.2 to N1.6 merged 2026-12-04; strings unapproved. [Detail](batches/N1.md) | 2026-12-03 |
| SV2 | SystemVerilog view looks like an IDE: colour, line numbers, line shading. | Merged; no new strings; further aids listed in batch file. [Detail](batches/SV2.md) | 2026-12-03 |
| SV3 | SystemVerilog view marks lines that have a problem (Blake's choice 2026-12-03). | Merged; strings unapproved: see batch file. [Detail](batches/SV3.md) | 2026-12-03 |
| SV4 | SystemVerilog view matches brackets and block words at the caret (Blake's choice 2026-12-03). | Merged (a2fb1fd); strings unapproved: see batch file. [Detail](batches/SV4.md) | 2026-12-03 |
| SV5 | SystemVerilog view closes brackets and quotes as you type (Blake's choice 2026-12-03). | Merged 2026-12-03; no new strings. [Detail](batches/SV5.md) | 2026-12-03 |
| P1 | Remove Blake's photo from every page for now (title card and any other place) | Done. Merged; photo and both image files removed from site and proposals (Blake, 2026-12-02) | 2026-12-02 |
| E1 | Element menu: draw elements from the symbol pack at pane size, not square tiles. | Waiting: 801a790, CSS-only restyle, not on main; tests and render not run. [Detail](batches/E1.md) | 2026-12-02 |
| E3 | Timing Diagram as a WYSIWYG diagram maker; plan merged, built in steps E3.1 to E3.6. | E3.1 merged (661bc23, no UI change). E3.2 merged (beta: Blake tries it). E3.3 merged. E3.4 merged. E3.5 in review on `e3-5` (56fe12d, worktree `site-e35`, not merged). Strings unapproved: see batch file. [Detail](batches/E3.md) | 2026-12-03 |
| CW1 | Conway: a panable, wrapping world with floating navigation and no native scrollbars. | CW1.4 merged; deployment requested. Strings unapproved: see batch file. [Detail](batches/CW1.md) | 2026-12-03 |
| E2 | One design language across all tools and toys: shared panels, controls, spacing, type and icons in `tools/shared/` and `themes/`; Toys and every tool use it. Queued after E1 (Blake, 2026-12-02) | Plan approved 2026-12-03 (D1-D5 as recommended); E2.1 tokens merged; E2.2 merged, look approved; E2.3 (frame.js, --ui-top, compact toy navbar) on branch e2-3, in review. [Detail](batches/E2.md) | 2026-12-02 |
| F4 | Figure editor options before launch: grid, whole-figure line weight (thin, regular, bold) and a dark theme, saved with the figure | Open | 2026-11-13 |
| F8 | Figure editor: box select, copy and paste, align and distribute, label editing, shortcuts | Open | 2026-11-13 |
| F10 | Figure editor: slide frame for arranging the schematic and timing diagram | Done (folded into F19). | 2026-11-13 |
| F9 | Figure editor: play a scenario, timing diagram linked to the wires | Open | 2026-11-13 |
| F11 | Figure editor: animated SVG, animated PNG and per-transition exports | In progress; open: animated SVG/APNG (F11.1, F11.3) (audit 2026-12-11). | 2026-11-13 |
| F13 | Figure editor: KiCad import | Open | 2026-11-13 |
| F14 | Promote the beta editor to stable | Done. | 2026-11-13 |
| T2 | Timing tool: transition timing, arrows between transitions, per-transition exports | In progress; open: T2.3 per-transition export (audit 2026-12-11). | 2026-11-13 |
| F18 | One stable Figure Editor with a minimisable Timing pane | Done. | 2026-11-14 |
| F19 | Slide export: sizes, regions, layouts, parts and whole | Done. | 2026-11-14 |
| F20 | Frames: frame window or playhead, per-frame export | Open | 2026-11-14 |
| F21 | N-input and N-output variants and a calmer Elements pane | In progress; open: F21.2 search/recents, F21.3 tests (audit 2026-12-11). | 2026-11-14 |
| F22 | SystemVerilog in the Figure Editor (blocked on C11; import runs in the browser only if the C11.0 spike passes, otherwise the editor loads the importer's JSON) | In progress; open: F22.1 import, F22.1c, F22.4 (audit 2026-12-11). | 2026-11-14 |
| L1 | Logic mini-tools: truth table, K-map, SOP and POS, Boolean solver | Done; 5/6-input K-map deferred by Blake. | 2026-11-14 |
| L5 | Circuit analyser: from a drawn circuit (later also SystemVerilog) say whether it is fully combinational and, if so, show truth table, minterms and maxterms, SOP, POS, minimal forms and LaTeX (Blake's request, 2026-11-23; modelled on his ModelSim `module_generic.do`) | In progress; open: L5.5 send-to, draft not approved (audit 2026-12-11). | 2026-11-23 |
| L2 | Converters from chapters 1 to 5 | In progress; open: L2.2 IEEE754, L2.3, L2.4 (audit 2026-12-11). | 2026-11-14 |
| L3 | Equation library, core 100 to 300 level | Open | 2026-11-14 |
| U1 | First run: a quieter pre-launch page, a release home where Projects, Explorations and Tools sit side by side, and a Figure Editor that asks how to start and shows a short tour | In progress; open: U1.2, U1.3, U1.6 (audit 2026-12-11). | 2026-11-24 |
| F30 | Small logo for browser tabs (favicon), light and dark; the design is shown to Blake before it goes live. Soon (Blake, 2026-11-28) | Open | 2026-11-28 |
| F24 | Editor uses scenario `initial` and `force` (circuit-model C14) instead of its own hand-set Frame 0 values | In progress; open: F24.4 adapter fixes, F24.5 handover (audit 2026-12-11). | 2026-11-19 |
| F25 | Hardening and records from the 2026-11-20 reviews: CI gates, privacy scan, integrity hashes, housekeeping, licence table | In progress; open: F25.5 licence table, F25.1 unconfirmed (audit 2026-12-11). | 2026-11-20 |
| F26 | Self-host fonts, MathJax, WaveDrom and DigitalJS (before launch) | Open (before launch) | 2026-11-20 |
| F27 | Figure fixes from the Aesthetic review: K-map page, DigitalJS plate, editor demo | Open | 2026-11-20 |
| F23 | FSM tool: state diagram, transition table and equations kept in sync (waits for circuit-model C15) | In progress; open: table/equations/run views; see FSM2 (audit 2026-12-11). | 2026-11-19 |
| R1 | Reconcile the Copilot beta into modular tools: Schematic Editor (drawing pane) and Figure Editor (composite), one copy of the code, simulator from circuit-model | Done (likely); R1.1 inventory row moot. | 2026-11-19 |
| FX3 | One Undo and Redo for a lane rename and its net label (timing pane linked to the editor history). | Merged 2026-12-04. | |
| PX1 | Plan: import a whole project (ZIP with `project.json`) and a professional export window; PX1.1 to PX1.6. | PX1.1 to PX1.5 merged 2026-12-04 (PX1.6 docs by Scribe); open decisions for Blake in `docs/handoff-archive.md`. | |
| EC1 | Plan a shared editor core extracted from the schematic `app.js`; rebuild the block editor on it; FSM and Interface tools follow. Plan only. | Merged to main 2026-12-10 (e50a777 and later); editor core, block editor on createEditor. Schematic pointer/export/status line migrated by SCH2 (at review). [Detail](batches/EC1.md) | 2026-12-10 |
| EMB1 | Plan: every tool embeddable (Canvas); Workbench split into Digital, Analog, System domains with mode selector. Plan only. | Merged to main 2026-12-10; EMB1.11 Canvas iframe test and browser/render checks still owed. [Detail](batches/EMB1.md) | 2026-12-10 (override) |
| SP3 | Slides deck export (M2.7) writes `show: slide` for custom layouts instead of the "not carried" note. | Merged to main 2026-12-11 (a20408e); render check RC3 clean; custom slide round-trips (saved at annotations["figure-editor"].slide). [Detail](batches/SP3.md) | |
| SCH2 | Schematic editor: pointer, export and status line onto the editor core; pure refactor. | Merged to main 2026-12-10 (c7b86ef); scenario rerun clean except known `saves` (storage-blocked, pre-existing). [Detail](batches/SCH2.md) | Blake 2026-12-10 |
| SL1.2 | Slides: real mount/destroy tests. | Merged 2026-12-10 (36542f4); 5 tests, no source change. Browser scenario for drawer/editor paths queued as SL1.3. [Detail](batches/SL1.2.md) | Blake 2026-12-10 |
| SL1.3 | Slides: browser scenario for drawer and editor paths. | Merged 2026-12-10 (566e4c4); `tools/slides/test/browser/check.js`, needs a rendered site. [Detail](batches/SL1.3.md) | Blake 2026-12-10 |
| IF2 | Interface Definition: real interface types, properties, presets from docs/inbox/interfaces.md. | Merged 2026-12-10 (743948c); codes smech/dmech/sw/data and strings unapproved: see batch file. [Detail](batches/IF2.md) | Blake 2026-12-10 |
| ER1 | Engineering Requirement tool plan (proposals/er1-engineering-requirement-plan.md). | Plan merged 2026-12-10, decisions in batch file. ER2 to ER5 follow. [Detail](batches/ER1.md) | Blake 2026-12-10 |
| ER2 | ER core: model, traits, draft word list. | Merged 2026-12-10; word list awaits Blake approval. [Detail](batches/ER2.md) | Blake 2026-12-10 |
| ER3 | ER tool UI. | Merged 2026-12-10. Specimen entries for kind card and trait meter still owed (markup in batch file). [Detail](batches/ER3.md) | Blake 2026-12-10 |
| ER4 | ER exports and page. | Merged 2026-12-10; LaTeX caption choice pending. [Detail](batches/ER4.md) | Blake 2026-12-10 |
| IF3 | Persist interface props (block-diagram 0.2). | Merged 2026-12-10. [Detail](batches/IF3.md) | Blake 2026-12-10 |
| FE-DESTROY | Figure Editor, Schematic and Timing destroy(). | Merged 2026-12-10 (FE1). | Blake 2026-12-10 |
| SAVES1 | saves scenario fix. | Merged 2026-12-10 (FE1). | Blake 2026-12-10 |
| FSM1 | FSM editor (Feature 1) on the EC1 core, worktree site-fsm1, branch fsm1. | Merged to main 2026-12-10. Strings approved 2026-12-10. | 2026-12-10 |
| IF1 | Interface editor (Feature 2) on the EC1 core, worktree site-if1, branch if1. | Merged to main 2026-12-10. Strings approved 2026-12-10. | 2026-12-10 |
| BUG1 | Bugs from Blake (2026-12-09): (1) light and dark modes wrong in the timing diagram, inspect the whole site; (2) left sidebar controls get stuck when navigating back and forth; (3) Diagram steps and Edit steps must be one shared value so signals can be edited past the Edit-view count. | Merged and live 2026-12-09 (0a97c2f); sidebar fix unverified in a browser. | 2026-12-09 |
| NB2 | Project name in the shared shell title (edit it; generates the lowercase_underscore file name); drop the Figure pane. Source: `docs/UPDATES_FROM_BLAKE.md`. Scope decided 2026-12-09: every tool. | Merged and live 2026-12-09; NB3 added titles to Timing, simulator and Slides with export names following the title. | 2026-12-09 |
| TM4 | Merge Timing Edit and Diagram views; truth table moves into Function. | Merged 2026-12-09 (a59ff86); FN3 fixed the canvas collapse it caused. | 2026-12-09 |
| EX1C / EX1D | Copy/Export in the simulator and Slides. | Merged and live 2026-12-09. | 2026-12-09 |
| FN1 / FN2 / FN3 | Function tab truth table; headless scenario fixes; Timing canvas height fix and stale scenarios. | Merged and live 2026-12-09 (2ee658e). | 2026-12-09 |
| FN4 | Clear the 13 headless failures left after FN3 (timingEdit 375, timingText offset and persisted sizes, null elements, six-undos, wbrail). | Merged 2026-12-09; FN5 fixed the last failure (stale fnbuild undo expectation). | 2026-12-09 |
| BD1 / BD2 | Block Diagram model, page and Workbench tab; typeset edge labels; shared STORAGE_KEYS. | Merged and live 2026-12-09 (a59ff86). | 2026-12-09 |
| E2.5 / E2.6 | Shared editor design language (ink, not accent, for selected states). | Merged and live 2026-12-09 (a3d54db, 6c0addd). | 2026-12-09 |
| NB3 | Editable titles in Timing, simulator, Slides; Timing default tick 24; export names follow the title. | Merged and live 2026-12-09 (5d70989). | 2026-12-09 |
| IC1 | Icons: favicon (AND gate), 8 Workbench tab icons, 12 rail icons. | Merged and live 2026-12-09 (45a0e0f). | 2026-12-09 |
| EM1 | Embeds script no longer throws on a partial render. | Merged and live 2026-12-09 (9f6bfa2). | 2026-12-09 |
| FSM2 | FSM tool full authoring and generation: tables, equations, encodings, FF types, circuit, SystemVerilog, timing, worked steps. Plan first. | Plan done (6dca8f4 on `fsm2`, 13 steps); decisions recorded; FSM2.1 to 2.7 not dispatched. [Detail](batches/FSM2.md) | Blake 2026-12-11 (plan) |
| SHELL1 | One shared editor shell and symbol system (schematic as reference) for Schematic, Block, Interface, FSM; Workbench modules. Plan first. | Plan done (a9de923 on `shell1`, 12 steps); decisions recorded; build not dispatched. [Detail](batches/SHELL1.md) | Blake 2026-12-11 (plan) |
| DG2 | Doc Generator: edit outlines and add new outlines (default outline applies to all documents until then). | Proposed. | Blake 2026-12-11 (later) |
| ER6 | Streamline the Engineering Requirement tool: sentence builder plus live checker, grouped by customer requirement, optional fields collapsed. Plan first. | Plan done (b1e56ff on `er6`, 8 steps); decisions recorded; ER6.0 needs builder-logic first; build not dispatched. [Detail](batches/ER6.md) | Blake 2026-12-11 (plan) |
| FX6 | figures.test.js slide fixture uses key "figure-editor"; add real-key test. | Merged to main 2026-12-11 (not pushed); figure-editor 135 pass. Open: reader merges all annotation keys (schematic-editor/src/annotations.js:25). [Detail](batches/FX6.md) | Blake 2026-12-11 |
| FX7 | Annotation reader filters by owner key (schematic-editor/src/annotations.js:25) so a wrong key is ignored; add tests. | Merged to main 2026-12-11 (not pushed). [Detail](batches/FX7.md) | Blake 2026-12-11 (choice) |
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
