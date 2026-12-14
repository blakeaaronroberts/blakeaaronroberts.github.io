# Block Diagram

A WYSIWYG block diagram editor (batch BD1). Page: `tools/block-diagram/`.

- Run: `quarto preview`, open the Block Diagram page. Tests: `quarto run tools/block-diagram/test/run.js`.
- Input: `block-diagram` text (`block-diagram/0.4` JSON; 0.1 to 0.3 files still open; edges carry `props` and optional corners `via`), or a project ZIP holding `diagram.json`.
- Output: the same JSON, SVG, PNG, LaTeX and Markdown image references, and a project ZIP.
- Files: `src/doc.js` (pure model), `src/draw.js` (SVG), `src/config.js` (the Block Diagram as a config of the shared editor core), `src/index.js` (mounts `createEditor`; tool interface 1). `app.js` is gone (EC1.8).
- Strings: `src/strings.js`; editable copy `strings/block-diagram.md` (`scripts/strings.js`).
- Smoke (headless Chromium, no quarto): `node tools/block-diagram/test/smoke.mjs`. Needs playwright. Typeset assertions are skipped when MathJax (jsDelivr) is unreachable.
- Another tool fills labels with `fillFields(doc, patch)`.
- Workbench (BD2): the "Block Diagram" tab mounts `src/index.js` with `{ embedded: true, storage }`; the diagram rides in the Workbench project ZIP as `diagram.json`.
- All text (names, tags, descriptions, edge labels) is typeset with the shared MathJax (`typesetNeeded` in `src/draw.js`); plain words become `\text{...}`. Until it loads, the source text is drawn; an export refuses while any label is untypeset.
- Storage key stays `<storage>source`.
- Export window (SHELL1.5): Export button or Ctrl+Enter; Figures (`<id>_block_diagram.svg|png`, slide frame `_slide`) and Project (ZIP). Provider: shared `editor/shell/export-provider.js`; test `test/export.test.js`.
- Polish (SHELL1.12): empty-state text from `config.shell.empty`; chrome look is `tools/shared/editor-shell.css` (roles only).
- Ports (BUG17): every 10 px grid mark on a box border is one (corners excluded); no adding. Drag border to border in Select, or use Connect (W). Edge port `@<side><k>`; format `block-diagram/0.5` (0.1-0.4 open). Saved named pins still load and can be removed.
- Labels: names centred and shrunk to fit; connector labels sit above a horizontal run, right of a vertical one.
