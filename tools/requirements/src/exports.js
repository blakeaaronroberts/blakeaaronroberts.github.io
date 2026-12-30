// Engineering Requirement exports, v2 model (ER6.4). Pure, no DOM. Grouped by customer requirement; flags are marked, never block.
// ERs with no customer requirement come last under UNGROUPED. CSV is gone (ER6 plan).
import { S } from "./strings.js";
import { VERSION, UNGROUPED, groupsOf, crIdsOf, toJson as modelToJson } from "./model.js";
import { parseDocument } from "./migrate.js";
import { check } from "./check.js";

const label = (c) => (c ? `${c.id}: ${c.text}` : UNGROUPED);
// Compact checker summary: the auto-checked properties that need a fix, else "no problem found".
const summary = (statement) => {
  const fix = check(statement).properties.filter((p) => p.state === "fix").map((p) => p.label);
  return fix.length ? { ok: false, text: `${S.summaryFix} ${fix.join(", ")}` } : { ok: true, text: S.summaryOk };
};
// BUG18c: every linked customer requirement, and approval (warn-only: "not approved" is shown, never blocks).
const crs = (r) => crIdsOf(r).join(", ");
const appr = (r) => (r.approval ? S.approvedLine.replace("{by}", r.approval.by).replace("{date}", r.approval.date) : S.notApproved);
const verif = (r) => String(r.verification ?? "").trim();

// ---- Markdown ----
const mdCell = (s) => String(s ?? "").replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/\r?\n/g, "<br>");
const mdHead = (s) => String(s ?? "").replace(/\r?\n/g, " ");
/** One table per customer requirement. */
export function toMarkdown(doc) {
  const out = [`# ${mdHead(doc.title) || "Requirements"}`];
  for (const g of groupsOf(doc)) {
    out.push("", `## ${mdHead(label(g.customer))}`, "");
    if (!g.ers.length) { out.push(S.noERs); continue; }
    out.push("| ID | Requirement | Verification | Check | Customer requirements | Approval |", "| --- | --- | --- | --- | --- | --- |");
    for (const r of g.ers) out.push(`| ${mdCell(r.id)} | ${mdCell(r.statement)} | ${mdCell(verif(r))} | ${mdCell(summary(r.statement).text)} | ${mdCell(crs(r))} | ${mdCell(appr(r))} |`);
  }
  // A customer with no ERs still gets its heading (groupsOf lists every customer).
  return out.join("\n") + "\n";
}

// ---- LaTeX ----
const TEX = { "\\": "\\textbackslash{}", "&": "\\&", "%": "\\%", "$": "\\$", "#": "\\#", "_": "\\_", "{": "\\{", "}": "\\}", "~": "\\textasciitilde{}", "^": "\\textasciicircum{}" };
/** Text safe inside LaTeX. The Documentation Generator has its own copy that also maps Unicode (doc-generator/src/markdown.js). */
export const texEscape = (s) => String(s ?? "").replace(/[\\&%$#_{}~^]/g, (c) => TEX[c]).replace(/\r?\n/g, " ");
/** One IEEE "TABLE I" longtable, grouped by customer requirement. */
export function toLatex(doc) {
  const e = texEscape;
  const head = "ID & Requirement & Verification & Check & Customer requirements & Approval \\\\\n\\hline";
  const out = [
    "% Needs \\usepackage{longtable,array}. Caption prints as TABLE I.",
    "\\begingroup\\renewcommand{\\tablename}{TABLE}\\renewcommand{\\thetable}{\\Roman{table}}",
    "\\begin{longtable}{@{}p{0.06\\linewidth}p{0.30\\linewidth}p{0.16\\linewidth}p{0.16\\linewidth}p{0.12\\linewidth}p{0.18\\linewidth}@{}}",
    `\\caption{${e(doc.title || "Requirements")}}\\label{tab:requirements}\\\\`, "\\hline", head, "\\endfirsthead", "\\hline", head, "\\endhead",
  ];
  for (const g of groupsOf(doc)) {
    out.push(`\\multicolumn{6}{@{}l}{\\textbf{${e(label(g.customer))}}} \\\\`, "\\hline");
    for (const r of g.ers) {
      const s = summary(r.statement);
      out.push(`${e(r.id)} & ${e(r.statement)} & ${e(verif(r))} & ${s.ok ? e(s.text) : `\\textbf{${e(s.text)}}`} & ${e(crs(r))} & ${e(appr(r))} \\\\`);
    }
    out.push("\\hline");
  }
  out.push("\\end{longtable}", "\\endgroup");
  return out.join("\n") + "\n";
}

// ---- JSON v2 (round trip; a v1 file is migrated on read) ----
export const toJson = (doc) => modelToJson({ ...doc, version: VERSION });
export const fromJson = (text) => parseDocument(text);
