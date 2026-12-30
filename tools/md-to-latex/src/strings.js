// Every on-screen string of the Markdown to LaTeX tool, in one place. All are unapproved until Blake approves them.
// {name} slots are filled with `fill`.
export const S = {
  title: "Markdown to LaTeX",
  intro: "Paste a finished Markdown or Quarto document, or open a .md or .qmd file. The page gives a complete .tex file, with IEEE labels and references. Nothing is stored: copy or download the result before you leave.",
  fileLabel: "Open a .md or .qmd file", classLabel: "Document class", classIeee: "IEEEtran (IEEE)", classArticle: "article", classCorporate: "Corporate report (Word-style)",
  pasteLabel: "Markdown or Quarto text",
  placeholder: "---\ntitle: My document\nauthor: Your name\n---\n\n# Introduction {#sec:intro}\n\nText, with a citation [@key] and a cross reference @sec:intro.",
  copy: "Copy LaTeX", copied: "Copied.", copyFailed: "Could not copy. The text is selected; copy it by hand.",
  download: "Download .tex", empty: "Nothing to convert yet.", notMarkdown: "Open a .md or .qmd file.",
  tooBig: "That file is too large for this page.", failed: "The text could not be converted.",
  status: "Warnings to check: {n}.", noWarnings: "Nothing to check.", atLine: "Line {n}: {message}",
  inputHead: "Markdown source", outputHead: "LaTeX output",
  previewHead: "LaTeX preview", previewHelp: "The source of the .tex file, updated as you type.",
  warnHead: "To check before you compile",
  namedHead: "Named in the text", figuresNamed: "Figure files: supply each one with the .tex file.", citesNamed: "Citation keys: add them to references.bib.",
  none: "None.",
  warn: {
    figureFile: "Figure {name} is named in the text. Supply that file with the .tex, or the LaTeX will not compile.",
    citeKey: "Citation {key} needs an entry in references.bib. Add that file with the .tex.",
    noTitle: "The front matter has no title. The cover page has no title.",
    computedDate: "The date \"{value}\" prints as the day LaTeX compiles the file (\\today). Write a date to keep it fixed.",
  },
  untitled: "Untitled",
};

export const fill = (text, params = {}) => text.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m));
