# Updates

## Description

This is the new update file from Blake. It will be edited live on the repo from now on, so Blake can give updates from work and home. It is structured as so:

1.  Startup Tasks
    - This section are tasks that should be done right away. They relate to workflow management, so they should be taken into account before performing any routine tasks, upcoming batches, action items int his document, etc.
2.  Bugs
    - This is a section where I describe bugs I find while using the site. They must be moved to top priority and remedied immediately.
3.  Features
    - This is section where I describe new features that I would like implemented. These should be triaged into the current gameplan/workflow in a strategic position. If there is a later batch that they fit best with, put them there.
4.  Other
    - This is a section for miscellaneous items. They don't necessarily have specific priority. They should be placed into the workflow in the most convenient possible place.

## Startup Tasks

1. I moved the two tasks left in features to the triage section. You need to clean those up and make sure you are doing that every time you process this document. 
2. 

## Bugs

1. 

## Features

1. 

## Other

1.  

## Triage

Move items here when they are in progress. When completed, delete them from this file (the old text stays in git history).

- Triage (Steward, 2026-12-11), Approved by Blake 2026-12-11, queued, none dispatched: Bug 1 workbench tab fuzz (bigger favicons, subtler selected style, font review by ux-designer, check for small-size pixel tearing) = WBFX1. Bug 2 left rail single-select (one item selected, others unhighlighted and cleared) = WBFX2. Feature 1 shell on every tool, dockable in a workbench, embeddable with interfaces disconnected = SHELL2 (plan first). Feature 2 three workbenches (digital, analog, system) with placeholders, circuits/systems switch, digital/analog sub-selector, no Block tab in digital = WB3 (plan first, folds EMB1 domains). Feature 3 legacy timing edit options in workbench timing editor = TM5. Feature 4 code entry sitewide class, timing source matches SystemVerilog entry = CODE1. Feature 5 status report on simulator waveforms = owed to Blake.
- Triaged (Steward, 2026-12-11): old Features 1-5 (FSM tool, Block/Interface tool, ER tool, Documentation Generator, embeddable tools and workbench domains) are built or planned as FSM1/FSM2, IF1-3/SHELL1, ER1-6, DG1/DG2, EMB1. Raw text removed; it stays in git history.
- Startup task 8 (trim "do not" lists in the dispatch skill) is still open. Steward will finish it on the next dispatch pass.
- Later (Blake, 2026-12-09): add TikZ output to the whole site in one batch, once all the tools exist. Until then diagram LaTeX/Markdown stay image references.
- Owed to Blake: a concise report on why the Block Diagram's separate small model beats reusing the schematic model (BD1).
- The Block/Interface Definition tool will populate Block Diagram fields (`fillFields`); child-diagram link is a field only (flat in v1).
- PX1 decisions are in `docs/handoff-archive.md`.
- Startup 2026-12-10 (Steward): main at b91919a, no agents running. New and untriaged: Features 1 to 5 (FSM tool, Block/Interface Definition, Engineering Requirement tool, Documentation Generator, embeddable tools and domain workbenches). Bugs and Startup Tasks empty. Waiting on Blake to pick order.
- Decision (Blake, 2026-12-10): extract a shared editor core from the schematic `app.js`, then rebuild the block editor on it (retire the separate `block-diagram` tool once it matches). FSM, Block/Interface Definition and later editor tools wait for that plan. Batch ID: EC1 (plan only first).
- Startup 2026-12-10 (Steward, resumed): no new notes. Features 1, 2, 5 built on `ec1`/`emb1`, both merged into session branch `claude/modest-pascal-p1c5x3` (bdad7eb, pushed); not on `main`. Features 3, 4 wait on Blake's documents. Render and browser checks owed on a Quarto machine.
- Startup 2026-12-10 (Steward, after /clear): branch claude/modest-pascal-p1c5x3 at 40b30e7, origin/main same. No agents running (16 worktrees idle). New: Startup Task 1 (apply docs/cards/PILOT_NOTES.md). Waiting on Blake: Startup 1 scope; Features 3 and 4 documents.
- Decision (Blake, 2026-12-10): Startup 1 = CARDS7: skills/report check in cards-check.js, advisory --diff line in steward routine, agent files point at cards for model, PreToolUse never-touch hook in .claude/settings.json, Scribe closes PILOT_NOTES.
- Startup 2026-12-10 (Steward, /thesteward built): main at cd2646e; no new inbox items. Startup 1 = CARDS7 (decided, not yet dispatched). Features 1, 2, 5 built; 3 and 4 wait on Blake documents. 24 worktrees idle, no agents running. Waiting on Blake: CARDS7 dispatch go-ahead; Features 3 and 4 documents.
- Startup 2026-12-10 (Steward, /thesteward): main at 3cd1d5b, 20 ahead of origin (unpushed). No agents running. CARDS7 done. ER and interface-type documents were delivered (docs/inbox/) and built as ER1-4, IF2, IF3. Only open Blake input: Documentation Generator example documents. Waiting on Blake: those examples; push of main.
- Decision (Blake, 2026-12-10): Feature 4 Documentation Generator, batch DG1 (Proposed). Template: docs/inbox/sys_doc_template.md plus design_doc_outlines.md. Per-class outlines are data Blake supplies; build system doc and block doc templates both (block doc inferred from system doc). Guidance prompts shown as hints, omitted from LaTeX, warn on unfilled. Autofill from Block Diagram, Interface and ER tools. Persistence: browser autosave plus project zip (no server). Output: one .tex plus figures zip.
- Startup 2026-12-11 (Steward, /thesteward): main at 585fee8, in sync with origin. No agents running known (session list not checked; 6 idle worktrees plus ex1a/ex1b). No new inbox items (Startup 1 done as CARDS7). Waiting on Blake: per-class doc outlines, DG1 render check, slidePart fix go-ahead.
- Startup 2026-12-11 (Steward, /thesteward #2): main at 61bae3f, in sync with origin. Agents running: none found. New inbox items: none (Startup 1 done as CARDS7; Bugs and Other empty). Waiting on Blake: per-class doc outlines, SP2 slidePart/M2.7 export decision, figures.test.js fixture fix go-ahead, SCH2 review.
- Decision (Blake, 2026-12-11): Feature 1 FSM extended into FSM2 (plan first, Proposed): see docs/batches/FSM2.md. Not dispatched.
- Decision (Blake, 2026-12-11): Block/Interface restyle = SHELL1 (plan first, Proposed): docs/batches/SHELL1.md. Not dispatched.
- Decision (Blake, 2026-12-11): ER tool streamlined = ER6 (plan first, Proposed): docs/batches/ER6.md. Not dispatched.
- Decision (Blake, 2026-12-11): Doc Generator uses the current outline as default for all documents; stop waiting on per-class outlines. Later DG2: edit and add outlines.
- Decision (Blake, 2026-12-11): Feature 5 workbench domains settled in docs/batches/EMB1.md; Canvas test after SHELL1.
- Startup 2026-12-11 (Steward, /thesteward #3): main d4bf327, in sync with origin. Agents running: none. New inbox items: none (Startup 1 done as CARDS7). Waiting on Blake: ER6 D1 (IEEE 1233 vs 29148 names), dispatch order for SHELL1.1, ER6.1+, FSM2.1+, DG2.
- Later (Blake, 2026-12-11): split the .fe-* chrome out of schematic-editor/editor.css into tools/shared/editor-shell.css when the next big sweeping job on the schematic editor runs. Tracked in docs/batches/SHELL1.md.
- Startup 2026-12-11 (Steward, /thesteward #4): main a307980, 24 ahead of origin (unpushed). Agents running: none. New inbox items: none (Startup 1 done as CARDS7; Bugs, Other empty). Waiting on Blake: ER6 strings, render check, SHELL1.4/FSM2.6-2.7/ER6.6-6.7 dispatch order, DG2.3 after DG1 review, push of main.
- Decision (Blake, 2026-12-11): ER6, SHELL1 and FSM2 strings approved. FX8 (analyze spelling) merged; main pushed at c1656a3.
- Startup 2026-12-11 (Steward, /thesteward #5): main 091b4a0, in sync with origin. Agents running: none. New inbox items: none (script's 6 are old Features 1-5 and done Startup 1; Bugs, Other empty). Waiting on Blake: ER6 render check and strings, DG2.3 after DG1 review, SHELL1/FSM2/ER6 next-dispatch order.
- Startup 2026-12-11 (Steward, /thesteward #6, after Blake's merge fix): main 020e224, conflict markers in this file repaired (both sides kept). Agents running: none. New: Bugs 1-2, Features 1-5 triaged to WBFX1, WBFX2, SHELL2, WB3, TM5, CODE1 (Proposed). Waiting on Blake: approval of those, SHELL1.5/1.6 merges, ER6 render check, DG1 review.
