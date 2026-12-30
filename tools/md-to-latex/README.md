# Markdown to LaTeX (`tools/md-to-latex`)

Turns a finished Markdown or Quarto document into one complete `.tex` file. Paste the text or open a `.md` or `.qmd` file, then copy or download the result. A LaTeX preview and a warnings list show what to fix before compiling. Page: `index.qmd`. Nothing is stored.

It is a stand-alone page. It has no tool interface, so it is not in `tools/shared/src/tools.js` and no other tool can mount it.

## Structure

```mermaid
flowchart LR
  PAGE["index.qmd"] --> PG["src/page.js: the form"]
  PG --> CV["src/convert.js: toDocument"]
  PG --> STR["src/strings.js"]
  PG --> SEL["shared/src/editor/ui-select.js"]
  CV -->|"mdToLatex, parseFrontMatter, inline"| DG["tools/doc-generator/src/index.js"]
```

| File | Role |
|---|---|
| `src/index.js` | `meta`, `mount`; re-exports `toDocument` |
| `src/convert.js` | The document around the converted text: class, preamble, cover page, abstract, bibliography lines, warnings. No DOM |
| `src/page.js` | The page |
| `src/strings.js`, `strings.md`, `strings.json`, `strings.state.json` | Strings (edit `strings.md`) |
| `src/md-to-latex.css` | Layout only; the look comes from the shared sheets |

The Markdown itself is converted by the Documentation Generator's `src/markdown.js`, so both tools accept the same Markdown. The subset is listed in the [Documentation Generator README](../doc-generator/README.md#markdown-subset-srcmarkdownjs).

```js
toDocument(md, { cls })   // -> { tex, meta, cites, figures, warnings }
texName("My Notes.qmd")   // "My-Notes.tex"
```

`cls` is one of `CLASSES`: `"IEEEtran"` (the default), `"article"` or `"corporate"`. `warnings` is a list of `{ code, message, line? }`; nothing in the source is dropped without one. Files over `MAX_BYTES` (1 MB) are refused.

## What the output needs

| Class | Look | Extra packages |
|---|---|---|
| `IEEEtran` | IEEE two-column | none |
| `article` | Standard LaTeX article, 11 pt | none |
| `corporate` | Business report: 1 inch margins, Helvetica-style sans, blue headings, banded tables | `geometry`, `helvet`, `booktabs`, `xcolor`, `array`, `caption`, `titlesec`, `fancyhdr` |

Every class also loads `graphicx`, `float`, `subcaption`, `tabularx`, `amsmath`, `hyperref` and `needspace`. pdflatex compiles all three. Figure files and `references.bib` are not made; the warnings name each one to supply.

## Conversion rules

- **Front matter:** `title`, `author`, `date` and `abstract` fill the cover page and the abstract. `date: today` becomes `\today`.
- **Cover page:** every class has its own title page, built from the front matter only. Blank fields are left out, never filled in. A missing title gives a warning. The abstract and the body start on page 2.
- **Image groups:** image lines with only blank lines between them become one figure with subfigures, up to three in a row. A line right after the last image that starts with `Figure:` or `Caption:` is the shared caption.
- **Figure alignment:** `{fig-align="left"}` or `{fig-align="right"}` aligns the figure and its caption. Any other value is centred. In a group each subfigure follows its own image, and the shared caption follows the first.
- **Footnotes:** `[^id]` with a `[^id]: text` definition, or inline `^[text]`, becomes `\footnote`. In a table or caption the note's text follows the table. An unknown id or an unused definition stays as plain text, with a warning.
- **Also converted:** `$$...$$` inside a line, amsmath environments in maths (`align` becomes `aligned`), reference links, HTML entities, underlined headings, hard line breaks, `@key` in the text, list start numbers. Displays written as LaTeX (`\begin{align} ... \end{align}` and the other amsmath ones) pass through; any other LaTeX command is shown as text with a warning. HTML comments are removed; a comment, formula or fence that is never closed gives a warning.
- **Copy and Download** use the text as it is at the click; with no text they say so and make no file. The download is named after the opened file until its text is cleared or replaced.
- **Page breaks:** each heading reserves room with `\Needspace`, so it is not left alone at the foot of a page. Amounts and the checker for a compiled PDF are in the [Documentation Generator README](../doc-generator/README.md#page-breaks).

```markdown
![Left](left.png){#fig:pair}
![Right](right.png)
Figure: Two views.
```

gives one `figure` with two `subfigure`s, `\caption{Two views.}` and `\label{fig:pair}`.

## Page look

The page uses the Engineering Requirement form look: `../shared/form-card.css`, `../shared/editor-shell.css`, one `.ui-form` column of `.ui-form-card` sections, and the shared `ui-select` for the class. Tests and links use the ids `mdl-file`, `mdl-class`, `mdl-src` and `mdl-preview`.

## Tests

`quarto run tools/md-to-latex/test/run.js`. **Not run in CI.** Run it by hand after a change here or in `tools/doc-generator/src/markdown.js`.

| Files | What they check |
|---|---|
| `convert`, `corporate`, `titlepage` | The whole document, the corporate class, the cover page |
| `capalign`, `float`, `subcaption`, `pathfix` | Caption alignment, required packages, encoded figure names |
| `css`, `style` | Static checks: fits a 375 px phone, shared look, no raw colours, no native select |

## Extend

New class: add it to `CLASSES` and `PREAMBLE` in `convert.js`, a branch in `coverPage` if it needs one, a label in `strings.md` and `page.js`, and tests. The Documentation Generator keeps its own list of the same three styles in `src/styles.js`; change both.
