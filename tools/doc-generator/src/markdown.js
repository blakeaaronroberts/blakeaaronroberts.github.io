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
// footnotes (`[^id]` with `[^id]: text` below, or inline `^[text]`, as \\footnote), `[@key; @key2]`, `[see @key, p. 5]`, `[-@key]`, `@key`, `@key [p. 5]` and cross references `@fig:id` `@tbl:id` `@eq:id` `@sec:id`.
// amsmath displays written as LaTeX (\\begin{align} ...) pass after the same check as other maths. Lists and quotes may hold any block. HTML comments are left out of the LaTeX and reported.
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
const SYMBOLS = { "∑": "\\sum", "∫": "\\int", "∂": "\\partial", "∇": "\\nabla", "∈": "\\in", "⊕": "\\oplus", "⊗": "\\otimes", "⊙": "\\odot", "∧": "\\wedge", "∨": "\\vee", "¬": "\\neg", "⋅": "\\cdot", "÷": "\\div",
  "⇒": "\\Rightarrow", "⇔": "\\Leftrightarrow", "←": "\\leftarrow", "↔": "\\leftrightarrow", "∀": "\\forall", "∃": "\\exists", "∝": "\\propto", "¹": "{}^{1}", "²": "{}^{2}", "³": "{}^{3}" };
for (const [k, v] of Object.entries({ ...GREEK, ...SYMBOLS })) UNICODE[k] = M(v);
for (const [k, v] of Object.entries({ "─": "-", "━": "-", "│": "\\textbar{}", "┃": "\\textbar{}", "✓": M("\\checkmark"), "✔": M("\\checkmark"), "✗": M("\\times"), "✘": M("\\times") })) UNICODE[k] = v;
for (const [k, v] of Object.entries({ "√": "\\surd", "∅": "\\emptyset", "⊂": "\\subset", "⊆": "\\subseteq", "⊃": "\\supset", "⊇": "\\supseteq", "∪": "\\cup", "∩": "\\cap", "∉": "\\notin", "≡": "\\equiv", "≪": "\\ll", "≫": "\\gg", "≅": "\\cong", "∼": "\\sim",
  "↑": "\\uparrow", "↓": "\\downarrow", "∏": "\\prod", "′": "{}^{\\prime}", "″": "{}^{\\prime\\prime}", "½": "\\frac{1}{2}", "¼": "\\frac{1}{4}", "¾": "\\frac{3}{4}", "⁺": "{}^{+}", "⁻": "{}^{-}", "₊": "{}_{+}", "₋": "{}_{-}" })) UNICODE[k] = M(v);
[..."⁰⁴⁵⁶⁷⁸⁹"].forEach((c, k) => { UNICODE[c] = M(`{}^{${"0456789"[k]}}`); });
[..."₀₁₂₃₄₅₆₇₈₉"].forEach((c, k) => { UNICODE[c] = M(`{}_{${k}}`); });
Object.assign(UNICODE, { "•": "\\textbullet{}", "‐": "-", "‑": "-", "€": "\\texteuro{}", "™": "\\texttrademark{}", "©": "\\textcopyright{}", "®": "\\textregistered{}", "§": "\\S{}", "\u2002": " ", "\u2003": " ", "\u2009": "\\,", "\u202F": "\\," });
for (const k of "├└┌┐┘┤┬┴┼") UNICODE[k] = "+";   // directory trees
/** Preamble lines that let pdflatex print the mapped characters that stay as they are in the LaTeX (inside verbatim). */
export const unicodeDecls = (tex) => [...new Set(String(tex).match(/[\u2009\u202F‐‑′″⁰-₋Ͱ-῿℀-⿿]/g) ?? [])].filter((ch) => UNICODE[ch])
  .map((ch) => `\\DeclareUnicodeCharacter{${ch.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")}}{${UNICODE[ch]}}`);
/** Input text without the characters TeX refuses (controls) or this file uses as markers (U+E000, U+E001), and without zero-width ones and soft hyphens. */
const cleanText = (s) => String(s ?? "").replace(/[\u00AD\u200B-\u200D\u2060\uFEFF]/g, "").replace(/\r\n?/g, "\n").replace(/[\x00-\x08\x0B-\x1F\x7F\uE000\uE001]/g, " ");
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

// Every open-ended pattern is bounded (3000 characters), so text full of unmatched marks stays linear.
const CODE = "(?<!`)(?<tick>`+)(?!`)(?<ctext>[\\s\\S]{0,2000}?[^`])\\k<tick>(?!`)";
const MATH = "[^\\s$](?:[^$]{0,3000}?[^\\s$])?";
const DMATH = "\\$\\$[^$]{1,3000}\\$\\$";
const CITE_KEYS = "-?@[\\w:.-]+(?:\\s*,\\s*-?@[\\w:.-]+)*";
const CITE_ITEM = `(?:[^\\[\\]@;]{0,300}[\\s(])?${CITE_KEYS}(?:[^\\w:.\\-\\[\\]@;][^\\[\\]@;]{0,299})?`;   // the text after a key starts with no key character: one way to read it
const NOT_KEY = "(?<![\\w@./-])(?<!https?:\\/\\/[^\\s<>]{0,200})";   // an @ in an address or a bare URL is no citation
const RE = new RegExp([
  `(?<code>${CODE})`,                                                       
  `|(?<dmath>${DMATH})`,                                                    // $$...$$ inside a line
  `|\\$(?<math>${MATH})\\$(?!\\d)`,
  "|\\[\\^(?<fnid>[^\\]\\s]{1,200})\\]",                                    // footnote reference [^id]
  "|\\^\\[(?<fninl>(?:[^\\[\\]\\\\]|\\\\.|\\[[^\\[\\]]*\\])*)\\](?!\\()",           // inline footnote ^[text]
  `|\\[(?<cite>${CITE_ITEM}(?:;${CITE_ITEM})*)\\](?!\\()`,   // [@a; @b], [see @a, p. 5; -@b]
  "|@(?<xk>fig|tbl|eq|sec):(?<xid>[A-Za-z0-9_-]+(?:[.:][A-Za-z0-9_-]+)*)",
  `|(?=-?@)${NOT_KEY}` + "-?@(?!(?:fig|tbl|eq|sec)-)(?<bare>[A-Za-z_](?:[\\w:.-]{0,200}[A-Za-z0-9_])?)(?:[ ]\\[(?<loc>[^\\[\\]@^][^\\[\\]@]{0,200})\\](?!\\())?",   // @key, @key [p. 5]
  "|(?<img>!)?\\[(?<ltext>[^\\]]{0,1000})\\]\\((?<lurl>(?:[^()\\s]|\\([^()\\s]*\\))+)(?:\\s+\"[^\"]*\")?\\)",
  "|\\*\\*\\*(?<bi>(?=[^\\s*])[\\s\\S]{0,3000}?[^\\s*])\\*\\*\\*(?!\\*)",
  "|\\*\\*(?<b1>(?=\\S)[\\s\\S]{0,3000}?\\S)\\*\\*(?!\\*)",
  "|__(?<b2>(?=\\S)[\\s\\S]{0,3000}?\\S)__",
  "|\\*(?<i1>(?=[^\\s*])[\\s\\S]{0,3000}?[^\\s*])\\*",
  "|(?<![A-Za-z0-9])_(?<i2>(?=[^\\s_])[\\s\\S]{0,3000}?[^\\s_])_(?![A-Za-z0-9])",
  "|<(?<auto>https?:\\/\\/[^>\\s]+)>",
  "|(?<br><br\\s*\\/?>)",
  "|&(?<ent>#\\d{1,6}|#[xX][0-9A-Fa-f]{1,5}|[A-Za-z]{2,8});",
  "|\\\\(?<esc>[\\\\`*_{}\\[\\]()#+\\-.!$|<>@~^%&])",
].join(""), "g");

const URL_CHARS = { "{": "%7B", "}": "%7D", "^": "%5E", "\\": "%5C", "~": "%7E" };
/** A URL for \href or \url: braces, carets, tildes and backslashes are percent-encoded so they cannot end the argument; % and # are escaped. */
const url = (u) => u.replace(/[{}^\\~]/g, (c) => URL_CHARS[c]).replace(/([%#])/g, "\\$1");

// Maths is passed to LaTeX as written, except where it would run commands, read files or end the formula. Refused: engine primitives
// (pdfTeX, XeTeX, LuaTeX), commands that read, write, define or hook, ^^ escapes, comments, delimiters, unbalanced braces and environments.
const UNSAFE_WORD = new RegExp("^(?:if(?!f$)|(?:if(?!f$)|pdf|XeTeX|lua|every|file|show|new|RequirePackage|LoadClass|NewDocument|RenewDocument|ProvideDocument|DeclareDocument|NewExpandable)[A-Za-z]*|" + ("input include includeonly InputIfFileExists IfFileExists openin openout closein closeout read readline write immediate " +
  "catcode csname def edef gdef xdef let futurelet expandafter scantokens usepackage special includegraphics includepdf verbatiminput lstinputlisting endinput newread newwrite " +
  "jobname detokenize unexpanded meaning fontname romannumeral newcommand renewcommand providecommand DeclareRobustCommand newenvironment renewenvironment uppercase lowercase directlua latelua makeatletter ExplSyntaxOn UseName ExpandArgs AtBeginDocument " +
  "AtEndDocument AddToHook addtocontents addcontentsline ShellEscape bibliography filecontents document enddocument verbatim endverbatim font chardef mathchardef NewCommandCopy RenewCommandCopy DeclareCommandCopy href hyperref url " +
  "mdfivesum loop repeat else fi or begingroup endgroup bgroup egroup par output shipout aftergroup afterassignment message errmessage batchmode nonstopmode scrollmode errorstopmode " +
  "advance global long outer protected the cr crcr noalign omit span halign valign").replaceAll(" ", "|") + ")$");
const MATH_ENVS = new Set("matrix pmatrix bmatrix Bmatrix vmatrix Vmatrix smallmatrix cases aligned alignedat gathered split array subarray".split(" "));
/** Maths source as LaTeX: entities and Unicode symbols become characters and commands, # a sign, amsmath's displays their inner forms. */
const normMath = (src) => src.replace(/\\[\s\S]|&(#\d{1,6}|#[xX][0-9A-Fa-f]{1,5}|[A-Za-z]{2,8});/g, (t, name) => (name && entity(name)) ?? t)
    .replace(/\\[\s\S]|#/g, (t) => (t === "#" ? "\\#" : t))
    .replace(/\\(begin|end)\{(align|alignat|gather)\*?\}/g, (_, c, e) => `\\${c}{${INNER_ENV[e]}}`)   // amsmath's own displays cannot sit inside a formula; their inner forms can
    .replace(/([_^])\s*([^\x00-\x7F])/g, "$1{$2}").replace(/[–—]/g, "-").replace(/[^\x00-\x7F]/g, (ch) => (UNICODE[ch]?.startsWith("\\text") ? `\\mbox{${UNICODE[ch]}}` : UNICODE[ch] ?? ch))
    .replace(/\n(?:[^\S\n]*\n)+/g, "\n")   // a blank line would end the formula
    .replace(/\\(?:\\\s*\[(?!\s*-?(?:\d+\.?\d*|\.\d+)\s*(?:pt|em|ex|mm|cm|in|mu|bp|pc|\\))|[\s\S])/g, (t) => (t.endsWith("[") && t.length > 2 ? "\\\\{}[" : t));   // a [ after \\ that is no length is text
/** A formula ready for LaTeX, or null when it is refused; a bare & gets the aligned it needs. `where`: "display", "line" or "cell" (a table cell or caption). */
function mathTex(src, where = "display") {
  const m = normMath(src), kind = checkMath(m, where);
  return kind === "unsafe" ? null : kind === "amp" ? `\\begin{aligned}\n${m}\n\\end{aligned}` : m;
}
const INNER_ENV = { align: "aligned", alignat: "alignedat", gather: "gathered" };
/** "unsafe", "amp" (a & outside any environment) or "ok". `where` is mathTex's, or "env" inside an amsmath display, which may hold labels. */
function checkMath(m, where) {
  if (/[_^]\s*(?:$|[}&^_])/.test(m.replace(/\\[\s\S]/g, "x"))) return "unsafe";   // nothing raised or lowered
  let amp = false, tagged = false;
  const open = [];   // the braces, \\left and environments around this point
  for (const t of m.matchAll(/\\([A-Za-z]+|[\s\S]|$)|\^\^|[%${}&]/g)) {
    const w = t[1], top = open.at(-1);
    if (t[0] === "&") { if (top === undefined) amp = true; else if (!MATH_ENVS.has(top)) return "unsafe"; }
    else if (t[0] === "{" || w === "left") open.push(t[0]);
    else if (t[0] === "}" || w === "right") { if (open.pop() !== (w ? "\\left" : "{")) return "unsafe"; }
    else if (w === undefined) return "unsafe";   // ^^, % or $
    else if (w === "begin" || w === "end") {
      const at = t.index + t[0].length, env = /^\{([A-Za-z]{1,20})\}/.exec(m.slice(at, at + 24))?.[1];
      if (!MATH_ENVS.has(env)) return "unsafe";
      if (w === "begin") open.push(env); else if (open.pop() !== env) return "unsafe";
    } else if (w === "middle" ? top !== "\\left" : w === "hline" || w === "cline" ? !MATH_ENVS.has(top) : w === "tag" ? (tagged = where !== "env", where === "line" || where === "cell" || top !== undefined)
      : w === "label" ? where !== "env" || top !== undefined : w === "\\" ? where === "cell" && !MATH_ENVS.has(top) : false) return "unsafe";   // LaTeX stops on these here
    else if (/^[A-Za-z]/.test(w) ? UNSAFE_WORD.test(w) : w === "" || "[]()@".includes(w)) return "unsafe";
  }
  return open.length || (amp && tagged) ? "unsafe" : amp ? "amp" : "ok";
}
const MAX_RUN = 100_000;   // a longer run is typeset as plain text, so a hostile paste stays fast
const RAW_TAG = /<\/?([A-Za-z][\w-]*)(?:\s[^<>]*)?\/?>/g;
const LITERAL = new RegExp(`\\\\[\\s\\S]|${CODE}|${DMATH}|\\$${MATH}\\$(?!\\d)`, "g");   // escapes, code spans and maths: no Markdown inside
/** A [ or * right after \item, \\ or a rule would be read as an option: an empty group keeps it text. */
const guard = (tex) => (/^\s*[[*]/.test(tex) ? `{}${tex}` : tex);

const DIGIT_KEY = new RegExp(`(?=@\\d)${NOT_KEY}@\\d[\\w:.-]*`, "g");
const MAX_MARK = 3000;   // the bound of the patterns above
/** Reports marks too far apart to be read as a pair. */
function checkLong(text, ctx) {
  if (text.length <= MAX_MARK) return;
  const rest = text.replace(RE, " ").replace(/\$\d/g, " ");
  if (["**", "__", "$"].some((mark) => { const at = rest.indexOf(mark); return at >= 0 && rest.lastIndexOf(mark) > at + MAX_MARK; })) ctx.warnings.push({ code: "mark-too-long", message: fill(S.warn.markTooLong, { n: MAX_MARK }) });
}

/** Warnings for inline syntax this converter does not turn into LaTeX. Code spans are not checked. */
function checkInline(s, ctx) {
  const plain = String(s ?? "").replace(LITERAL, " ");
  for (const m of plain.matchAll(RAW_TAG)) if (m[1].toLowerCase() !== "br") ctx.warnings.push({ code: "html-ignored", message: fill(S.warn.htmlIgnored, { tag: m[0] }) });
  if (ctx.notes) {
    for (const m of plain.matchAll(/\[\^([^\]\s]{1,200})\]/g)) if (!ctx.notes.has(m[1])) ctx.warnings.push({ code: "footnote-undefined", message: fill(S.warn.footnoteUndefined, { id: m[1] }) });
  } else if (/\[\^[^\]]{1,200}\]/.test(plain)) ctx.warnings.push({ code: "footnote-unsupported", message: S.warn.footnote });
  for (const m of plain.matchAll(/@(?:fig|tbl|eq|sec)-[\w-]+/g)) ctx.warnings.push({ code: "xref-unsupported", message: fill(S.warn.xref, { ref: m[0] }) });
  for (const m of plain.matchAll(DIGIT_KEY)) if (!/\[[^\]]*$/.test(plain.slice(Math.max(0, m.index - 300), m.index))) ctx.warnings.push({ code: "cite-digit", message: fill(S.warn.citeDigit, { ref: m[0] }) });
  if (String(s ?? "").includes("\\")) {
    const raw = String(s).replace(LITERAL, (t) => (/^\\[A-Za-z]$/.test(t) ? t : " "));
    for (const cmd of new Set(raw.match(/\\(?:begin|end)\{[A-Za-z*]{1,30}\}|\\[A-Za-z]{1,40}(?=[{[])/g) ?? [])) ctx.warnings.push({ code: "raw-latex", message: fill(S.warn.rawLatex, { cmd }) });
  }
  checkLong(plain, ctx);
  for (const m of plain.matchAll(/\{\{<.{0,500}?>\}\}/g)) ctx.warnings.push({ code: "shortcode-unsupported", message: fill(S.warn.shortcode, { code: m[0] }) });
}

/** One run of inline Markdown as LaTeX. `ctx` collects citations and warnings. */
export function inline(s, ctx = { cites: new Set(), warnings: [] }) {
  if (String(s ?? "").length > MAX_RUN) {
    ctx.warnings.push({ code: "inline-too-long", message: fill(S.warn.tooLong, { n: String(s).length }) });
    return texEscape(s);
  }
  let text = String(s ?? "");
  if (text.includes("<!--")) {   // a body has none left here; front matter, captions given as attributes and the like may
    const c = takeComments(text.split("\n"), false);
    for (let k = 0; k < c.found.length; k++) ctx.warnings.push({ code: "comment-removed", message: S.warn.commentRemoved });
    text = c.lines.join("\n");
  }
  checkInline(text, ctx);
  return inlineRun(text, ctx);
}

const CITE_PARTS = new RegExp(`^([^@]*?)(${CITE_KEYS})([^@]*)$`);
/** The keys of one citation, `[...]` without its brackets, as LaTeX: plain keys share a \\cite, a page or note is its option. */
function citeTex(src, ctx) {
  const parts = [], refs = [];
  let run = [];
  const flush = () => { if (run.length) parts.push(`\\cite{${run.join(",")}}`); run = []; };
  const add = (id, before = "", after = "") => {
    if (XREF.test(id)) { refs.push(xref(id.slice(0, id.indexOf(":")), id.slice(id.indexOf(":") + 1))); return; }   // [@fig:id], the pandoc-crossref form
    const key = labelId(id);
    ctx.cites.add(key);
    if (!before && !after) { run.push(key); return; }
    flush();
    const opt = after ? inlineRun(after, ctx) : "";
    // A page or note with brackets or braces is braced, so its ] or } cannot end the optional argument early.
    parts.push(`${before ? `${inlineRun(before, ctx)} ` : ""}\\cite${after ? `[${/[\[\]{}\\]/.test(after) ? `{${opt}}` : opt}]` : ""}{${key}}`);
  };
  for (const item of src.split(";")) {
    const m = CITE_PARTS.exec(item), keys = m[2].split(",").map((k) => k.trim().replace(/^-?@/, ""));
    keys.forEach((k, n) => add(k, n ? "" : m[1].trim(), n < keys.length - 1 ? "" : m[3].replace(/^\s*,?\s*/, "").trim()));
  }
  flush();
  return [...parts, ...refs].join(", ");
}

/**
 * HTML comments cut out of the lines, outside code. A comment that starts a line leaves blank lines; one inside a line leaves the rest
 * of its paragraph joined. -> { lines, idx: the source index of each line, found: [index], unclosed: index or -1 }
 */
function takeComments(ls, fences = true) {
  const out = [], idx = [], found = [];
  let unclosed = -1, fence = null, open = null, lastClose = -1;
  for (let i = ls.length - 1; i >= 0 && lastClose < 0; i--) if (ls[i].includes("-->")) lastClose = i;
  for (let i = 0; i < ls.length; i++) {
    const line = ls[i], keepLine = (l) => { out.push(l); idx.push(i); };
    if (!open && fence) { if (closesFence(line, fence)) fence = null; keepLine(line); continue; }
    const f = !open && fences ? FENCE.exec(line) : null;
    if (f) { fence = f[1]; keepLine(line); continue; }
    if (!open && !line.includes("<!--")) { keepLine(line); continue; }
    let keep = "", p = 0, blockLevel = open?.block ?? false;
    const closeAt = line.lastIndexOf("-->"), special = /\\.|`+|<!--/g, dead = new Set();
    while (p < line.length) {
      if (open) {
        const q = line.indexOf("-->", p);
        if (q < 0) break;
        p = q + 3; open = null; continue;
      }
      special.lastIndex = p;
      const m = special.exec(line);
      if (!m) { keep += line.slice(p); break; }
      let end = m.index + m[0].length;
      if (m[0][0] === "`" && !dead.has(m[0].length)) {   // a code span on this line is kept whole
        const runs = /`+/g; runs.lastIndex = end;
        let c;
        while ((c = runs.exec(line)) && c[0].length !== m[0].length);
        if (c) end = c.index + c[0].length; else dead.add(m[0].length);
      } else if (m[0] === "<!--") {
        if (lastClose > i || closeAt >= end) {
          keep += line.slice(p, m.index);
          open = { block: !keep.trim() }; blockLevel ||= open.block;
          found.push(i); p = end; continue;
        }
        if (unclosed < 0) unclosed = i;
      }
      keep += line.slice(p, end); p = end;
    }
    if (keep.trim()) keepLine(keep.trimEnd()); else if (blockLevel) keepLine("");
  }
  return { lines: out, idx, found, unclosed };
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

const ENTITIES = { nbsp: "\u00A0", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", ndash: "–", mdash: "—", hellip: "…", times: "×", deg: "°", plusmn: "±", middot: "·", micro: "µ", le: "≤", ge: "≥", ne: "≠", asymp: "≈", rarr: "→", larr: "←", infin: "∞", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”" };
/** The character an HTML entity names, or null when it is unknown or a control. */
function entity(name) {
  if (name[0] !== "#") return Object.hasOwn(ENTITIES, name) ? ENTITIES[name] : null;
  const n = /^#[xX]/.test(name) ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
  return n >= 32 && n < 0xD800 && (n < 127 || n > 159) ? String.fromCodePoint(n) : null;
}

function inlineRun(s, ctx) {
  let out = "", last = 0;
  for (const m of String(s ?? "").matchAll(RE)) {
    out += texEscape(s.slice(last, m.index));
    last = m.index + m[0].length;
    const g = m.groups;
    if (g.code !== undefined) out += `\\texttt{${texEscape(g.ctext)}}`;
    else if (g.math !== undefined || g.dmath !== undefined) {
      if (g.dmath) g.math = `\\displaystyle ${g.dmath.slice(2, -2).trim()}`;
      const t = mathTex(g.math, ctx.defer ? "cell" : "line");
      if (t === null) { ctx.warnings.push({ code: "unsafe-math", message: fill(S.warn.unsafe, { what: S.unsafeWhat.formula }) }); out += texEscape(m[0]); }
      else out += `$${t}$`;
    }
    else if (g.fnid !== undefined) {
      const n = ctx.notes?.get(g.fnid);
      if (!n) out += texEscape(m[0]);   // unknown id (reported by checkInline): stays visible
      else if (n.tag && n.used && !ctx.inNote) out += `\\textsuperscript{\\ref{${n.tag}}}`;   // a repeated reference points at the first note
      else if (ctx.inNote) { ctx.warnings.push({ code: "footnote-nested", message: S.warn.footnoteNested }); out += texEscape(m[0]); }
      else { n.used = true; out += footnoteTex(noteBody(n.text, ctx), n.tag, ctx); }
    } else if (g.fninl !== undefined) out += footnoteTex(noteBody(g.fninl, ctx), null, ctx);
    else if (g.cite !== undefined) out += citeTex(g.cite, ctx);
    else if (g.xk !== undefined) out += xref(g.xk, g.xid);
    else if (g.bare !== undefined) out += ctx.inLink ? texEscape(m[0]) : citeTex(`@${g.bare}${g.loc ? `, ${g.loc}` : ""}`, ctx);
    else if (g.lurl !== undefined) {
      if (g.img) { ctx.warnings.push({ code: "inline-image", message: S.warn.inlineImage }); }
      else out += /^(https?:|mailto:)/i.test(g.lurl) ? `\\href{${url(g.lurl)}}{${inlineRun(g.ltext, { ...ctx, inLink: true })}}` : inlineRun(g.ltext, { ...ctx, inLink: true });
    } else if (g.b1 !== undefined || g.b2 !== undefined) out += `\\textbf{${inlineRun(g.b1 ?? g.b2, ctx)}}`;
    else if (g.i1 !== undefined || g.i2 !== undefined) out += `\\emph{${inlineRun(g.i1 ?? g.i2, ctx)}}`;
    else if (g.auto !== undefined) out += `\\url{${url(g.auto)}}`;
    else if (g.br !== undefined) out += out.trim() ? "\\newline{}" : "\\leavevmode\\newline{}";   // at the start of a paragraph there is no line to end yet
    else if (g.ent !== undefined) { const t = entity(g.ent); out += texEscape(t ?? m[0]); }
    else if (g.bi !== undefined) out += `\\textbf{\\emph{${inlineRun(g.bi, ctx)}}}`;
    else if (g.esc !== undefined) out += texEscape(g.esc);
  }
  return out + texEscape(String(s ?? "").slice(last));
}

// ---- blocks ----
const LIST = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const FENCE = /^\s*(```+|~~~+)(?!.*`)\s*(.*?)\s*$/;   // a backtick fence's info string has no backtick (CommonMark)
/** A closing fence: the opening character only, at least as many, and nothing after it (CommonMark). */
const closesFence = (line, fence) => { const t = line.trim(); return t.length >= fence.length && t === fence[0].repeat(t.length); };
const SETEXT = /^\s*(=+|-+)\s*$/;
const lead = (l) => l.length - l.trimStart().length;
const MAX_NEST = 20;   // blocks inside blocks: deeper ones are kept as text, so a hostile paste cannot exhaust the stack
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
const DIV_OPEN = /^\s*:{3,}\s*(?:\{([^}]*)\}|([A-Za-z][\w-]*))\s*:*\s*$/;   // ::: {.class} or ::: class, with optional closing colons
const DIV_CLOSE = /^\s*:{3,}\s*$/;
const CALLOUT = /^callout-(note|tip|warning|important|caution)$/;
const ATTR = /(#[\w:.-]+)|(\.[\w-]+)|([\w-]+)=(?:"([^"]*)"|(\S+))/g;
const blockStart = (l) => !l.trim() || FENCE.test(l) || HEAD.test(l) || LIST.test(l) || /^\s*>/.test(l) || /^\s*\$\$/.test(l) || IMAGE.test(l.trim()) || /^\s*\|/.test(l) || CAPTION.test(l.trim()) || /^\s*([-*_])(\s*\1){2,}\s*$/.test(l) || DIV_OPEN.test(l) || DIV_CLOSE.test(l) || RAW_ENV.test(l);
// amsmath's numbered and starred displays, which Pandoc and Quarto accept as they are
const RAW_ENV = /^\s*\\begin\{((align|alignat|flalign|eqnarray|equation|gather|multline)\*?)\}/;
/** Such a display ready for LaTeX, or null when it is refused. */
function rawEnv(name, base, src) {
  const m = normMath(src).trim(), kind = checkMath(m, "env"), labels = m.split("\\label{").length - 1;
  if (kind === "unsafe" || (kind === "amp" && !/^(?:align|alignat|flalign|eqnarray)$/.test(base))) return null;
  if ((base === "alignat" && !/^\{\d{1,2}\}/.test(m)) || (/^(?:equation|multline)$/.test(base) && labels > 1) || (base === "eqnarray" && /\\tag\b/.test(m))) return null;
  return `\\begin{${name}}\n${m}\n\\end{${name}}`;
}
/** The first line from i on that `closes` accepts, or -1. `dead` remembers what has no end below, so repeated openings stay linear. */
function closeLine(ls, i, closes, dead, key, size = 0) {
  if (size >= (dead[key] ?? Infinity)) return -1;
  while (i < ls.length && !closes(ls[i])) i++;
  if (i < ls.length) return i;
  dead[key] = size;
  return -1;
}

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

const CELL = new RegExp(`\\\\[\\s\\S]|${CODE}|${DMATH}|\\$${MATH}\\$(?!\\d)|\\|`, "g");
/** The cells of a table row. A | inside a code span or maths, or written \\|, does not split. */
function cells(line) {
  const t = line.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, ""), out = [];
  let cur = "", last = 0;
  for (const m of t.matchAll(CELL)) {
    cur += t.slice(last, m.index);
    last = m.index + m[0].length;
    if (m[0] === "|") { out.push(cur.trim()); cur = ""; }
    else cur += m[0] === "\\|" ? "|" : m[0][0] === "`" ? m[0].replaceAll("\\|", "|") : m[0];
  }
  out.push((cur + t.slice(last)).trim());
  return out;
}
const colSpec = (a) => (a === "c" ? ">{\\centering\\arraybackslash}X" : a === "r" ? ">{\\raggedleft\\arraybackslash}X" : ">{\\raggedright\\arraybackslash}X");

/** The footnote texts queued while a table or figure was built, as \\footnotetext lines that follow it. */
function deferred(ctx) {
  const d = ctx.defer ?? [];
  if (!d.length) return [];
  return [`\\addtocounter{footnote}{-${d.length}}`, ...d.map((t) => `\\stepcounter{footnote}\\footnotetext[\\value{footnote}]{${t}}`)];
}

/** List items as LaTeX. `blocks` typesets the blocks inside an item; nested lists and blocks keep their order. */
function listTex(items, ctx, blocks, nest) {
  const env = items[0].ordered ? "enumerate" : "itemize", { open } = ctx, fits = open[env] < 4 && open.all < 6;
  if (fits) { open[env]++; open.all++; } else listDeep(ctx);   // too deep for LaTeX: the items join the list around them
  const from = fits && items[0].ordered && items[0].start !== 1 ? `\\setcounter{enum${["", "i", "ii", "iii", "iv"][open.enumerate]}}{${items[0].start - 1}}\n` : "";
  const body = items.map((it) => {
    ctx.line = ctx.lineAt(it.idx);
    let tex = `\\item ${guard(inline(it.text, ctx))}`;
    for (let k = 0; k < it.parts.length; k++) {
      const p = it.parts[k];
      if (p.lines) { tex += `\n\n${blocks(p.lines, p.off, nest + 1).join("\n\n")}`; continue; }
      const group = [p];
      while (it.parts[k + 1]?.parts && it.parts[k + 1].ordered === p.ordered) group.push(it.parts[++k]);
      tex += `\n${listTex(group, ctx, blocks, nest + 1)}`;
    }
    return tex;
  }).join("\n");
  if (!fits) return body;
  open[env]--; open.all--;
  return `\\begin{${env}}\n${from}${body}\n\\end{${env}}`;
}
const listDeep = (ctx) => { if (!ctx.open.told) ctx.warnings.push({ code: "list-too-deep", message: S.warn.listDeep }); ctx.open.told = true; };
/** A quote around what `make` typesets, or its text alone where LaTeX allows no further nesting. */
function quoteTex(ctx, make) {
  const fits = ctx.open.all < 6;
  if (fits) ctx.open.all++; else listDeep(ctx);
  const inner = make();
  if (fits) ctx.open.all--;
  return !inner ? "" : fits ? `\\begin{quote}\n${inner}\n\\end{quote}` : inner;
}

/**
 * The list that starts at line i -> { items, next, deep }. An item is { idx, ordered, text, parts }; a part is a nested item or
 * { lines, off }, the lines of blocks indented under the item (paragraphs, code, maths, tables, figures).
 */
function parseList(ls, i, off, dead) {
  const root = { indent: -1, parts: [] }, stack = [root];
  let first = null, cur = null, deep = false;
  const need = (n) => Math.min(n.body, n.indent + 2);
  const owner = (l) => { let k = stack.length - 1; while (k > 0 && lead(l) < need(stack[k])) k--; return k; };
  while (i < ls.length) {
    const line = ls[i];
    if (!line.trim()) {   // a blank line ends the list unless an item or an indented block follows
      let j = i; while (j < ls.length && !ls[j].trim()) j++;
      if (j >= ls.length || !(LIST.test(ls[j]) || owner(ls[j]))) break;
      i = j; cur = null; continue;
    }
    const m = LIST.exec(line);
    if (m) {
      const indent = m[1].length, ordered = /\d/.test(m[2]), body = line.length - m[3].length;
      if (first && indent === first.indent && ordered !== first.ordered) break;   // bullets then numbers: two lists
      while (stack.length > 1 && indent <= stack[stack.length - 1].indent) stack.pop();
      if (stack.length > MAX_NEST) { deep = true; stack.length = MAX_NEST; }
      cur = { idx: off + i, ordered, start: ordered ? Number(m[2].slice(0, -1).slice(-9)) : 1, text: m[3], parts: [], indent, body };
      first ??= cur;
      stack[stack.length - 1].parts.push(cur);
      stack.push(cur);
      if (FENCE.test(m[3]) || /^\$\$/.test(m[3]) || IMAGE.test(m[3])) {   // the item opens with a block: read it as an indented one
        ls[i] = " ".repeat(body) + m[3]; cur.text = ""; cur = null;
      } else i++;
      continue;
    }
    if (cur && !blockStart(line.trim())) { cur.text += ` ${line.trim()}`; i++; continue; }   // a continuation line, indented or not
    const k = owner(line);
    if (!k) break;
    stack.length = k + 1;
    const min = need(stack[k]), cut = lead(line), start = i, lines = [];
    const take = () => { const l = ls[i++]; lines.push(l.slice(Math.min(cut, lead(l)))); };
    while (i < ls.length) {
      const l = ls[i];
      if (!l.trim()) {
        let j = i; while (j < ls.length && !ls[j].trim()) j++;
        if (j >= ls.length || lead(ls[j]) < min || LIST.test(ls[j])) break;
        while (i < j) take();
        continue;
      }
      if (lead(l) < min || LIST.test(l)) break;
      // code and display maths are taken whole when they close, so a "- x" or a flush line inside them is not a list item
      const f = FENCE.exec(l), maths = !f && /^\s*\$\$/.test(l) && l.split("$$").length === 2;
      take();
      const end = f ? closeLine(ls, i, (x) => closesFence(x, f[1]), dead, f[1][0], f[1].length) : maths ? closeLine(ls, i, (x) => x.includes("$$"), dead, "$$") : -1;
      while (i <= end) take();
    }
    stack[k].parts.push({ lines, off: off + start });
    cur = null;
  }
  return { items: root.parts, next: i, deep };
}

const LINK_DEF = /^ {0,3}\[([^\[\]^@][^\[\]]{0,200})\]:\s*<?((?:https?:|mailto:|[#./])[^\s<>]*)>?(?:\s+(?:"[^"]*"|'[^']*'|\([^()]*\)))?\s*$/i;
const LINK_REF = new RegExp(`${LITERAL.source}|\\[(?<text>[^\\[\\]]{1,300})\\](?:\\[(?<id>[^\\[\\]]{0,200})\\]|(?![\\[(:]))`, "g");
/** Reference links (`[text][id]`, `[id]` with `[id]: url` on its own line) rewritten as `[text](url)`, outside code. A used definition leaves a blank line. */
function resolveLinks(ls) {
  if (!ls.some((l) => LINK_DEF.test(l))) return ls;
  const norm = (t) => t.trim().toLowerCase().replace(/\s+/g, " "), code = [], links = new Map();
  let fence = null;
  ls.forEach((l, k) => {
    const f = FENCE.exec(l);
    code[k] = !!(fence || f);
    if (fence) { if (closesFence(l, fence)) fence = null; } else if (f) fence = f[1];
    const m = code[k] ? null : LINK_DEF.exec(l);
    if (m && !links.has(norm(m[1]))) links.set(norm(m[1]), { url: m[2].replaceAll("(", "%28").replaceAll(")", "%29"), at: k, used: false });
  });
  const defAt = new Map([...links.values()].map((x) => [x.at, x]));
  const out = ls.map((l, k) => (code[k] || defAt.has(k) ? l : l.replace(LINK_REF, (...a) => {
    const g = a.at(-1), x = g.text === undefined ? null : links.get(norm(g.id || g.text));
    if (!x) return a[0];
    x.used = true;
    return `[${g.text}](${x.url})`;
  })));
  return out.map((l, k) => (defAt.get(k)?.used ? "" : l));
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
    if (fence) { if (closesFence(line, fence)) fence = null; out.push(line); map.push(i); continue; }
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
  const src = cleanText(md).replace(/\t/g, "    ").split("\n");
  const notes = new Map(), defs = [];
  const clean = takeComments(src);
  clean.lines = resolveLinks(clean.lines);
  const map = [], lines = takeDefinitions(clean.lines, notes, defs, prefix, map);
  const warnings = [];
  // every warning is stamped with the 1-based source line being converted (ctx.line)
  warnings.push = (...w) => { for (const x of w) if (x.line === undefined && ctx.line) x.line = ctx.line; return Array.prototype.push.apply(warnings, w); };
  const srcLine = (k) => lineOffset + (clean.idx[k] ?? 0) + 1;
  const lineAt = (g) => srcLine(map[g]);
  const ctx = { cites: new Set(), warnings, line: 0, lineAt, notes, defer: null, protect: false, inNote: false, open: { itemize: 0, enumerate: 0, all: 0, told: false } };   // open: the list environments around the text
  const figures = [], tables = [];
  for (const k of clean.found) warnings.push({ code: "comment-removed", message: S.warn.commentRemoved, line: lineOffset + k + 1 });
  if (clean.unclosed >= 0) warnings.push({ code: "comment-unclosed", message: S.warn.commentUnclosed, line: lineOffset + clean.unclosed + 1 });
  clean.lines.forEach((l, k) => { for (const c of unmappedChars(l)) warnings.push({ code: "unicode-unmapped", message: fill(S.warn.unicode, { char: c, code: c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0") }), line: srcLine(k) }); });
  let figN = 0, tblN = 0;

  const table = (head, aligns, rows, caption, id) => {
    tblN++;
    const label = labelId(id ? id.replace(/^tbl:/, "tbl:") : `tbl:${prefix}-${tblN}`);
    const lab = label.startsWith("tbl:") ? label : `tbl:${label}`;
    if (!caption) ctx.warnings.push({ code: "table-no-caption", message: S.warn.tableNoCaption });
    tables.push({ label: lab, caption: caption ?? "" });
    const n = head.length, spec = `|${head.map((_, k) => colSpec(aligns[k])).join("|")}|`;
    const saved = ctx.defer; ctx.defer = [];   // a footnote in a table is a mark here and its text follows the table
    const row = (r) => {
      ctx.line = r.line;
      if (r.slice(n).some(Boolean)) {
        ctx.warnings.push({ code: "table-extra-cells", message: fill(S.warn.extraCells, { n }) });
        r = [...r.slice(0, n - 1), r.slice(n - 1).filter(Boolean).join(" ")];
      }
      return guard(Array.from({ length: n }, (_, k) => inline(r[k] ?? "", ctx)).join(" & ")) + " \\\\";
    };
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
  const div = (a, inner, off, nest) => {
    const ignored = (attr) => ctx.warnings.push({ code: "div-attr-ignored", message: fill(S.warn.divAttr, { attr }) });
    const kind = a.classes.map((c) => CALLOUT.exec(c)).find(Boolean)?.[1];
    if (!kind) {
      for (const c of [...a.classes, ...(a.id ? [`#${a.id}`] : [])]) ctx.warnings.push({ code: "div-class-ignored", message: fill(S.warn.divIgnored, { cls: c }) });
      for (const [k, v] of Object.entries(a.kv)) ignored(`${k}=${v}`);
      return blocks(inner, off, nest + 1).join("\n\n");
    }
    for (const x of [...(a.id ? [`#${a.id}`] : []), ...a.classes.filter((c) => !CALLOUT.test(c)).map((c) => `.${c}`)]) ignored(x);
    for (const k of Object.keys(a.kv)) if (k !== "title") ctx.warnings.push({ code: "callout-option-ignored", message: fill(S.warn.calloutOption, { key: k }) });
    let title = a.kv.title?.trim() || undefined, rest = inner, restOff = off;
    let k0 = 0;
    while (k0 < inner.length && !inner[k0].trim()) k0++;
    if (title === undefined && k0 < inner.length && headLine(inner[k0])) {
      const hm = headLine(inner[k0]), ha = attrs(hm.attr);
      title = hm.text; rest = inner.slice(k0 + 1); restOff = off + k0 + 1;
      // the title is bold text, not a section, so the heading's label and attributes cannot be kept: report them
      for (const x of [...(ha.id ? [`#${ha.id}`] : []), ...ha.classes.map((c) => `.${c}`), ...Object.keys(ha.kv)]) ctx.warnings.push({ code: "heading-attr-ignored", message: fill(S.warn.headingAttr, { attr: x }) });
    }
    return quoteTex(ctx, () => {
      const body = blocks(rest, restOff, nest + 1).join("\n\n");
      return `\\textbf{${inline(title || S.callout[kind], ctx)}}\\par${body ? `\n${body}` : ""}`;
    });
  };

  // A section heading. `level` counts the source's own depth, `k` is the index after it in ls.
  const heading = ({ level, text, attr }, ls, k) => {
    const a = attrs(attr);
    for (const c of a.classes) if (c !== "unnumbered") ctx.warnings.push({ code: "heading-attr-ignored", message: fill(S.warn.headingAttr, { attr: `.${c}` }) });
    for (const x of Object.keys(a.kv)) ctx.warnings.push({ code: "heading-attr-ignored", message: fill(S.warn.headingAttr, { attr: x }) });
    const d = Math.min(5, depth + level), starred = a.classes.includes("unnumbered") && d <= 3 ? "*" : "";
    if (starred && a.id) ctx.warnings.push({ code: "heading-unnumbered-label", message: fill(S.warn.unnumberedLabel, { id: a.id }) });
    ctx.protect = true;
    const tex = inline(text, ctx);
    ctx.protect = false;
    return `${reserveAt(d, ls, k, level, space)}\n\\${SECTION_CMD[d]}${starred}{${tex}}${a.id ? `\\label{${labelId(a.id.startsWith("sec:") ? a.id : `sec:${a.id}`)}}` : ""}`;
  };
  let deepTold = false;
  const tooDeep = () => { if (!deepTold) ctx.warnings.push({ code: "too-deep", message: fill(S.warn.tooDeep, { n: MAX_NEST }) }); deepTold = true; };

  const blocks = (ls, off = 0, nest = 0) => {
    const out = [];
    if (nest > MAX_NEST) { tooDeep(); return [ls.map((l) => texEscape(l.trim())).filter(Boolean).join("\n")]; }
    let i = 0, pendingCaption = null;
    const dead = {};
    while (i < ls.length) {
      const line = ls[i], t = line.trim();
      if (!t) { i++; continue; }
      ctx.line = lineAt(off + i);
      let m, hd;
      if ((m = FENCE.exec(line))) {
        const fence = m[1]; const body = [];
        if (/^\{/.test(m[2])) ctx.warnings.push({ code: "code-block-unsupported", message: fill(S.warn.codeBlock, { lang: m[2] }) });
        i++;
        while (i < ls.length && !closesFence(ls[i], fence)) body.push(ls[i++]);
        if (i >= ls.length) ctx.warnings.push({ code: "fence-unclosed", message: S.warn.fenceUnclosed });
        i++;
        if (body.some((l) => /\\end\s*\{verbatim\}/.test(l))) {   // a line that ends the verbatim would let LaTeX run: typeset it as text
          ctx.warnings.push({ code: "unsafe-code", message: fill(S.warn.unsafe, { what: S.unsafeWhat.code }) });
          out.push(`\\begin{flushleft}\\ttfamily\\small\n${body.map((l) => `\\mbox{}${texEscape(l).replaceAll(" ", "~")}`).join("\\\\\n")}\n\\end{flushleft}`);
        } else out.push(`\\begin{verbatim}\n${body.join("\n")}\n\\end{verbatim}`);
      } else if ((hd = headLine(line))) {
        out.push(heading(hd, ls, i + 1)); i++;
      } else if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { out.push("\\noindent\\rule{\\linewidth}{0.4pt}"); i++; }
      else if (DIV_CLOSE.test(line)) { ctx.warnings.push({ code: "div-stray", message: S.warn.divStray }); i++; }
      else if (DIV_OPEN.test(line)) {
        const dm = DIV_OPEN.exec(line), a = attrs(dm[1] ?? `.${dm[2]}`);
        let inside = 1, j = i + 1;
        while (j < ls.length) {
          const f = FENCE.exec(ls[j]);
          if (f) { j++; while (j < ls.length && !closesFence(ls[j], f[1])) j++; }   // a code block's lines are never divs
          else if (DIV_OPEN.test(ls[j])) inside++;
          else if (DIV_CLOSE.test(ls[j]) && --inside === 0) break;
          j++;
        }
        if (j >= ls.length) ctx.warnings.push({ code: "div-unclosed", message: S.warn.divUnclosed });
        const inner = ls.slice(i + 1, j), innerOff = off + i + 1;
        i = j + 1;
        out.push(div(a, inner, innerOff, nest));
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
        while (i < ls.length && /^\s*\|/.test(ls[i])) { rows.push(Object.assign(cells(ls[i]), { line: lineAt(off + i) })); i++; }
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
          ctx.warnings.push({ code: "unsafe-figure", message: fill(S.warn.unsafe, { what: fill(S.unsafeWhat.figure, { name: it.src }) }) });
          return "\\fbox{figure}";
        };
        // the image itself; a refused file is a box, and the figure keeps its place, caption and label
        const picture = (it, w) => {
          if (safe(it)) figures.push({ file: it.file, source: it.src, label, caption: it.caption });
          if (!it.caption.trim()) ctx.warnings.push({ code: "figure-no-caption", message: fill(S.warn.figureNoCaption, { name: it.src }) });
          return safe(it) ? `\\includegraphics[width=${w}]{${it.file}}` : unsafeBox(it);
        };
        ctx.defer = [];
        if (items.length === 1) {
          const it = items[0];
          out.push(["\\begin{figure}[H]", alignCmd(it.align), ...(capAlign(it.align) ? [capAlign(it.align)] : []), picture(it, it.wid), `\\caption{${inline(it.caption, ctx)}}`, `\\label{${label}}`, "\\end{figure}", ...deferred(ctx)].join("\n"));
        } else {
          // rows: up to 3 per row, the rows as even as possible (5 = 3+2, 7 = 3+2+2); a row of 2 takes halves, 3 thirds
          const sizes = rowSizes(items.length);
          let k = 0;
          const rows = sizes.map((n) => {
            const cells = items.slice(k, k += n).map((it) => {
              const w = it.pct ? it.wid.replace(/\\linewidth$/, "") : n === 3 ? "0.32" : "0.48";   // a percentage width sizes the subfigure; the image fills it
              const body = picture(it, it.pct ? "\\linewidth" : it.wid) + (it.caption.trim() ? `\n\\caption{${inline(it.caption, ctx)}}` : "");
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
        if (!text.includes("$$") && !ls.slice(i + 1).some((l) => l.includes("$$"))) {   // no end: only this line is affected
          ctx.warnings.push({ code: "math-unclosed", message: S.warn.mathUnclosed });
          out.push(inline(t, ctx)); i++;
          continue;
        }
        if (/\$\$/.test(text)) { body.push(text.slice(0, text.indexOf("$$"))); text = text.slice(text.indexOf("$$") + 2); i++; }
        else { if (text.trim()) body.push(text); i++; while (i < ls.length && !/\$\$/.test(ls[i])) body.push(ls[i++]); const end = ls[i]; body.push(end.slice(0, end.indexOf("$$"))); text = end.slice(end.indexOf("$$") + 2); i++; }
        const idm = /\{#(eq:[\w:-]+|[\w-]+)\}/.exec(text), own = idm?.[1];
        const rest = (idm ? text.replace(idm[0], "") : text).trim();   // text after the closing $$
        const given = body.join("\n").trim() + (/^[.,;:]$/.test(rest) ? rest : "");
        const lm = own ? [] : [...given.matchAll(/\\label\{([\w:.-]+)\}/g)], id = lm.length === 1 ? lm[0][1] : own;   // $$ x \label{eq:a} $$ is $$ x $$ {#eq:a}
        let math = mathTex(lm.length === 1 ? given.replace(lm[0][0], "").trim() : given);
        if (math === null) { ctx.warnings.push({ code: "unsafe-math", message: fill(S.warn.unsafe, { what: S.unsafeWhat.display }) }); math = `\\text{${texEscape(given.replace(/\s+/g, " "))}}`; }
        out.push(id ? `\\begin{equation}\\label{${labelId(id.startsWith("eq:") ? id : `eq:${id}`)}}\n${math}\n\\end{equation}` : `\\[\n${math}\n\\]`);
        if (rest && !/^[.,;:]$/.test(rest)) out.push(inline(rest, ctx));
      } else if ((m = RAW_ENV.exec(line)) && (hd = closeLine(ls, i, (x) => x.includes(`\\end{${m[1]}}`), dead, m[1])) >= 0) {
        const all = ls.slice(i, hd + 1).join("\n"), end = `\\end{${m[1]}}`, at = all.indexOf(end), given = all.slice(m[0].length, at), rest = all.slice(at + end.length).trim();
        const tex = rawEnv(m[1], m[2], given);
        if (tex === null) ctx.warnings.push({ code: "unsafe-math", message: fill(S.warn.unsafe, { what: S.unsafeWhat.display }) });
        out.push(tex ?? `\\[\n\\text{${texEscape(given.trim().replace(/\s+/g, " "))}}\n\\]`);
        i = hd + 1;
        if (rest) out.push(inline(rest, ctx));
      } else if (/^\s*>/.test(line)) {
        const body = [], i0 = i;
        let fence = null, open = false;   // open: the last line is paragraph text, so a line without > continues it
        while (i < ls.length && (/^\s*>/.test(ls[i]) || (open && !blockStart(ls[i]) && !SETEXT.test(ls[i])))) {
          const l = ls[i++].replace(/^\s*>\s?/, ""), own = l.replace(/^(?:\s*>)+\s?/, ""), f = FENCE.exec(own), item = LIST.exec(own);
          body.push(l);
          open = !fence && !blockStart(item ? item[3] : own);
          if (fence) { if (closesFence(own, fence)) fence = null; } else if (f) fence = f[1];
        }
        const q = quoteTex(ctx, () => blocks(body, off + i0, nest + 1).join("\n\n"));
        if (q) out.push(q);
      } else if (LIST.test(line)) {
        const r = parseList(ls, i, off, dead);
        if (r.deep) tooDeep();
        i = r.next;
        out.push(listTex(r.items, ctx, blocks, nest));
      } else {
        const body = [line.trim()], i0 = i;
        i++;
        while (i < ls.length && !blockStart(ls[i]) && !SETEXT.test(ls[i])) body.push(ls[i++].trim());
        // setext heading: text over === (level 1, any number of lines) or one line over --- (level 2; after more lines --- is a rule)
        const under = i < ls.length ? SETEXT.exec(ls[i])?.[1][0] : null;
        if (under === "=" || (under === "-" && body.length === 1)) {
          i++;
          out.push(heading({ ...headLine(`# ${body.join(" ")}`), level: under === "=" ? 1 : 2 }, ls, i));
          continue;
        }
        const hard = body.map((l, k) => k < body.length - 1 && /( {2,}|\\)$/.test(ls[i0 + k]));
        const texts = body.map((l, k) => (hard[k] ? l.replace(/\\$/, "") : l)), joined = new Set();
        // lines are typeset one by one, so a warning has its own line; a mark that runs over a line end joins its lines
        const all = texts.join("\n"), ends = [];
        for (let k = 0, p = 0; k < texts.length; k++) ends.push(p += texts[k].length + (k ? 1 : 0));
        if (body.length > 1 && all.length <= MAX_RUN) for (const m of all.matchAll(RE)) if (m[0].includes("\n")) ends.forEach((e, k) => { if (e > m.index && e < m.index + m[0].length) joined.add(k); });
        if (body.length > 1 && all.length <= MAX_RUN) checkLong(all, ctx);
        const res = [];
        for (let k = 0; k < texts.length; k++) {
          ctx.line = lineAt(off + i0 + k);
          let l = texts[k];
          const after = k > 0 && hard[k - 1];
          while (joined.has(k)) l += `${hard[k] ? "<br>" : ""}\n${texts[++k]}`;
          const tex = inline(l, ctx);
          res.push(`${after ? guard(tex) : tex}${hard[k] ? `${tex.trim() ? "" : "\\leavevmode"}\\\\` : ""}`);
        }
        out.push(res.join("\n"));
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
/** A YAML value without its comment: a # at the start or after a space, outside quotes and flow lists. */
const uncomment = (s) => {
  const t = s.trim(), q = /^("(?:[^"\\]|\\.)*"|'[^']*'|\[.*\])\s+#/.exec(t);
  return q ? q[1] : /^["'[]/.test(t) ? t : t.replace(/(^|\s)#.*$/, "").trim();
};

/**
 * The YAML front matter at the top of a file. Only title, author (a list or one name), date and abstract (text or a `|` block) are
 * read; every other key is reported. Text with no front matter, or with no closing line, is the body.
 */
export function parseFrontMatter(md) {
  const text = cleanText(md);
  const lines = text.split("\n");
  const warnings = [];
  const ignored = (key, line) => ({ code: "front-matter-ignored", message: fill(S.warn.frontIgnored, { key }), line });
  let top = 0;
  while (top < lines.length && !lines[top].trim()) top++;
  // after blank lines, "---" opens front matter only if a key follows; otherwise it is a rule
  if (lines[top]?.trim() !== "---" || (top > 0 && !/^[A-Za-z][\w-]*:(\s|$)/.test(nextText(lines, top + 1)))) return { meta: {}, body: text, bodyStart: 0, warnings };
  const end = lines.findIndex((l, k) => k > top && /^(---|\.\.\.)\s*$/.test(l));
  if (end < 0) return { meta: {}, body: text, bodyStart: 0, warnings: [{ code: "front-matter-unclosed", message: S.warn.frontUnclosed, line: top + 1 }] };
  const y = lines.slice(top + 1, end), raw = {}, lineOfKey = {};
  for (let k = 0; k < y.length; k++) {
    const m = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(y[k]);
    if (!m) { if (y[k].trim() && !/^\s*#/.test(y[k])) warnings.push(ignored(y[k].trim(), top + k + 2)); continue; }
    lineOfKey[m[1]] = top + k + 2;
    const cont = [];
    let j = k + 1;
    while (j < y.length && (!y[j].trim() || /^\s/.test(y[j]))) cont.push(y[j++]);
    while (cont.length && !cont[cont.length - 1].trim()) cont.pop();
    k = j - 1;
    const v = uncomment(m[2]);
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
        if (/^\s*-\s+/.test(l)) items.push(unquote(uncomment(l.replace(/^\s*-\s+(name:\s*)?/, ""))));
        else if (uncomment(l)) warnings.push(ignored(l.trim().split(":")[0], top + k + 2));
      }
      if (items.length) raw[m[1]] = items;
    } else raw[m[1]] = unquote([v, ...cont.map(uncomment).filter(Boolean)].join(" "));   // a plain scalar may wrap onto indented lines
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
  const clean = takeComments(String(md ?? "").replace(/\r\n?/g, "\n").split("\n")), lines = clean.lines, items = [];
  const warnings = clean.found.map(() => ({ code: "comment-removed", message: S.warn.commentRemoved }));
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
