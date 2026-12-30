---
id: skills/md-to-latex
kind: skill
owner: builder-logic
status: draft
covers:
  - tools/md-to-latex
needs: [skills/doc-generator, skills/checks]
verified: 229276cf
---

# Markdown to LaTeX

**What it is.** A page that turns a finished Markdown or Quarto document into one complete `.tex` file. Nothing is stored; no other tool mounts it.

**Architecture.** `src/convert.js` `toDocument(md, { cls })` (no DOM): class, preamble, cover page, abstract, bibliography, warnings. The Markdown itself goes through the Doc Generator's `mdToLatex`. `src/page.js` is the form.

**Rules and gotchas.**
- Nothing in the source is dropped without a warning.
- Change the Markdown subset in `tools/doc-generator/src/markdown.js`; both tools must accept the same text.
- Document classes are listed here (`CLASSES`) and in the Doc Generator (`styles.js`); change both.
- Files over 1 MB are refused.
- Strings: edit `strings.md`.

**Tests.** `quarto run tools/md-to-latex/test/run.js` (not in CI: run it by hand).
