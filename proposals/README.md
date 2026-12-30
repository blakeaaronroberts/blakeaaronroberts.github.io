# proposals

Research memos, plans and design hand-offs: decisions on paper, no code. Each
plan is named for the batch it sets up (for example `sim1-simulator-plan.md`
for batch SIM1). They are history and rationale; where a plan and the code
disagree, the code wins. They are not rendered into the site (plain Markdown;
`project.render` does not list `proposals/`).

| Group | Files |
|---|---|
| Suite and engine | `engine-memo.md` (SystemVerilog, simulation, analog; approved 2026-11-19), `r1-modular-tools.md`, `plan1-design-flow.md`, `figure-editor.md` |
| Shell and workbench | `ux1-site-overhaul.md`, `shell1-plan.md`, `shell2-plan.md`, `wb1-fsm-plan.md`, `wb2-workbench-layout-plan.md` (+ `wb2-workbench-layout/` figures), `wb3-plan.md`, `ec1-editor-core-plan.md` |
| Editors and logic | `e3-timing-wysiwyg-plan.md`, `fsm2-plan.md`, `f22-systemverilog-plan.md`, `n1-number-systems-plan.md`, `tm5-plan.md` |
| Requirements and documents | `er1-engineering-requirement-plan.md`, `er6-streamline-plan.md`, `dg2-outline-plan.md`, `px1-project-import-export-plan.md` |
| Slides and embedding | `marp-slides.md`, `m2-marp-integration-plan.md`, `emb1-embeddable-plan.md`, `sim1-simulator-plan.md`, `str1-strings-plan.md` |
| Other | `updates/UPDATE-2026-12-02.md`; [`first-run-redesign/`](first-run-redesign/README.md), a design hand-off with a clickable HTML reference (`design/First Run v2.dc.html`) |

Batch detail files are in `docs/batches/<ID>.md`. A new proposal is written by
the Steward or a designer; the Scribe indexes it here.
