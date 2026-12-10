# ER3

Status: dispatched 2026-12-10 (builder-editor, sonnet, low), branch `er3`. UI for the Engineering Requirement tool in tools/requirements/ (app, index.js meta/mount, css). Uses tools/logic/requirements core (ER2). ER4 owns exports.js and the page wiring in parallel.

## Built (builder-editor, 2026-12-10)

Files in `tools/requirements/`: `src/state.js` (session: draft, add/edit/delete/refine, Undo, autosave key `<prefix>requirements`, envelope version 1), `src/view.js` (DOM), `src/flaws.js` (Spot the flaw, four pairs from the document), `src/strings.js` (every on-screen string), `src/core.js` (the single import of the ER2 core), `src/exports-loader.js` (lazy ER4 exports with stubs), `src/requirements.css`, `src/index.js` (meta, mount), `test/` (16 tests).

Tests: `quarto run tools/requirements/test/run.js` passes 16. Logic suite passes 15. Shared suite: 3 boundary failures (305 pass), all about `tools/logic/requirements` having no `src/index.js` and the boundary test's module list not knowing `logic/requirements` or `requirements`. Not mine to fix.

Open for Steward / ER4:
- Add `tools/logic/requirements/src/index.js` re-exporting model, traits (words optional); then `src/core.js` becomes one line. Update the module list in `tools/shared/test/boundary.test.js` (add `logic/requirements`, `requirements`).
- Page: `index.qmd` (ER4) mounts with `mount(el, { storage: embed ? "embed/requirements/" : "requirements/" })`, loads `../shared/shell.css`, `../shared/ui.css`, `src/requirements.css`, calls `startEmbed("requirements")`. Add to `tools.js` and the Tools menu.
- Specimen entries (outside my paths) for two new controls, both classes in `src/requirements.css`: kind card `<button class="rq-kind" aria-pressed="true|false"><b>System</b><span>help</span></button>`; trait meter `<ul class="rq-meter"><li class="rq-trait" data-state="met|fix|confirm">...</li></ul>`. Colour-not-only: state shows word, mark and border style.
- `meta.reads/writes` are empty: the document is this tool's own JSON, not a shared format in `tool.js` FORMATS. `load(text)` and `save()` are direct methods.
- Shared output actions: its Export menu still shows SVG and PNG items, which this tool cannot give. Copy as LaTeX and Markdown works once ER4's exports exist. CSV is a plain button.
- Remaining stubs until ER4: toMarkdown, toLatex, toCsv report "not available yet".
- IEEE 1233 hint: text only; renders as a link once a trait's `url` is non-null.

## Unapproved strings
All user-facing text lives in `tools/requirements/src/strings.js` (S, KIND_SHORT, KIND_HELP) and the four pairs plus reasons in `src/flaws.js`. All unapproved. Highlights: "Build", "Spot the flaw", "1. Pick a kind", "2. Pick a category (more than one is fine)", "3. Fill in the sentence", "Add to list", "Save changes", "Refine", "Traits of a good requirement", "I confirm: ...", "This one has the flaw", "Next pair", kind helper lines (Customer: "From a stakeholder. May be vague. Gets refined.", System, Project, Constraint), "Customer requirements are refined into engineering requirements, not checked. Add it, then use Refine."

SP1 (2026-12-10): specimen entries added for rq-kind, rq-meter/rq-trait, rq-badge, rq-anatomy in tools/specimen/index.qmd (loads requirements.css). Branch sp1.
