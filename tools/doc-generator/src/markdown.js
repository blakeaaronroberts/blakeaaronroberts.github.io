// Markdown to LaTeX (IEEE style). Pure, no DOM. One section body at a time, or a whole file with its front matter.
//
//   mdToLatex(md, { depth, prefix }) -> { tex, cites, figures, tables, warnings }
//     depth   the heading depth of the section this body sits in (1 = \section); a body heading "#" is one level below it.
//             A whole document passes depth 0, so "#" is \section.
//     prefix  makes auto labels unique across sections (fig:<prefix>-1)
//   Every warning has `line` (1-based in the text given, plus `lineOffset`) when the source line is known.
//   parseFrontMatter(md) -> { meta: { title?, author?: [], date?, abstract? }, body, bodyStart, warnings }   bodyStart = lines before the body
//     A YAML block between two "---" lines at the top. Only the keys above are used; the rest are reported.
//   inline(s, ctx) -> LaTeX for one run of inline Markdown; ctx = { cites, warnings }
//
// Supported: headings (`{#sec:id}` label, `{.unnumbered}` starred), paragraphs, bullet and numbered lists (nested), fenced code,
// quotes, pipe tables (with a `Table: caption {#tbl:id}` line before or after), figures (`![caption](file.png){#fig:id}` alone on a
// line; image lines with only blank lines between form one figure with subfigures, see figGroups in the README), display maths (`$$ ... $$ {#eq:id}`), Quarto callouts (`::: {.callout-note}` ... `:::`, title from the attribute, a heading
// inside, or the type name) as a quote with a bold title, inline bold, italic, code, links, maths, line breaks (`<br>`), citations
// footnotes (`[^id]` with `[^id]: text` below, or inline `^[text]`, as \\footnote), `[@key; @key2]` and cross references `@fig:id` `@tbl:id` `@eq:id` `@sec:id`.
// Anything else is kept as text and reported in `warnings` (raw HTML, Quarto `@fig-id` references, shortcodes, executable
// code cells, other divs and attributes). Nothing is dropped without a warning.
// IEEE labels come from the class (IEEEtran prints "Fig. 1" and "TABLE I"); references to them read "Fig. 1" and "Table I".
import { S, fill } from "./strings.js";

const SPECIAL = { "\\": "\\textbackslash{}", "&": "\\&", "%": "\\%", "$": "\\$", "#": "\\#", "_": "\\_", "{": "\\{", "}": "\\}", "~": "\\textasciitilde{}", "^": "\\textasciicircum{}", "<": "\\textless{}", ">": "\\textgreater{}", "|": "\\textbar{}" };
// Common non-ASCII text for pdflatex (math-mode commands via \ensuremath, so they work with every class and font encoding).
const M = (c) => "\\ensuremath{" + c + "}";
const UNICODE = { "µ": M("\\mu"), "μ": M("\\mu"), "°": M("^{\\circ}"), "±": M("\\pm"), "×": M("\\times"), "·": M("\\cdot"), "–": "--", "—": "---", "−": M("-"),
  "≤": M("\\leq"), "≥": M("\\geq"), "≈": M("\\approx"), "≠": M("\\neq"), "→": M("\\rightarrow"), "∞": M("\\infty"), "‘": "`", "’": "'", "“": "``", "”": "''", "…": "\\ldots{}", " ": "~" };
const GREEK = { "Α": "A", "Β": "B", "Ε": "E", "Ζ": "Z", "Η": "H", "Ι": "I", "Κ": "K", "Μ": "M", "Ν": "N", "Ο": "O", "Ρ": "P", "Τ": "T", "Χ": "X",
  "Γ": "\\Gamma", "Δ": "\\Delta", "Θ": "\\Theta", "Λ": "\\Lambda", "Ξ": "\\Xi", "Π": "\\Pi", "Σ": "\\Sigma", "Φ": "\\Phi", "Ψ": "\\Psi", "Ω": "\\Omega",
  "α": "\\alpha", "β": "\\beta", "γ": "\\gamma", "δ": "\\delta", "ε": "\\epsilon", "ζ": "\\zeta", "η": "\\eta", "θ": "\\theta", "ι": "\\iota", "κ": "\\kappa", "λ": "\\lambda",
  "ν": "\\nu", "ξ": "\\xi", "ο": "o", "π": "\\pi", "ρ": "\\rho", "σ": "\\sigma", "τ": "\\tau", "υ": "\\upsilon", "φ": "\\phi", "χ": "\\chi", "ψ": "\\psi", "ω": "\\omega" };
for (const [k, v] of Object.entries(GREEK)) UNICODE[k] = M(v);
/** Characters above ASCII that texEscape has no mapping for (they stay in the output and pdflatex may reject them). */
export const unmappedChars = (s) => [...new Set([...String(s ?? "")].filter((c) => c.charCodeAt(0) > 127 && !UNICODE[c] && !/[À-ɏ]/.test(c)))];   // Latin letters with accents compile as they are (UTF-8 input is the default)
/** Text safe inside LaTeX: special characters escaped, known Unicode symbols as commands. */
export const texEscape = (s) => String(s ?? "").replace(/[\\&%$#_{}~^<>| -￿]/g, (c) => SPECIAL[c] ?? UNICODE[c] ?? c);
/** Text as the part of a \label after its prefix. */
export const labelId = (s) => String(s ?? "").replace(/[^A-Za-z0-9:_-]+/g, "-").replace(/^-+|-+$/g, "") || "x";
const SECTION_CMD = ["", "section", "subsection", "subsubsection", "paragraph", "subparagraph"];
// Room a heading needs before it (Needspace, in baselineskip lines) so it is not stranded at a page foot: the heading itself,
// then at least three body lines. A heading that opens a figure, table or div reserves a quarter page instead. A heading
// followed directly by another heading reserves for both. Classes pass their own `space` (IEEEtran columns are short).
export const SPACE_DEFAULT = { section: 9, subsection: 8, deeper: 7 };
const FLOAT_START = /^\s*(!\[|Table:|\||:::)/;
/** The \Needspace line for a heading at level d (1 = section); `next` is its next non-blank line; `after` the level of a heading right after it (0 if none). */
export function needspaceFor(d, next = "", space = SPACE_DEFAULT, after = 0) {
  if (FLOAT_START.test(next)) return "\\Needspace{0.25\\textheight}";
  const at = (x) => (x <= 1 ? space.section : x === 2 ? space.subsection : space.deeper);
  return `\\Needspace{${at(d) + (after ? at(after) + 2 : 0)}\\baselineskip}`;
}
/** The first non-blank line at or after index k (or ""). */
export const nextText = (ls, k) => { let j = k; while (j < ls.length && !ls[j].trim()) j++; return ls[j] ?? ""; };
/** The \Needspace line for a heading of emitted level d whose source line is at index k-1 (`rel` = its own # count, or setext depth). */
export function reserveAt(d, ls, k, rel, space = SPACE_DEFAULT) {
  const nx = nextText(ls, k), m = /^\s*(#{1,6})\s/.exec(nx);
  return needspaceFor(d, nx, space, m ? Math.min(5, d + m[1].length - rel) : 0);
}
const REF_WORD = { fig: "Fig.~", tbl: "Table~", eq: "(", sec: "Section~" };
const XREF = /^(fig|tbl|eq|sec):/;
/** A cross reference: `kind` is the word before the colon, `xid` the id after it (trailing punctuation goes after the reference). */
function xref(kind, xid) {
  const id = xid.replace(/[.:]+$/, ""), tail = xid.slice(id.length);
  return `${REF_WORD[kind]}\\ref{${kind}:${labelId(id)}}${kind === "eq" ? ")" : ""}${tail ? texEscape(tail) : ""}`;
}

const RE = new RegExp([
  "(?<code>(`+)([\\s\\S]*?[^`])\\2(?!`))",                                  // 1..3
  "|\\$(?<math>[^\\s$](?:[^$\\n]*?[^\\s$])?)\\$(?!\\d)",
  "|\\[\\^(?<fnid>[^\\]\\s]+)\\]",                                          // footnote reference [^id]
  "|\\^\\[(?<fninl>(?:[^\\[\\]\\\\]|\\\\.|\\[[^\\[\\]]*\\])*)\\](?!\\()",           // inline footnote ^[text]
  "|\\[(?<cite>@[\\w:.-]+(?:\\s*[;,]\\s*@[\\w:.-]+)*)\\]",
  "|@(?<xk>fig|tbl|eq|sec):(?<xid>[A-Za-z0-9_-]+(?:[.:][A-Za-z0-9_-]+)*)",
  "|(?<img>!)?\\[(?<ltext>[^\\]]*)\\]\\((?<lurl>(?:[^()\\s]|\\([^()\\s]*\\))+)(?:\\s+\"[^\"]*\")?\\)",
  "|\\*\\*(?<b1>(?=\\S)[\\s\\S]*?\\S)\\*\\*",
  "|__(?<b2>(?=\\S)[\\s\\S]*?\\S)__",
  "|\\*(?<i1>(?=[^\\s*])[\\s\\S]*?[^\\s*])\\*",
  "|(?<![A-Za-z0-9])_(?<i2>(?=[^\\s_])[\\s\\S]*?[^\\s_])_(?![A-Za-z0-9])",
  "|<(?<auto>https?:\\/\\/[^>\\s]+)>",
  "|(?<br><br\\s*\\/?>)",
  "|\\\\(?<esc>[\\\\`*_{}\\[\\]()#+\\-.!$|<>@~^%&])",
].join(""), "g");

const URL_CHARS = { "{": "%7B", "}": "%7D", "^": "%5E", "\\": "%5C", "~": "%7E" };
/** A URL for \href or \url: braces, carets, tildes and backslashes are percent-encoded so they cannot end the argument; % and # are escaped. */
const url = (u) => u.replace(/[{}^\\~]/g, (c) => URL_CHARS[c]).replace(/([%#])/g, "\\$1");

// Engine primitives (pdfTeX, XeTeX, LuaTeX) read files or run code, so any control word with those prefixes is refused.
const UNSAFE_MATH = /\\(?:pdf|XeTeX|lua|latelua|luaexec|directlua)[A-Za-z]*|\\(?:input|include|InputIfFileExists|openin|openout|read|readline|write|immediate|catcode|csname|def|edef|gdef|xdef|let|futurelet|expandafter|scantokens|usepackage|RequirePackage|special|includegraphics|verbatiminput|lstinputlisting|endinput|everyeof|newread|newwrite|jobname|begin|end|newcommand|renewcommand|providecommand|DeclareRobustCommand|newenvironment|renewenvironment|uppercase|lowercase)(?![A-Za-z])|\\[\[\]()]|\$|\^\^|%/;
const balanced = (s) => { let d = 0; for (const c of s) { if (c === "{") d++; else if (c === "}" && --d < 0) return false; } return d === 0; };
/** Maths that LaTeX would run as commands or read files from: file and catcode commands, ^^ escapes, comments, delimiters, unbalanced braces. */
const unsafeMath = (m) => UNSAFE_MATH.test(m) || !balanced(m);
const MAX_RUN = 5000;   // longer runs are typeset as plain text, so the inline patterns stay fast
const RAW_TAG = /<\/?([A-Za-z][\w-]*)(?:\s[^<>]*)?\/?>/g;

/** Warnings for inline syntax this converter does not turn into LaTeX. Code spans are not checked. */
function checkInline(s, ctx) {
  const plain = String(s ?? "").replace(/`[^`]*`/g, "");
  for (const m of plain.matchAll(RAW_TAG)) if (m[1].toLowerCase() !== "br") ctx.warnings.push({ code: "html-ignored", message: fill(S.warn.htmlIgnored, { tag: m[0] }) });
  if (ctx.notes) {
    for (const m of plain.matchAll(/\[\^([^\]\s]+)\]/g)) if (!ctx.notes.has(m[1])) ctx.warnings.push({ code: "footnote-undefined", message: fill(S.warn.footnoteUndefined, { id: m[1] }) });
  } else if (/\[\^[^\]]+\]/.test(plain)) ctx.warnings.push({ code: "footnote-unsupported", message: S.warn.footnote });
  for (const m of plain.matchAll(/@(?:fig|tbl|eq|sec)-[\w-]+/g)) ctx.warnings.push({ code: "xref-unsupported", message: fill(S.warn.xref, { ref: m[0] }) });
  for (const m of plain.matchAll(/\{\{<.*?>\}\}/g)) ctx.warnings.push({ code: "shortcode-unsupported", message: fill(S.warn.shortcode, { code: m[0] }) });
}

/** One run of inline Markdown as LaTeX. `ctx` collects citations and warnings. */
export function inline(s, ctx = { cites: new Set(), warnings: [] }) {
  if (String(s ?? "").length > MAX_RUN) {
    ctx.warnings.push({ code: "inline-too-long", message: fill(S.warn.tooLong, { n: String(s).length }) });
    return texEscape(s);
  }
  checkInline(s, ctx);
  return inlineRun(s, ctx);
}

/** A footnote: \\footnote in running text, \\protect\\footnote in a heading, a mark with the text queued in ctx.defer in a table or caption. */
function footnoteTex(body, label, ctx) {
  if (ctx.inNote) { ctx.warnings.push({ code: "footnote-nested", message: S.warn.footnoteNested }); return `(${body})`; }
  const t = `${label ? `\\label{${label}}` : ""}${body}`;
  if (ctx.defer) { ctx.defer.push(t); return "\\protect\\footnotemark{}"; }
  return `${ctx.protect ? "\\protect" : ""}\\footnote{${t}}`;
}
/** The text of a footnote as LaTeX (paragraphs split on a blank line), with the same escaping as body text. */
const noteBody = (text, ctx) => text.split("\n\n").map((p) => inline(p, { ...ctx, inNote: true, defer: null, protect: false })).join("\n\n");

function inlineRun(s, ctx) {
  let out = "", last = 0;
  for (const m of String(s ?? "").matchAll(RE)) {
    out += texEscape(s.slice(last, m.index));
    last = m.index + m[0].length;
    const g = m.groups;
    if (g.code !== undefined) out += `\\texttt{${texEscape(m[3])}}`;
    else if (g.math !== undefined) {
      if (unsafeMath(g.math)) { ctx.warnings.push({ code: "unsafe-math", message: fill(S.warn.unsafe, { what: "A formula" }) }); out += texEscape(`$${g.math}$`); }
      else out += `$${g.math}$`;
    }
    else if (g.fnid !== undefined) {
      const n = ctx.notes?.get(g.fnid);
      if (!n) out += texEscape(m[0]);   // unknown id (reported by checkInline): stays visible
      else if (n.tag && n.used && !ctx.inNote) out += `\\textsuperscript{\\ref{${n.tag}}}`;   // a repeated reference points at the first note
      else if (ctx.inNote) { ctx.warnings.push({ code: "footnote-nested", message: S.warn.footnoteNested }); out += texEscape(m[0]); }
      else { n.used = true; out += footnoteTex(noteBody(n.text, ctx), n.tag, ctx); }
    } else if (g.fninl !== undefined) out += footnoteTex(noteBody(g.fninl, ctx), null, ctx);
    else if (g.cite !== undefined) {
      // [@fig:id] is a cross reference (pandoc-crossref bracket form); the other keys are citations
      const toks = g.cite.split(/[;,]/).map((k) => k.trim().slice(1));
      const refs = toks.filter((t) => XREF.test(t)), keys = toks.filter((t) => !XREF.test(t)).map((k) => labelId(k));
      keys.forEach((k) => ctx.cites.add(k));
      const parts = keys.length ? [`\\cite{${keys.join(",")}}`] : [];
      for (const r of refs) parts.push(xref(r.slice(0, r.indexOf(":")), r.slice(r.indexOf(":") + 1)));
      out += parts.join(", ");
    } else if (g.xk !== undefined) out += xref(g.xk, g.xid);
    else if (g.lurl !== undefined) {
      if (g.img) { ctx.warnings.push({ code: "inline-image", message: S.warn.inlineImage }); }
      else out += /^(https?:|mailto:)/i.test(g.lurl) ? `\\href{${url(g.lurl)}}{${inlineRun(g.ltext, ctx)}}` : `${inlineRun(g.ltext, ctx)}`;
    } else if (g.b1 !== undefined || g.b2 !== undefined) out += `\\textbf{${inlineRun(g.b1 ?? g.b2, ctx)}}`;
    else if (g.i1 !== undefined || g.i2 !== undefined) out += `\\emph{${inlineRun(g.i1 ?? g.i2, ctx)}}`;
    else if (g.auto !== undefined) out += `\\url{${url(g.auto)}}`;
    else if (g.br !== undefined) out += "\\newline{}";
    else if (g.esc !== undefined) out += texEscape(g.esc);
  }
  return out + texEscape(String(s ?? "").slice(last));
}

// ---- blocks ----
const LIST = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const FENCE = /^\s*(```+|~~~+)(?!.*`)\s*(.*?)\s*$/;   // a backtick fence's info string has no backtick (CommonMark)
const HEAD = /^(#{1,6})[ \t]+(.*)$/;   // linear: headLine() cuts the attribute and the closing #s by hand
/** A heading line as { level, text, attr }, or null. The closing #s need a space before them ("C#" keeps its #). */
function headLine(line) {
  const m = HEAD.exec(line);
  if (!m) return null;
  let text = m[2].trimEnd(), attr = "";
  const am = /\{([#.][^}]*)\}$/.exec(text);
  if (am) { attr = am[1]; text = text.slice(0, am.index).trimEnd(); }
  let k = text.length;
  while (k > 0 && text[k - 1] === "#") k--;
  if (k < text.length && k > 0 && /\s/.test(text[k - 1])) text = text.slice(0, k).trimEnd();
  return { level: m[1].length, text: text.trim(), attr };
}
const SEP = /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/;
const IMAGE = /^!\[([^\]]*)\]\(((?:[^()]|\([^()]*\))+?)(?:\s+"[^"]*")?\)\s*(?:\{([^}]*)\})?\s*$/;   // a path may hold spaces and one level of parentheses ("IMG (1)/x.JPEG")
const SHARED_CAPTION = /^(?:Figure|Caption):\s*(.*)$/i;   // the shared caption of an image group: `Figure: text` or `Caption: text`
// fig-align on an image: left and right align the figure and its caption; centre, the default, and any other value keep \centering.
const figAlign = (v) => (v === "left" || v === "right" ? v : "center");
const alignCmd = (a) => (a === "left" ? "\\raggedright" : a === "right" ? "\\raggedleft" : "\\centering");
const capAlign = (a) => (a === "center" ? null : `\\captionsetup{justification=${a === "left" ? "raggedright" : "raggedleft"},singlelinecheck=false}`);
/** Images per row of a group: at most 3, rows as even as possible (2 = 2, 4 = 2+2, 5 = 3+2, 7 = 3+2+2). */
const rowSizes = (n) => {
  if (n <= 3) return [n];
  const r = Math.ceil(n / 3), base = Math.floor(n / r), extra = n % r;
  return Array.from({ length: r }, (_, k) => base + (k < extra ? 1 : 0));
};
/** An image width as an \includegraphics option: "80%" is a fraction of \linewidth, "5cm" an absolute length; anything else is null. */
export function figWidth(w) {
  const t = String(w ?? "").trim().replace(/^"|"$/g, "");
  let m = /^(\d+(?:\.\d+)?)%$/.exec(t);
  if (m) return `${+(m[1] / 100).toFixed(4)}\\linewidth`;
  m = /^(\d+(?:\.\d+)?)(cm|mm|in|pt|em|ex|bp)$/.exec(t);
  return m ? `${m[1]}${m[2]}` : null;
}
const CAPTION = /^Table:\s*(.*?)\s*(?:\{#([\w:-]+)\})?\s*$/i;
const DIV_OPEN = /^\s*:{3,}\s*\{([^}]*)\}\s*$/;
const DIV_CLOSE = /^\s*:{3,}\s*$/;
const CALLOUT = /^callout-(note|tip|warning|important|caution)$/;
const ATTR = /(#[\w:.-]+)|(\.[\w-]+)|([\w-]+)=(?:"([^"]*)"|(\S+))/g;
const blockStart = (l) => !l.trim() || FENCE.test(l) || HEAD.test(l) || LIST.test(l) || /^\s*>/.test(l) || /^\s*\$\$/.test(l) || IMAGE.test(l.trim()) || /^\s*\|/.test(l) || CAPTION.test(l.trim()) || /^\s*([-*_])(\s*\1){2,}\s*$/.test(l) || DIV_OPEN.test(l) || DIV_CLOSE.test(l);

/** Pandoc-style attributes: `#id`, `.class`, `key="value"`. */
function attrs(str = "") {
  const a = { id: null, classes: [], kv: {} };
  for (const m of String(str).matchAll(ATTR)) {
    if (m[1]) a.id = m[1].slice(1);
    else if (m[2]) a.classes.push(m[2].slice(1));
    else a.kv[m[3]] = m[4] ?? m[5];
  }
  return a;
}

function cells(line) {
  const t = line.trim().replace(/^\|/, "").replace(/\|$/, ""), out = [];
  let cur = "";
  for (let i = 0; i < t.length; i++) {
    if (t[i] === "\\" && t[i + 1] === "|") { cur += "|"; i++; }
    else if (t[i] === "|") { out.push(cur.trim()); cur = ""; }
    else cur += t[i];
  }
  out.push(cur.trim());
  return out;
}
const colSpec = (a) => (a === "c" ? ">{\\centering\\arraybackslash}X" : a === "r" ? ">{\\raggedleft\\arraybackslash}X" : ">{\\raggedright\\arraybackslash}X");

/** The footnote texts queued while a table or figure was built, as \\footnotetext lines that follow it. */
function deferred(ctx) {
  const d = ctx.defer ?? [];
  if (!d.length) return [];
  return [`\\addtocounter{footnote}{-${d.length}}`, ...d.map((t) => `\\stepcounter{footnote}\\footnotetext[\\value{footnote}]{${t}}`)];
}

function listTex(items, ctx) {   // items: [{ ordered, text, kids: [] }]
  if (!items.length) return "";
  const env = items[0].ordered ? "enumerate" : "itemize";
  const body = items.map((it) => `\\item ${(ctx.lineAt && it.idx !== undefined ? (ctx.line = ctx.lineAt(ctx.listOff + it.idx)) : 0, inline(it.text, ctx))}${it.kids.length ? `\n${listTex(it.kids, ctx)}` : ""}`).join("\n");
  return `\\begin{${env}}\n${body}\n\\end{${env}}`;
}

function parseList(lines, i) {
  const rows = [];
  while (i < lines.length) {
    const m = LIST.exec(lines[i]);
    if (m && rows.length && m[1].length === rows[0].indent && /\d/.test(m[2]) !== rows[0].ordered) break;   // bullets then numbers: two lists
    if (m) { rows.push({ idx: i, indent: m[1].replace(/\t/g, "    ").length, ordered: /\d/.test(m[2]), text: m[3] }); i++; continue; }
    // a continuation line (indented, not a block start) joins the last item; a blank line ends the list unless an item follows
    if (rows.length && lines[i].trim() && /^\s+\S/.test(lines[i]) && !blockStart(lines[i].trim())) { rows[rows.length - 1].text += ` ${lines[i].trim()}`; i++; continue; }
    if (!lines[i].trim() && i + 1 < lines.length && LIST.test(lines[i + 1])) { i++; continue; }
    break;
  }
  const root = { kids: [], indent: -1 }, stack = [root];
  for (const r of rows) {
    while (stack.length > 1 && r.indent <= stack[stack.length - 1].indent) stack.pop();
    const node = { idx: r.idx, ordered: r.ordered, text: r.text, kids: [], indent: r.indent };
    stack[stack.length - 1].kids.push(node);
    stack.push(node);
  }
  return { items: root.kids, next: i };
}

const FN_DEF = /^\[\^([^\]\s]+)\]:[ \t]*(.*)$/;
/**
 * Cuts footnote definitions (`[^id]: text`, continued by lazy lines and by paragraphs indented 4 spaces) out of the lines, outside code
 * fences, and leaves a marker line in their place. `defs` gets { id, raw, used }; `notes` maps each first id to { text, label, used }.
 */
function takeDefinitions(ls, notes, defs, prefix, map) {
  const out = [];
  let fence = null;
  for (let i = 0; i < ls.length; i++) {
    const line = ls[i], f = FENCE.exec(line);
    if (fence) { if (line.trim().startsWith(fence)) fence = null; out.push(line); map.push(i); continue; }
    if (f) { fence = f[1]; out.push(line); map.push(i); continue; }
    const m = FN_DEF.exec(line);
    if (!m) { out.push(line); map.push(i); continue; }
    const paras = [m[2].trim()], raw = [line];
    let j = i + 1, blank = false;
    while (j < ls.length) {
      const l = ls[j];
      if (/^ {4,}\S/.test(l)) { if (blank) paras.push(l.trim()); else paras[paras.length - 1] = `${paras[paras.length - 1]} ${l.trim()}`.trim(); blank = false; }
      else if (!l.trim()) { if (!/^ {4,}\S/.test(ls[j + 1] ?? "")) break; blank = true; }
      else if (!blank && paras[paras.length - 1] && !blockStart(l) && !FN_DEF.test(l)) paras[paras.length - 1] += ` ${l.trim()}`;
      else break;
      raw.push(l); j++;
    }
    const d = { id: m[1], raw: raw.join("\n"), used: false, line: i };
    if (!notes.has(m[1])) {
      const n = { text: paras.join("\n\n"), tag: `fn:${prefix}-${labelId(m[1])}`, used: false };
      notes.set(m[1], n);
      Object.defineProperty(d, "used", { get: () => n.used });
    }
    out.push("", `\uE000FN${defs.length}\uE001`, "");
    map.push(i, i, i);
    defs.push(d);
    i = j - 1;
  }
  return out;
}

/** A Markdown body as LaTeX. Callouts and other divs recurse into the same counters, labels and warnings. */
export function mdToLatex(md, { depth = 1, prefix = "s", lineOffset = 0, tableStyle = "", space = SPACE_DEFAULT } = {}) {
  const src = String(md ?? "").replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n");
  const notes = new Map(), defs = [];
  const map = [], lines = takeDefinitions(src, notes, defs, prefix, map);
  const warnings = [];
  // every warning is stamped with the 1-based source line being converted (ctx.line)
  warnings.push = (...w) => { for (const x of w) if (x.line === undefined && ctx.line) x.line = ctx.line; return Array.prototype.push.apply(warnings, w); };
  const lineAt = (g) => lineOffset + (map[g] ?? 0) + 1;
  const ctx = { cites: new Set(), warnings, line: 0, listOff: 0, lineAt, notes, defer: null, protect: false, inNote: false };
  const figures = [], tables = [];
  src.forEach((l, k) => { for (const c of unmappedChars(l)) warnings.push({ code: "unicode-unmapped", message: fill(S.warn.unicode, { char: c, code: c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0") }), line: lineOffset + k + 1 }); });
  let figN = 0, tblN = 0;

  const table = (head, aligns, rows, caption, id) => {
    tblN++;
    const label = labelId(id ? id.replace(/^tbl:/, "tbl:") : `tbl:${prefix}-${tblN}`);
    const lab = label.startsWith("tbl:") ? label : `tbl:${label}`;
    if (!caption) ctx.warnings.push({ code: "table-no-caption", message: S.warn.tableNoCaption });
    tables.push({ label: lab, caption: caption ?? "" });
    const n = head.length, spec = `|${head.map((_, k) => colSpec(aligns[k])).join("|")}|`;
    const saved = ctx.defer; ctx.defer = [];   // a footnote in a table is a mark here and its text follows the table
    const row = (r) => Array.from({ length: n }, (_, k) => inline(r[k] ?? "", ctx)).join(" & ") + " \\\\";
    if (tableStyle === "corporate") {   // booktabs rules, header fill, banded rows, padding; no vertical rules
      const cspec = head.map((_, k) => colSpec(aligns[k])).join("");
      const cres = ["\\begin{table}[!htbp]", ...(caption ? [`\\caption{${inline(caption, ctx)}}`] : []), `\\label{${lab}}`, "\\centering",
        "\\begingroup\\renewcommand{\\arraystretch}{1.3}\\setlength{\\tabcolsep}{7pt}\\rowcolors{2}{white}{corprow}",
        `\\begin{tabularx}{\\linewidth}{${cspec}}`, "\\toprule", "\\rowcolor{corphead}" + head.map((c) => `\\textbf{${inline(c, ctx)}}`).join(" & ") + " \\\\", "\\midrule",
        ...rows.map(row), "\\bottomrule", "\\end{tabularx}", "\\endgroup", "\\end{table}"];
      cres.push(...deferred(ctx));
      ctx.defer = saved;
      return cres.join("\n");
    }
    const res = ["\\begin{table}[H]",...(caption ? [`\\caption{${inline(caption, ctx)}}`] : []), `\\label{${lab}}`, "\\centering", "\\small",
      `\\begin{tabularx}{\\linewidth}{${spec}}`, "\\hline", head.map((c) => `\\textbf{${inline(c, ctx)}}`).join(" & ") + " \\\\", "\\hline",
      ...rows.map(row), "\\hline", "\\end{tabularx}", "\\end{table}"];
    res.push(...deferred(ctx));
    ctx.defer = saved;
    return res.join("\n");
  };

  // A Quarto div: a callout becomes a quote with a bold title; any other div keeps its text and is reported.
  const div = (a, inner, off) => {
    const kind = a.classes.map((c) => CALLOUT.exec(c)).find(Boolean)?.[1];
    if (!kind) {
      for (const c of [...a.classes, ...(a.id ? [`#${a.id}`] : [])]) ctx.warnings.push({ code: "div-class-ignored", message: fill(S.warn.divIgnored, { cls: c }) });
      return blocks(inner, off).join("\n\n");
    }
    for (const k of Object.keys(a.kv)) if (k !== "title") ctx.warnings.push({ code: "callout-option-ignored", message: fill(S.warn.calloutOption, { key: k }) });
    let title = a.kv.title, rest = inner, restOff = off;
    let k0 = 0;
    while (k0 < inner.length && !inner[k0].trim()) k0++;
    if (title === undefined && k0 < inner.length && headLine(inner[k0])) {
      const hm = headLine(inner[k0]), ha = attrs(hm.attr);
      title = hm.text; rest = inner.slice(k0 + 1); restOff = off + k0 + 1;
      // the title is bold text, not a section, so the heading's label and attributes cannot be kept: report them
      for (const x of [...(ha.id ? [`#${ha.id}`] : []), ...ha.classes.map((c) => `.${c}`), ...Object.keys(ha.kv)]) ctx.warnings.push({ code: "heading-attr-ignored", message: fill(S.warn.headingAttr, { attr: x }) });
    }
    const body = blocks(rest, restOff).join("\n\n");
    return `\\begin{quote}\n\\textbf{${inline(title ?? S.callout[kind], ctx)}}\\par${body ? `\n${body}` : ""}\n\\end{quote}`;
  };

  const blocks = (ls, off = 0) => {
    const out = [];
    let i = 0, pendingCaption = null;
    while (i < ls.length) {
      const line = ls[i], t = line.trim();
      if (!t) { i++; continue; }
      ctx.line = lineAt(off + i);
      let m, hd;
      if ((m = FENCE.exec(line))) {
        const fence = m[1]; const body = [];
        if (/^\{/.test(m[2])) ctx.warnings.push({ code: "code-block-unsupported", message: fill(S.warn.codeBlock, { lang: m[2] }) });
        i++;
        while (i < ls.length && !ls[i].trim().startsWith(fence)) body.push(ls[i++]);
        i++;
        if (body.some((l) => /\\end\s*\{verbatim\}/.test(l))) {   // a line that ends the verbatim would let LaTeX run: typeset it as text
          ctx.warnings.push({ code: "unsafe-code", message: fill(S.warn.unsafe, { what: "A code block that contains an end-of-verbatim line" }) });
          out.push(`\\begin{flushleft}\\ttfamily\\small\n${body.map((l) => texEscape(l)).join("\\\\\n")}\n\\end{flushleft}`);
        } else out.push(`\\begin{verbatim}\n${body.join("\n")}\n\\end{verbatim}`);
      } else if ((hd = headLine(line))) {
        const a = attrs(hd.attr);
        for (const c of a.classes) if (c !== "unnumbered") ctx.warnings.push({ code: "heading-attr-ignored", message: fill(S.warn.headingAttr, { attr: `.${c}` }) });
        for (const k of Object.keys(a.kv)) ctx.warnings.push({ code: "heading-attr-ignored", message: fill(S.warn.headingAttr, { attr: k }) });
        const d = Math.min(5, depth + hd.level), starred = a.classes.includes("unnumbered") && d <= 3 ? "*" : "";
        ctx.protect = true;
        const htex = inline(hd.text, ctx);
        ctx.protect = false;
        out.push(`${reserveAt(d, ls, i + 1, hd.level, space)}\n\\${SECTION_CMD[d]}${starred}{${htex}}${a.id ? `\\label{${labelId(a.id.startsWith("sec:") ? a.id : `sec:${a.id}`)}}` : ""}`);
        i++;
      } else if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { out.push("\\noindent\\rule{\\linewidth}{0.4pt}"); i++; }
      else if (DIV_CLOSE.test(line)) { ctx.warnings.push({ code: "div-stray", message: S.warn.divStray }); i++; }
      else if (DIV_OPEN.test(line)) {
        const a = attrs(DIV_OPEN.exec(line)[1]);
        let nest = 1, j = i + 1;
        while (j < ls.length) {
          const f = FENCE.exec(ls[j]);
          if (f) { j++; while (j < ls.length && !ls[j].trim().startsWith(f[1])) j++; }   // a code block's lines are never divs
          else if (DIV_OPEN.test(ls[j])) nest++;
          else if (DIV_CLOSE.test(ls[j]) && --nest === 0) break;
          j++;
        }
        if (j >= ls.length) ctx.warnings.push({ code: "div-unclosed", message: S.warn.divUnclosed });
        const inner = ls.slice(i + 1, j), innerOff = off + i + 1;
        i = j + 1;
        out.push(div(a, inner, innerOff));
      }
      else if ((m = CAPTION.exec(t))) {
        // a caption goes before a table (blank lines allowed); a caption after a table was taken by the table below.
        // With no table after it, the line is kept as a paragraph, so its text is not lost.
        let j = i + 1;
        while (j < ls.length && !ls[j].trim()) j++;
        if (j < ls.length && /^\s*\|/.test(ls[j])) { pendingCaption = { text: m[1], id: m[2] }; i++; }
        else { ctx.warnings.push({ code: "caption-orphan", message: S.warn.captionOrphan }); out.push(inline(t, ctx)); i++; }
      } else if (/^\s*\|/.test(line) && i + 1 < ls.length && SEP.test(ls[i + 1]) && /\|/.test(ls[i + 1])) {
        const head = cells(line), aligns = cells(ls[i + 1]).map((c) => (/^:-+:$/.test(c) ? "c" : /-:$/.test(c) ? "r" : "l"));
        i += 2;
        const rows = [];
        while (i < ls.length && /^\s*\|/.test(ls[i])) rows.push(cells(ls[i++]));
        let cap = pendingCaption; pendingCaption = null;
        if (!cap) {   // a caption line after the table (one blank line allowed)
          let j = i; while (j < ls.length && !ls[j].trim()) j++;
          const c = j < ls.length ? CAPTION.exec(ls[j].trim()) : null;
          if (c) { cap = { text: c[1], id: c[2] }; i = j + 1; }
        }
        out.push(table(head, aligns, rows, cap?.text, cap?.id));
      } else if ((m = IMAGE.exec(t))) {
        // A run of image lines separated only by blank lines (no other text) is ONE figure with subfigures. Any other non-blank
        // line ends the run. An optional shared caption is the line right after the last image (no blank between), if it starts
        // with "Figure:" or "Caption:" (any case). A lone image is as before.
        const run = [m];
        let j = i + 1;
        for (;;) {
          let k = j;
          while (k < ls.length && !ls[k].trim()) k++;
          if (k < ls.length && IMAGE.test(ls[k].trim())) { run.push(IMAGE.exec(ls[k].trim())); j = k + 1; }
          else break;
        }
        let shared = null;
        const sm = j < ls.length ? SHARED_CAPTION.exec(ls[j].trim()) : null;
        if (run.length > 1 && sm) { shared = sm[1].trim(); j++; }
        figN++;
        const items = run.map((x) => {
          const at = attrs(x[3] ?? "");
          let wid = "\\linewidth";
          for (const [k, v] of Object.entries(at.kv)) {
            if (k === "caption" || k === "alt" || k === "fig-align") continue;   // caption used below; fig-align read below
            const w = k === "width" ? figWidth(v) : null;
            if (w) wid = w; else ctx.warnings.push({ code: "image-attr-ignored", message: fill(S.warn.imageAttr, { attr: `${k}=${v}` }) });
          }
          // the path is URL-decoded once (%20 is a space); a malformed escape decodes to null and safe() rejects it
          let name = null;
          try { name = decodeURIComponent(x[2]); } catch { name = null; }
          // caption= or alt= supply the caption when the image text is empty (pandoc-style attributes)
          const caption = x[1].trim() || at.kv.caption || at.kv.alt || "";
          return { src: x[2], caption, id: at.id, wid, align: figAlign(at.kv["fig-align"]), pct: /%$/.test(at.kv.width ?? "") && figWidth(at.kv.width) !== null, file: name === null ? null : name.replace(/\.svg$/i, "") };
        });
        const gid = items.find((it) => it.id)?.id ?? null;
        for (const it of items.slice(1)) if (it.id && it.id !== gid) ctx.warnings.push({ code: "image-attr-ignored", message: fill(S.warn.imageAttr, { attr: `#${it.id}` }) });
        const label = labelId(gid ? (gid.startsWith("fig:") ? gid : `fig:${gid}`) : `fig:${prefix}-${figN}`);
        // the decoded path goes into \includegraphics{...} raw, so only names that cannot close the brace or start TeX are allowed:
        // ASCII letters, digits, _ space . , + ( ) - and / between non-empty segments. Non-ASCII is rejected: untested in pdflatex.
        // Rejected: { } \ % # & ^ ~ $ : ; controls, absolute paths, . and .. segments, trailing spaces. Spaces and parentheses are inert inside the braces.
        const SAFE_NAME = /^[A-Za-z0-9_][A-Za-z0-9_ .,+()\/-]*$/;
        const safe = (it) => it.file !== null && SAFE_NAME.test(it.file)
          && it.file.split("/").every((seg) => seg !== "" && seg !== "." && seg !== ".." && !seg.endsWith(" "));
        const unsafeBox = (it) => {
          ctx.warnings.push({ code: "unsafe-figure", message: fill(S.warn.unsafe, { what: `The figure file ${it.src} (a plain relative name is needed)` }) });
          return "\\fbox{figure}";
        };
        ctx.defer = [];
        if (items.length === 1) {
          const it = items[0];
          if (!safe(it)) out.push(unsafeBox(it));
          else {
            figures.push({ file: it.file, source: it.src, label, caption: it.caption });
            if (!it.caption.trim()) ctx.warnings.push({ code: "figure-no-caption", message: fill(S.warn.figureNoCaption, { name: it.src }) });
            out.push(["\\begin{figure}[H]", alignCmd(it.align), ...(capAlign(it.align) ? [capAlign(it.align)] : []), `\\includegraphics[width=${it.wid}]{${it.file}}`, `\\caption{${inline(it.caption, ctx)}}`, `\\label{${label}}`, "\\end{figure}", ...deferred(ctx)].join("\n"));
          }
        } else {
          // rows: up to 3 per row, the rows as even as possible (5 = 3+2, 7 = 3+2+2); a row of 2 takes halves, 3 thirds
          const sizes = rowSizes(items.length);
          let k = 0;
          const rows = sizes.map((n) => {
            const cells = items.slice(k, k += n).map((it) => {
              const w = it.pct ? it.wid.replace(/\\linewidth$/, "") : n === 3 ? "0.32" : "0.48";   // a percentage width sizes the subfigure; the image fills it
              const body = !safe(it) ? unsafeBox(it) : (() => {
                figures.push({ file: it.file, source: it.src, label, caption: it.caption });
                if (!it.caption.trim()) ctx.warnings.push({ code: "figure-no-caption", message: fill(S.warn.figureNoCaption, { name: it.src }) });
                return `\\includegraphics[width=${it.pct ? "\\linewidth" : it.wid}]{${it.file}}` + (it.caption.trim() ? `\n\\caption{${inline(it.caption, ctx)}}` : "");
              })();
              // each subfigure's caption follows its own image's fig-align
              return `\\begin{subfigure}[b]{${w}\\linewidth}\n${alignCmd(it.align)}\n${capAlign(it.align) ? capAlign(it.align) + "\n" : ""}${body}\n\\end{subfigure}`;
            });
            return cells.join("\\hfill\n");
          });
          // the shared caption follows the first image's fig-align
          const lead = items[0].align;
          out.push(["\\begin{figure}[H]", alignCmd(lead), rows.join("\n\\par\\smallskip\n"), ...(capAlign(lead) ? [capAlign(lead)] : []), `\\caption{${shared ? inline(shared, ctx) : ""}}`, `\\label{${label}}`, "\\end{figure}", ...deferred(ctx)].join("\n"));
        }
        ctx.defer = null;
        i = j;
      } else if (/^\s*\$\$/.test(line)) {
        let text = t.slice(2); const body = [];
        if (/\$\$/.test(text)) { body.push(text.slice(0, text.indexOf("$$"))); text = text.slice(text.indexOf("$$") + 2); i++; }
        else { if (text.trim()) body.push(text); i++; while (i < ls.length && !/\$\$/.test(ls[i])) body.push(ls[i++]); const end = ls[i] ?? ""; body.push(end.slice(0, end.indexOf("$$"))); text = end.slice(end.indexOf("$$") + 2); i++; }
        const id = /\{#(eq:[\w:-]+|[\w-]+)\}/.exec(text)?.[1];
        let math = body.join("\n").trim();
        if (unsafeMath(math)) { ctx.warnings.push({ code: "unsafe-math", message: fill(S.warn.unsafe, { what: "A display formula" }) }); math = `\\text{${texEscape(math)}}`; }
        out.push(id ? `\\begin{equation}\\label{${labelId(id.startsWith("eq:") ? id : `eq:${id}`)}}\n${math}\n\\end{equation}` : `\\[\n${math}\n\\]`);
      } else if (/^\s*>/.test(line)) {
        const body = [];
        while (i < ls.length && /^\s*>/.test(ls[i])) body.push(ls[i++].replace(/^\s*>\s?/, ""));
        out.push(`\\begin{quote}\n${inline(body.join(" ").trim(), ctx)}\n\\end{quote}`);
      } else if (LIST.test(line)) {
        const r = parseList(ls, i);
        ctx.listOff = off;
        i = r.next;
        out.push(listTex(r.items, ctx));
      } else if (i + 1 < ls.length && /^\s*(=+|-+)\s*$/.test(ls[i + 1])) {   // setext heading: "Title" over === (level 1) or --- (level 2)
        const d = Math.min(5, depth + (/=/.test(ls[i + 1]) ? 1 : 2));
        ctx.protect = true;
        const stex = inline(t, ctx);
        ctx.protect = false;
        out.push(`${reserveAt(d, ls, i + 2, /=/.test(ls[i + 1]) ? 1 : 2, space)}\n\\${SECTION_CMD[d]}{${stex}}`);
        i += 2;
      } else {
        const body = [line.trim()], i0 = i;
        i++;
        while (i < ls.length && !blockStart(ls[i])) body.push(ls[i++].trim());
        out.push(body.map((l, k) => (ctx.line = lineAt(off + i0 + k), /( {2,}|\\)$/.test(ls[i - body.length + k] ?? "") && k < body.length - 1 ? `${inline(l.replace(/\\$/, ""), ctx)}\\\\` : inline(l, ctx))).join("\n"));
      }
    }
    if (pendingCaption) ctx.warnings.push({ code: "caption-orphan", message: S.warn.captionOrphan });
    return out;
  };

  let tex = blocks(lines).join("\n\n");
  // a definition line was replaced by a marker: a used one leaves no text, an unused one stays visible as plain text
  tex = tex.replace(/(?:\n\n)?\uE000FN(\d+)\uE001/g, (_, k) => {
    const d = defs[+k];
    if (d.used) return "";
    ctx.line = lineAt(map.indexOf(d.line));
    ctx.warnings.push({ code: "footnote-unused", message: fill(S.warn.footnoteUnused, { id: d.id }) });
    return `${_.startsWith("\n") ? "\n\n" : ""}${texEscape(d.raw)}`;
  }).replace(/^\n+/, "");
  return { tex, cites: ctx.cites, figures, tables, warnings: ctx.warnings };
}

const FM_KEYS = ["title", "author", "date", "abstract"];
const unquote = (s) => { const q = /^(["'])(.*)\1$/.exec(s); return q ? q[2] : s; };

/**
 * The YAML front matter at the top of a file. Only title, author (a list or one name), date and abstract (text or a `|` block) are
 * read; every other key is reported. Text with no front matter, or with no closing line, is the body.
 */
export function parseFrontMatter(md) {
  const text = String(md ?? "").replace(/\r\n?/g, "\n");
  const lines = text.split("\n");
  const warnings = [];
  const ignored = (key, line) => ({ code: "front-matter-ignored", message: fill(S.warn.frontIgnored, { key }), line });
  if (lines[0]?.trim() !== "---") return { meta: {}, body: text, bodyStart: 0, warnings };
  const end = lines.findIndex((l, k) => k > 0 && /^(---|\.\.\.)\s*$/.test(l));
  if (end < 0) return { meta: {}, body: text, bodyStart: 0, warnings: [{ code: "front-matter-unclosed", message: S.warn.frontUnclosed, line: 1 }] };
  const y = lines.slice(1, end), raw = {}, lineOfKey = {};
  for (let k = 0; k < y.length; k++) {
    const m = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(y[k]);
    if (!m) { if (y[k].trim()) warnings.push(ignored(y[k].trim(), k + 2)); continue; }
    lineOfKey[m[1]] = k + 2;
    const cont = [];
    let j = k + 1;
    while (j < y.length && (!y[j].trim() || /^\s/.test(y[j]))) cont.push(y[j++]);
    while (cont.length && !cont[cont.length - 1].trim()) cont.pop();
    k = j - 1;
    const v = m[2].trim();
    if (/^[|>][+-]?$/.test(v)) {   // | keeps the line breaks, > folds them; |- and >- strip the final newline
      const widths = cont.filter((l) => l.trim()).map((l) => /^\s*/.exec(l)[0].length);
      const ind = widths.length ? Math.min(...widths) : 0;
      raw[m[1]] = v[0] === "|"
        ? cont.map((l) => (l.trim() ? l.slice(ind) : "")).join("\n").trim()
        : cont.map((l) => l.trim()).filter(Boolean).join(" ");
    } else if (/^\[.*\]$/.test(v)) raw[m[1]] = v.slice(1, -1).split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map((s) => unquote(s.trim())).filter(Boolean);   // commas inside quotes do not split   // flow list
    else if (v === "") {
      const items = [];
      for (const l of cont) {
        if (/^\s*-\s+/.test(l)) items.push(unquote(l.replace(/^\s*-\s+(name:\s*)?/, "").trim()));
        else if (l.trim()) warnings.push(ignored(l.trim().split(":")[0], k + 2));
      }
      if (items.length) raw[m[1]] = items;
    } else raw[m[1]] = unquote([v, ...cont.map((l) => l.trim()).filter(Boolean)].join(" "));   // a plain scalar may wrap onto indented lines
  }
  const meta = {};
  for (const [key, val] of Object.entries(raw)) {
    if (!FM_KEYS.includes(key)) { warnings.push(ignored(key, lineOfKey[key])); continue; }
    if (key === "author") meta.author = Array.isArray(val) ? val : [val];
    else meta[key] = Array.isArray(val) ? val.join(" ") : val;
  }
  return { meta, body: lines.slice(end + 1).join("\n"), bodyStart: end + 1, warnings };
}

/**
 * The References section body as bibitems. Each list item is `[key] text` (or `@key text`); an item with no key gets ref1, ref2...
 * @returns {{ items: { key: string, text: string }[], tex: string, warnings: object[] }}
 */
export function bibItems(md) {
  const lines = String(md ?? "").replace(/\r\n?/g, "\n").split("\n"), items = [], warnings = [];
  let cur = null;
  for (const l of lines) {
    const m = LIST.exec(l);
    if (m) { cur = { text: m[3].trim() }; items.push(cur); }
    else if (cur && l.trim()) cur.text += ` ${l.trim()}`;
    else if (!l.trim()) cur = cur;
  }
  const seen = new Set();
  const out = items.map((it, n) => {
    const km = /^(?:\[@?([\w:.-]+)\]|@([\w:.-]+)[:\s])\s*(.*)$/.exec(it.text);
    let key = km ? labelId(km[1] ?? km[2]) : `ref${n + 1}`;
    if (!km) warnings.push({ code: "ref-no-key", message: fill(S.warn.refNoKey, { n: n + 1 }) });
    if (seen.has(key)) { warnings.push({ code: "ref-duplicate", message: fill(S.warn.refDuplicate, { key }) }); key = `${key}-${n + 1}`; }
    seen.add(key);
    return { key, text: km ? km[3] : it.text };
  });
  const ctx = { cites: new Set(), warnings: [] };
  const tex = out.length ? `\\begin{thebibliography}{${Math.max(9, out.length)}}\n${out.map((r) => `\\bibitem{${r.key}} ${inline(r.text, ctx)}`).join("\n")}\n\\end{thebibliography}` : "";
  return { items: out, tex, warnings };
}
