// DOCFIG2: document styles (the LaTeX class and preamble) and the embed config that limits them. Pure, no DOM.
//
//   STYLES        { ieee, article, corporate }: { id, documentclass, preamble: [lines], space, tableStyle }
//   STYLE_IDS     ["ieee", "article", "corporate"]; the first is the default
//   EXPORT_IDS    ["project", "tex", "figures"]  (the Export window's items)
//   embedConfig({ styles, defaultStyle, exports }) -> { styles, defaultStyle, exports, warnings }
//     Unknown ids are dropped with a warning; an empty or invalid list falls back to all; a default not offered falls back to the
//     first offered. Never throws.
//   configFromQuery(search) -> { styles?, defaultStyle?, exports? }   "?styles=ieee,corporate&style=corporate&exports=tex"
//   styleOf(doc, config) -> a STYLES entry: the document's style when offered, else the config default.
import { S, fill } from "./strings.js";

// The corporate look matches tools/md-to-latex (Word-style business report; pdflatex, standard fonts).
const CORPORATE = [
  "\\usepackage[letterpaper,margin=1in]{geometry}",
  "\\usepackage[T1]{fontenc}", "\\usepackage[scaled=.95]{helvet}", "\\renewcommand{\\familydefault}{\\sfdefault}",
  "\\usepackage{booktabs}", "\\usepackage[table]{xcolor}", "\\usepackage{caption}", "\\usepackage{titlesec}", "\\usepackage{fancyhdr}",
  "\\definecolor{corpblue}{HTML}{1F3864}", "\\definecolor{corphead}{HTML}{D9E2F3}", "\\definecolor{corprow}{HTML}{F2F5FA}",
  "\\setlength{\\parindent}{0pt}", "\\setlength{\\parskip}{6pt}",
  "\\captionsetup{font=small,labelfont={bf,color=corpblue},labelsep=period,justification=raggedright,singlelinecheck=false,skip=6pt}",
  "\\titleformat{\\section}{\\Large\\bfseries\\color{corpblue}}{\\thesection}{0.8em}{}",
  "\\titleformat{\\subsection}{\\large\\bfseries\\color{corpblue}}{\\thesubsection}{0.8em}{}",
  "\\titleformat{\\subsubsection}{\\normalsize\\bfseries\\color{corpblue}}{\\thesubsubsection}{0.8em}{}",
  "\\pagestyle{fancy}", "\\fancyhf{}", "\\renewcommand{\\headrulewidth}{0pt}", "\\fancyfoot[R]{\\small\\thepage}",
];
const WIDE = { section: 9, subsection: 8, deeper: 7 };

/** Document styles: the LaTeX class, extra preamble, heading space (Needspace lines) and table style of each. */
export const STYLES = Object.freeze({
  ieee: { id: "ieee", documentclass: "\\documentclass[journal,onecolumn,11pt]{IEEEtran}", preamble: ["\\providecommand{\\subparagraph}[1]{\\paragraph{#1}}"], space: { section: 5, subsection: 4, deeper: 3 }, tableStyle: "", xcolor: false },
  article: { id: "article", documentclass: "\\documentclass[11pt]{article}", preamble: ["\\raggedbottom"], space: WIDE, tableStyle: "", xcolor: false },
  corporate: { id: "corporate", documentclass: "\\documentclass[11pt]{article}", preamble: [...CORPORATE, "\\raggedbottom"], space: WIDE, tableStyle: "corporate", xcolor: true },
});
export const STYLE_IDS = Object.keys(STYLES);
export const EXPORT_IDS = ["project", "tex", "figures"];

const list = (v) => (Array.isArray(v) ? v : typeof v === "string" ? v.split(",") : null);
function pick(value, known, what, warnings) {
  const raw = list(value);
  if (value != null && !raw) warnings.push(fill(S.embedWarn.notList, { what }));
  if (!raw) return [...known];
  const out = [];
  for (const x of raw.map((v) => String(v).trim()).filter(Boolean)) {
    if (!known.includes(x)) warnings.push(fill(S.embedWarn.unknown, { what, id: x }));
    else if (!out.includes(x)) out.push(x);
  }
  if (!out.length) { warnings.push(fill(S.embedWarn.empty, { what })); return [...known]; }
  return out;
}

/** What an embedder allows, checked: { styles, defaultStyle, exports }. A bad value falls back with a console warning. */
export function embedConfig(opts = {}) {
  const warnings = [];
  const o = opts && typeof opts === "object" ? opts : {};
  const styles = pick(o.styles, STYLE_IDS, "styles", warnings);
  const exports = pick(o.exports, EXPORT_IDS, "exports", warnings);
  let defaultStyle = styles[0];
  if (o.defaultStyle != null) {
    if (styles.includes(o.defaultStyle)) defaultStyle = o.defaultStyle;
    else warnings.push(fill(S.embedWarn.badDefault, { id: String(o.defaultStyle) }));
  }
  return { styles, defaultStyle, exports, warnings };
}

/** The same options from an address: ?styles=, ?style=, ?exports=. */
export function configFromQuery(search = "") {
  let p;
  try { p = new URLSearchParams(search); } catch { return {}; }
  const out = {};
  if (p.has("styles")) out.styles = p.get("styles");
  if (p.has("style")) out.defaultStyle = p.get("style");
  if (p.has("exports")) out.exports = p.get("exports");
  return out;
}

/** The STYLES entry a document compiles in. */
export function styleOf(doc, config = embedConfig()) {
  const id = config.styles.includes(doc?.style) ? doc.style : config.defaultStyle;
  return STYLES[id] ?? STYLES.ieee;
}
