// Engineering Requirement exports, v2 model (ER6.4). Pure, no DOM. Grouped by customer requirement; flags are marked, never block.
// ERs with no customer requirement come last under UNGROUPED. CSV is gone (ER6 plan).
import { S } from "./strings.js";
import { VERSION, UNGROUPED, groupsOf, toJson as modelToJson } from "./model.js";
import { parseDocument } from "./migrate.js";
import { check } from "./check.js";

const label = (c) => (c ? `${c.id}: ${c.text}` : UNGROUPED);
// Compact checker summary: the auto-checked properties that need a fix, else "no problem found".
const summary = (statement) => {
  const fix = check(statement).properties.filter((p) => p.state === "fix").map((p) => p.label);
  return fix.length ? { ok: false, text: `${S.summaryFix} ${fix.join(", ")}` } : { ok: true, text: S.summaryOk };
};
const verif = (r) => String(r.verification ?? "").trim();

// ---- Markdown ----
const mdCell = (s) => String(s ?? "").replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/\r?\n/g, "<br>");
const mdHead = (s) => String(s ?? "").replace(/\r?\n/g, " ");
export function toMarkdown(doc) {
  const out = [`# ${mdHead(doc.title) || "Requirements"}`];
  for (const g of groupsOf(doc)) {
    out.push("", `## ${mdHead(label(g.customer))}`, "");
    if (!g.ers.length) { out.push(S.noERs); continue; }
    out.push("| ID | Requirement | Verification | Check |", "| --- | --- | --- | --- |");
    for (const r of g.ers) out.push(`| ${mdCell(r.id)} | ${mdCell(r.statement)} | ${mdCell(verif(r))} | ${mdCell(summary(r.statement).text)} |`);
  }
  // A customer with no ERs still gets its heading (groupsOf lists every customer).
  return out.join("\n") + "\n";
}

// ---- LaTeX ----
const TEX = { "\\": "\\textbackslash{}", "&": "\\&", "%": "\\%", "$": "\\$", "#": "\\#", "_": "\\_", "{": "\\{", "}": "\\}", "~": "\\textasciitilde{}", "^": "\\textasciicircum{}" };
export const texEscape = (s) => String(s ?? "").replace(/[\\&%$#_{}~^]/g, (c) => TEX[c]).replace(/\r?\n/g, " ");
export function toLatex(doc) {
  const e = texEscape;
  const head = "ID & Requirement & Verification & Check \\\\\n\\hline";
  const out = [
    "% Needs \\usepackage{longtable,array}. Caption prints as TABLE I.",
    "\\begingroup\\renewcommand{\\tablename}{TABLE}\\renewcommand{\\thetable}{\\Roman{table}}",
    "\\begin{longtable}{@{}p{0.08\\linewidth}p{0.46\\linewidth}p{0.24\\linewidth}p{0.22\\linewidth}@{}}",
    `\\caption{${e(doc.title || "Requirements")}}\\label{tab:requirements}\\\\`, "\\hline", head, "\\endfirsthead", "\\hline", head, "\\endhead",
  ];
  for (const g of groupsOf(doc)) {
    out.push(`\\multicolumn{4}{@{}l}{\\textbf{${e(label(g.customer))}}} \\\\`, "\\hline");
    for (const r of g.ers) {
      const s = summary(r.statement);
      out.push(`${e(r.id)} & ${e(r.statement)} & ${e(verif(r))} & ${s.ok ? e(s.text) : `\\textbf{${e(s.text)}}`} \\\\`);
    }
    out.push("\\hline");
  }
  out.push("\\end{longtable}", "\\endgroup");
  return out.join("\n") + "\n";
}

// ---- JSON v2 (round trip; a v1 file is migrated on read) ----
export const toJson = (doc) => modelToJson({ ...doc, version: VERSION });
export const fromJson = (text) => parseDocument(text);
