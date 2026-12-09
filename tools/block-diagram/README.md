# Block Diagram

A WYSIWYG block diagram editor (batch BD1). Page: `tools/block-diagram/`.

- Run: `quarto preview`, open the Block Diagram page. Tests: `quarto run tools/block-diagram/test/run.js`.
- Input: `block-diagram` text (`block-diagram/0.1` JSON), or a project ZIP holding `diagram.json`.
- Output: the same JSON, SVG, PNG, LaTeX and Markdown image references, and a project ZIP.
- Files: `src/doc.js` (pure model), `src/draw.js` (SVG), `src/app.js` (DOM), `src/index.js` (tool interface 1).
- Another tool fills labels with `fillFields(doc, patch)`.
- Workbench (BD2): the "Block Diagram" tab mounts `src/index.js` with `{ embedded: true, storage }`; the diagram rides in the Workbench project ZIP as `diagram.json`.
- Edge labels written as `$...$` are typeset with the shared MathJax (`texNeeded` in `src/draw.js`); until it loads, or if it fails, the source text is drawn.
