// Markdown to LaTeX (IEEE style). Pure, no DOM. One section body at a time.
//
//   mdToLatex(md, { depth, prefix }) -> { tex, cites, figures, tables, warnings }
//     depth   the heading depth of the section this body sits in (1 = \section); a body heading "#" is one level below it
//     prefix  makes auto labels unique across sections (fig:<prefix>-1)
//
// Supported: headings, paragraphs, bullet and numbered lists (nested), fenced code, quotes, pipe tables (with a `Table: caption {#tbl:id}`
// line before or after), figures (`![caption](file.png){#fig:id}` alone on a line), display maths (`$$ ... $$ {#eq:id}`), and inline
// bold, italic, code, links, maths, line breaks (`<br>`), citations `[@key; @key2]` and cross references `@fig:id` `@tbl:id` `@eq:id` `@sec:id`.
// IEEE labels come from the class (IEEEtran prints "Fig. 1" and "TABLE I"); references to them read "Fig. 1" and "Table I".

const SPECIAL = { "\\": "\\textbackslash{}", "&": "\\&", "%": "\\%", "$": "\\$", "#": "\\#", "_": "\\_", "{": "\\{", "}": "\\}", "~": "\\textasciitilde{}", "^": "\\textasciicircum{}", "<": "\\textless{}", ">": "\\textgreater{}", "|": "\\textbar{}" };
export const texEscape = (s) => String(s ?? "").replace(/[\\&%$#_{}~^<>|]/g, (c) => SPECIAL[c]);
export const labelId = (s) => String(s ?? "").replace(/[^A-Za-z0-9:_-]+/g, "-").replace(/^-+|-+$/g, "") || "x";
const SECTION_CMD = ["", "section", "subsection", "subsubsection", "paragraph", "subparagraph"];
const REF_WORD = { fig: "Fig.~", tbl: "Table~", eq: "(", sec: "Section~" };

const RE = new RegExp([
  "(?<code>(`+)([\\s\\S]*?[^`])\\2(?!`))",                                  // 1..3
  "|\\$(?<math>[^\\s$](?:[^$\\n]*?[^\\s$])?)\\$(?!\\d)",
  "|\\[(?<cite>@[\\w:.-]+(?:\\s*[;,]\\s*@[\\w:.-]+)*)\\]",
  "|@(?<xk>fig|tbl|eq|sec):(?<xid>[A-Za-z0-9_-]+(?:[.:][A-Za-z0-9_-]+)*)",
  "|(?<img>!)?\\[(?<ltext>[^\\]]*)\\]\\((?<lurl>[^)\\s]+)(?:\\s+\"[^\"]*\")?\\)",
  "|\\*\\*(?<b1>(?=\\S)[\\s\\S]*?\\S)\\*\\*",
  "|__(?<b2>(?=\\S)[\\s\\S]*?\\S)__",
  "|\\*(?<i1>(?=[^\\s*])[\\s\\S]*?[^\\s*])\\*",
  "|(?<![A-Za-z0-9])_(?<i2>(?=[^\\s_])[\\s\\S]*?[^\\s_])_(?![A-Za-z0-9])",
  "|<(?<auto>https?:\\/\\/[^>\\s]+)>",
  "|(?<br><br\\s*\\/?>)",
  "|\\\\(?<esc>[\\\\`*_{}\\[\\]()#+\\-.!$|<>@~^%&])",
].join(""), "g");

const url = (u) => u.replace(/([%#\\])/g, "\\$1");

/** One run of inline Markdown as LaTeX. `ctx` collects citations. */
export function inline(s, ctx = { cites: new Set(), warnings: [] }) {
  let out = "", last = 0;
  for (const m of String(s ?? "").matchAll(RE)) {
    out += texEscape(s.slice(last, m.index));
    last = m.index + m[0].length;
    const g = m.groups;
    if (g.code !== undefined) out += `\\texttt{${texEscape(m[3])}}`;
    else if (g.math !== undefined) out += `$${g.math}$`;
    else if (g.cite !== undefined) {
      const keys = g.cite.split(/[;,]/).map((k) => labelId(k.trim().slice(1)));
      keys.forEach((k) => ctx.cites.add(k));
      out += `\\cite{${keys.join(",")}}`;
    } else if (g.xk !== undefined) {
      const id = g.xid.replace(/[.:]+$/, ""), tail = g.xid.slice(id.length);
      out += `${REF_WORD[g.xk]}\\ref{${g.xk}:${labelId(id)}}${g.xk === "eq" ? ")" : ""}${tail ? texEscape(tail) : ""}`;
    } else if (g.lurl !== undefined) {
      if (g.img) { ctx.warnings.push({ code: "inline-image", message: "An image inside a line of text is dropped; put it alone on its own line." }); }
      else out += /^(https?:|mailto:)/i.test(g.lurl) ? `\\href{${url(g.lurl)}}{${inline(g.ltext, ctx)}}` : `${inline(g.ltext, ctx)}`;
    } else if (g.b1 !== undefined || g.b2 !== undefined) out += `\\textbf{${inline(g.b1 ?? g.b2, ctx)}}`;
    else if (g.i1 !== undefined || g.i2 !== undefined) out += `\\emph{${inline(g.i1 ?? g.i2, ctx)}}`;
    else if (g.auto !== undefined) out += `\\url{${url(g.auto)}}`;
    else if (g.br !== undefined) out += "\\newline{}";
    else if (g.esc !== undefined) out += texEscape(g.esc);
  }
  return out + texEscape(String(s ?? "").slice(last));
}

// ---- blocks ----
const LIST = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const FENCE = /^\s*(```+|~~~+)\s*(\S*)\s*$/;
const HEAD = /^(#{1,6})\s+(.*?)\s*(?:\{#([\w:-]+)\})?\s*#*\s*$/;
const SEP = /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/;
const IMAGE = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)\s*(?:\{#([\w:-]+)\})?\s*$/;
const CAPTION = /^Table:\s*(.*?)\s*(?:\{#([\w:-]+)\})?\s*$/i;
const blockStart = (l) => !l.trim() || FENCE.test(l) || HEAD.test(l) || LIST.test(l) || /^\s*>/.test(l) || /^\s*\$\$/.test(l) || IMAGE.test(l.trim()) || /^\s*\|/.test(l) || CAPTION.test(l.trim()) || /^\s*([-*_])(\s*\1){2,}\s*$/.test(l);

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

function listTex(items, ctx) {   // items: [{ ordered, text, kids: [] }]
  if (!items.length) return "";
  const env = items[0].ordered ? "enumerate" : "itemize";
  const body = items.map((it) => `\\item ${inline(it.text, ctx)}${it.kids.length ? `\n${listTex(it.kids, ctx)}` : ""}`).join("\n");
  return `\\begin{${env}}\n${body}\n\\end{${env}}`;
}

function parseList(lines, i) {
  const rows = [];
  while (i < lines.length) {
    const m = LIST.exec(lines[i]);
    if (m && rows.length && m[1].length === rows[0].indent && /\d/.test(m[2]) !== rows[0].ordered) break;   // bullets then numbers: two lists
    if (m) { rows.push({ indent: m[1].replace(/\t/g, "    ").length, ordered: /\d/.test(m[2]), text: m[3] }); i++; continue; }
    // a continuation line (indented, not a block start) joins the last item; a blank line ends the list unless an item follows
    if (rows.length && lines[i].trim() && /^\s+\S/.test(lines[i]) && !blockStart(lines[i].trim())) { rows[rows.length - 1].text += ` ${lines[i].trim()}`; i++; continue; }
    if (!lines[i].trim() && i + 1 < lines.length && LIST.test(lines[i + 1])) { i++; continue; }
    break;
  }
  const root = { kids: [], indent: -1 }, stack = [root];
  for (const r of rows) {
    while (stack.length > 1 && r.indent <= stack[stack.length - 1].indent) stack.pop();
    const node = { ordered: r.ordered, text: r.text, kids: [], indent: r.indent };
    stack[stack.length - 1].kids.push(node);
    stack.push(node);
  }
  return { items: root.kids, next: i };
}

/** A Markdown body as LaTeX. */
export function mdToLatex(md, { depth = 1, prefix = "s" } = {}) {
  const lines = String(md ?? "").replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n");
  const ctx = { cites: new Set(), warnings: [] };
  const figures = [], tables = [], out = [];
  let i = 0, figN = 0, tblN = 0, pendingCaption = null;

  const table = (head, aligns, rows, caption, id) => {
    tblN++;
    const label = labelId(id ? id.replace(/^tbl:/, "tbl:") : `tbl:${prefix}-${tblN}`);
    const lab = label.startsWith("tbl:") ? label : `tbl:${label}`;
    if (!caption) ctx.warnings.push({ code: "table-no-caption", message: "A table has no caption. Add a line `Table: caption {#tbl:id}` before it." });
    tables.push({ label: lab, caption: caption ?? "" });
    const n = head.length, spec = `|${head.map((_, k) => colSpec(aligns[k])).join("|")}|`;
    const row = (r) => Array.from({ length: n }, (_, k) => inline(r[k] ?? "", ctx)).join(" & ") + " \\\\";
    out.push(["\\begin{table}[!t]", ...(caption ? [`\\caption{${inline(caption, ctx)}}`] : []), `\\label{${lab}}`, "\\centering", "\\small",
      `\\begin{tabularx}{\\linewidth}{${spec}}`, "\\hline", head.map((c) => `\\textbf{${inline(c, ctx)}}`).join(" & ") + " \\\\", "\\hline",
      ...rows.map(row), "\\hline", "\\end{tabularx}", "\\end{table}"].join("\n"));
  };

  while (i < lines.length) {
    const line = lines[i], t = line.trim();
    if (!t) { i++; continue; }
    let m;
    if ((m = FENCE.exec(line))) {
      const fence = m[1]; const body = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(fence)) body.push(lines[i++]);
      i++;
      out.push(`\\begin{verbatim}\n${body.join("\n")}\n\\end{verbatim}`);
    } else if ((m = HEAD.exec(line))) {
      const d = Math.min(5, depth + m[1].length);
      out.push(`\\${SECTION_CMD[d]}{${inline(m[2], ctx)}}${m[3] ? `\\label{${labelId(m[3].startsWith("sec:") ? m[3] : `sec:${m[3]}`)}}` : ""}`);
      i++;
    } else if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { out.push("\\noindent\\rule{\\linewidth}{0.4pt}"); i++; }
    else if ((m = CAPTION.exec(t))) {
      // caption before a table; a caption after a table was taken by the table below
      pendingCaption = { text: m[1], id: m[2] };
      i++;
      while (i < lines.length && !lines[i].trim()) i++;
      if (!(i < lines.length && /^\s*\|/.test(lines[i]))) { ctx.warnings.push({ code: "caption-orphan", message: "A `Table:` caption has no table next to it." }); pendingCaption = null; }
    } else if (/^\s*\|/.test(line) && i + 1 < lines.length && SEP.test(lines[i + 1]) && /\|/.test(lines[i + 1])) {
      const head = cells(line), aligns = cells(lines[i + 1]).map((c) => (/^:-+:$/.test(c) ? "c" : /-:$/.test(c) ? "r" : "l"));
      i += 2;
      const rows = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(cells(lines[i++]));
      let cap = pendingCaption; pendingCaption = null;
      if (!cap) {   // a caption line after the table (one blank line allowed)
        let j = i; while (j < lines.length && !lines[j].trim()) j++;
        const c = j < lines.length ? CAPTION.exec(lines[j].trim()) : null;
        if (c) { cap = { text: c[1], id: c[2] }; i = j + 1; }
      }
      table(head, aligns, rows, cap?.text, cap?.id);
    } else if ((m = IMAGE.exec(t))) {
      figN++;
      const file = m[2].replace(/\.svg$/i, ""), label = m[3] ? (m[3].startsWith("fig:") ? m[3] : `fig:${m[3]}`) : `fig:${prefix}-${figN}`;
      figures.push({ file, source: m[2], label: labelId(label), caption: m[1] });
      if (!m[1].trim()) ctx.warnings.push({ code: "figure-no-caption", message: `Figure ${m[2]} has no caption.` });
      out.push(["\\begin{figure}[!t]", "\\centering", `\\includegraphics[width=\\linewidth]{${file}}`, `\\caption{${inline(m[1], ctx)}}`, `\\label{${labelId(label)}}`, "\\end{figure}"].join("\n"));
      i++;
    } else if (/^\s*\$\$/.test(line)) {
      let text = t.slice(2); const body = [];
      if (/\$\$/.test(text)) { body.push(text.slice(0, text.indexOf("$$"))); text = text.slice(text.indexOf("$$") + 2); i++; }
      else { if (text.trim()) body.push(text); i++; while (i < lines.length && !/\$\$/.test(lines[i])) body.push(lines[i++]); const end = lines[i] ?? ""; body.push(end.slice(0, end.indexOf("$$"))); text = end.slice(end.indexOf("$$") + 2); i++; }
      const id = /\{#(eq:[\w:-]+|[\w-]+)\}/.exec(text)?.[1];
      const math = body.join("\n").trim();
      out.push(id ? `\\begin{equation}\\label{${labelId(id.startsWith("eq:") ? id : `eq:${id}`)}}\n${math}\n\\end{equation}` : `\\[\n${math}\n\\]`);
    } else if (/^\s*>/.test(line)) {
      const body = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) body.push(lines[i++].replace(/^\s*>\s?/, ""));
      out.push(`\\begin{quote}\n${inline(body.join(" ").trim(), ctx)}\n\\end{quote}`);
    } else if (LIST.test(line)) {
      const r = parseList(lines, i);
      i = r.next;
      out.push(listTex(r.items, ctx));
    } else {
      const body = [line.trim()];
      i++;
      while (i < lines.length && !blockStart(lines[i])) body.push(lines[i++].trim());
      out.push(body.map((l, k) => (/( {2,}|\\)$/.test(lines[i - body.length + k] ?? "") && k < body.length - 1 ? `${inline(l.replace(/\\$/, ""), ctx)}\\\\` : inline(l, ctx))).join("\n"));
    }
  }
  if (pendingCaption) ctx.warnings.push({ code: "caption-orphan", message: "A `Table:` caption has no table next to it." });
  return { tex: out.join("\n\n"), cites: ctx.cites, figures, tables, warnings: ctx.warnings };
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
    if (!km) warnings.push({ code: "ref-no-key", message: `Reference ${n + 1} has no key; written as ref${n + 1}. Start the item with [key].` });
    if (seen.has(key)) { warnings.push({ code: "ref-duplicate", message: `Reference key ${key} is used twice.` }); key = `${key}-${n + 1}`; }
    seen.add(key);
    return { key, text: km ? km[3] : it.text };
  });
  const ctx = { cites: new Set(), warnings: [] };
  const tex = out.length ? `\\begin{thebibliography}{${Math.max(9, out.length)}}\n${out.map((r) => `\\bibitem{${r.key}} ${inline(r.text, ctx)}`).join("\n")}\n\\end{thebibliography}` : "";
  return { items: out, tex, warnings };
}
