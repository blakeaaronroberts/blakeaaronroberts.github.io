# Markdown to LaTeX (`tools/md-to-latex`)

Turns a finished Markdown or Quarto document into a complete `.tex` file (IEEEtran by default, `article`, or `corporate`, a Word-style business report: 1 inch margins, Helvetica-style sans via `helvet`, booktabs tables with header fill and banded rows; needs pdflatex and the standard packages geometry, booktabs, xcolor, titlesec, fancyhdr, caption). Paste the text or open a `.md` or `.qmd` file; copy or download the result. A live LaTeX preview and a warnings list show what to fix. Stand-alone page: `index.qmd`.

- Input: Markdown text, or a `.md` or `.qmd` file. YAML front matter (`title`, `author`, `date`, `abstract`) fills the preamble.
- Image groups: image lines separated only by blank lines (no other text between) become one figure with subfigures (`subcaption`, loaded in every class). Each image's caption is its subcaption (a), (b); a line right after the last image starting `Figure:` or `Caption:` is the shared caption. Up to 3 per row. Example: `![Left](left.png){#fig:pair}` / `![Right](right.png)` / `Figure: Two views.` gives one `\begin{figure}[H]` with two `subfigure`s, `\caption{Two views.}` and `\label{fig:pair}`. Full example in `tools/doc-generator/README.md`.
- Cover page: every class (IEEEtran, article, corporate) gets its own title page: title, authors and date from the front matter only, centred (corporate: the Word-style blue rule block). Blank fields are left out, never filled in; a missing title warns. The abstract and the body start on page 2 after `\clearpage`. Fonts and colours are the class's own (corpblue, gray for corporate).
- Figure alignment: `{fig-align="left"}` or `{fig-align="right"}` on an image aligns the figure and its caption (`\raggedright` / `\raggedleft`, caption `justification` to match) in all three classes. Centre, the default, and any unknown value stay centred. In an image group each subfigure follows its own image; the shared caption follows the first.
- Output: one `.tex` file. Figure files and `references.bib` are not made; the warnings name what to supply.
- Footnotes: `[^id]` with a `[^id]: text` definition (continue with paragraphs indented 4 spaces) or inline `^[text]` become LaTeX `\footnote`. In a table or caption the note text follows the table. An unknown id or an unused definition stays as plain text with a warning.
- Converter: `mdToLatex` in `tools/doc-generator/src/markdown.js`, through that module's `src/index.js`.
- Tests: `quarto run tools/md-to-latex/test/run.js`.

## Page breaks

Headings do not strand at a page foot. Every heading gets Needspace before it, one amount per level: sections 9, subsections 8, deeper levels 7 baselineskip lines (IEEEtran columns: 5, 4, 3). A heading followed by another heading reserves both amounts, plus 2 lines. A heading that opens a figure, table or Quarto div reserves 0.25	extheight instead. The preamble loads `needspace` once and sets clubpenalty, widowpenalty and displaywidowpenalty to 10000; article and corporate add aggedbottom.

Check a compiled PDF: `node tools/doc-generator/test/pagebreak-check.js <file.pdf> <source.md>` prints each stranded heading (last on its page, or fewer than 3 body lines below it) and a count. A heading run above a body is not stranded.
