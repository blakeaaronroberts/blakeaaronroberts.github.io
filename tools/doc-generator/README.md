# Documentation Generator

Build a design document from an outline. Write or upload Markdown for each section, then compile to LaTeX (IEEEtran, IEEE labels and references).

- Page: `tools/doc-generator/index.qmd`. Module: `src/index.js` (`meta`, `mount(el, { storage, embedded, links })`). Shared shell chrome: Undo, Redo, Open, Export (.tex, figures ZIP, project ZIP), Keys, status line. An embed keeps its own storage and reads no other tool.
- Input: outline (presets in `src/presets/`, or your own JSON, format `doc-outline/1`); Markdown per section; sources for autofill (Block Diagram, Interface Definition, Requirements files or the autosave of the first two); attached figure files.
- Output: one `.tex`, a figures ZIP (SVG, PNG, attached files), and a project ZIP (document, sources, images, tex). Autosave key `doc-generator/document`.
- Edit outline: add, rename, reorder (Alt+arrows on a title), nest, remove, hints, per-section options, front fields, "Reset to default". Edits apply to the document's own outline copy; text of removed sections is listed under "Removed text" and can be restored.
- My outlines (in Edit outline): "Save to my outlines", rename, duplicate, delete, start a new document, "Update this document" from the saved one. Kept under `doc-generator/outlines` in this browser; two tabs: last write wins. The outline picker lists them too.
- Share: "Download outline" (`<name>.outline.json`, `doc-outline/1`) or "Export all my outlines" (JSON array). Import checks the file (4 MB, 1 MB per outline, unknown fields dropped), then saves it or starts a document. The project ZIP also holds `outline.json`; on reopen the copy inside the document wins.
- A block autofill outside a repeating section (and with no `block` front field) is flagged "Needs a block".
- Unfilled sections: `% UNFILLED: title` plus a red `\textcolor{red}{TODO: title}` line (adds `xcolor`). `compile(doc, sources, attached, { todoMarkers: false })` turns the red line off.
- Markdown subset: see `src/markdown.js` (`[@key]` cites, `{#fig:id}`, `{#tbl:id}`, `{#eq:id}`, `@fig:id` refs).
- Tests: `quarto run tools/doc-generator/test/run.js`.
