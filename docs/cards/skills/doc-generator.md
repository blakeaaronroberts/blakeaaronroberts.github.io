---
id: skills/doc-generator
kind: skill
owner: builder-editor
covers:
  - tools/doc-generator
needs: [skills/checks]
verified: 229276cf
---

# Documentation Generator

**What it is.** Builds a design document from an outline: Markdown per section, compiled to LaTeX (IEEEtran, IEEE labels and references). Sections autofill from the Block Diagram, Interface Definition and Requirements tools.

**Architecture.** Tool interface 1: `src/index.js` (`meta.id` `doc-generator`, `mount(el, { storage })`, `load`/`save`). Pure, DOM-free: `model.js` (document `doc-generator/1`, `compile`, `parseDoc`/`serializeDoc`), `outline.js` (format `doc-outline/1`, presets in `src/presets/`), `markdown.js` (subset to LaTeX), `autofill.js`, `sources.js`, `projectio.js`, `styles.js` (document styles), `library.js` (saved outlines). `state.js` session with undo; `view.js`, `outline-view.js` DOM. Page: `index.qmd`. Autosave key `doc-generator/document`.

**Rules and gotchas.**
- Sources are read only from fixed storage keys (`SOURCE_KEYS` in `sources.js`: interface-definition, block-diagram, requirements), files or a project ZIP. Never sweep storage. Imports other tools only through their `src/index.js`.
- An autofilled section follows its source until text is typed; "Autofill again" restores it.
- Unfilled section: `% UNFILLED` plus red `\textcolor{red}{TODO}` (adds `xcolor`); `todoMarkers: false` turns the red line off.
- Attached figure files stay in the session, not the autosave; they travel in the project ZIP.
- Outputs: one `.tex`, figures ZIP, project ZIP.

**Tests.** `quarto run tools/doc-generator/test/run.js`.
