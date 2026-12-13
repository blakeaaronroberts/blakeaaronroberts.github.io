# Updates archive

Triage lines moved out of UPDATES_FROM_BLAKE.md (scripts/archive-triage.js).
- Startup task 8 (trim "do not" lists in the dispatch skill) is still open. Steward will finish it on the next dispatch pass.
- Later (Blake, 2026-12-09): add TikZ output to the whole site in one batch, once all the tools exist. Until then diagram LaTeX/Markdown stay image references.
- Owed to Blake: a concise report on why the Block Diagram's separate small model beats reusing the schematic model (BD1).
- The Block/Interface Definition tool will populate Block Diagram fields (`fillFields`); child-diagram link is a field only (flat in v1).
- PX1 decisions are in `docs/handoff-archive.md`.
- Startup 2026-12-10 (Steward): main at b91919a, no agents running. New and untriaged: Features 1 to 5 (FSM tool, Block/Interface Definition, Engineering Requirement tool, Documentation Generator, embeddable tools and domain workbenches). Bugs and Startup Tasks empty. Waiting on Blake to pick order.
- Triage (Steward, 2026-12-11), Approved by Blake 2026-12-11, queued, none dispatched: Bug 1 workbench tab fuzz (bigger favicons, subtler selected style, font review by ux-designer, check for small-size pixel tearing) = WBFX1. Bug 2 left rail single-select (one item selected, others unhighlighted and cleared) = WBFX2. Feature 1 shell on every tool, dockable in a workbench, embeddable with interfaces disconnected = SHELL2 (plan first). Feature 2 three workbenches (digital, analog, system) with placeholders, circuits/systems switch, digital/analog sub-selector, no Block tab in digital = WB3 (plan first, folds EMB1 domains). Feature 3 legacy timing edit options in workbench timing editor = TM5. Feature 4 code entry sitewide class, timing source matches SystemVerilog entry = CODE1. Feature 5 status report on simulator waveforms = owed to Blake.
- Triaged (Steward, 2026-12-11): old Features 1-5 (FSM tool, Block/Interface tool, ER tool, Documentation Generator, embeddable tools and workbench domains) are built or planned as FSM1/FSM2, IF1-3/SHELL1, ER1-6, DG1/DG2, EMB1. Raw text removed; it stays in git history.
- Startup task 8 (trim "do not" lists in the dispatch skill) is still open. Steward will finish it on the next dispatch pass.
- Later (Blake, 2026-12-09): add TikZ output to the whole site in one batch, once all the tools exist. Until then diagram LaTeX/Markdown stay image references.
- Owed to Blake: a concise report on why the Block Diagram's separate small model beats reusing the schematic model (BD1).
- The Block/Interface Definition tool will populate Block Diagram fields (`fillFields`); child-diagram link is a field only (flat in v1).
- PX1 decisions are in `docs/handoff-archive.md`.
- Startup 2026-12-10 (Steward): main at b91919a, no agents running. New and untriaged: Features 1 to 5 (FSM tool, Block/Interface Definition, Engineering Requirement tool, Documentation Generator, embeddable tools and domain workbenches). Bugs and Startup Tasks empty. Waiting on Blake to pick order.
- Startup 2026-12-10 (Steward, resumed): no new notes. Features 1, 2, 5 built on `ec1`/`emb1`, both merged into session branch `claude/modest-pascal-p1c5x3` (bdad7eb, pushed); not on `main`. Features 3, 4 wait on Blake's documents. Render and browser checks owed on a Quarto machine.
- Startup 2026-12-10 (Steward, after /clear): branch claude/modest-pascal-p1c5x3 at 40b30e7, origin/main same. No agents running (16 worktrees idle). New: Startup Task 1 (apply docs/cards/PILOT_NOTES.md). Waiting on Blake: Startup 1 scope; Features 3 and 4 documents.
