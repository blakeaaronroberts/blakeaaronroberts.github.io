// Engineering Requirement exports. Pure, no DOM. Failing traits are marked, never block.
import { VERSION, TRAIT_LABELS, getKind, getCategory, assembleStatement, fieldsFor, toJSON, fromJSON } from "../../logic/requirements/src/model.js";
import { checkTraits } from "../../logic/requirements/src/traits.js";

const NA = "n/a (refined, not checked)";
const ids = (doc) => new Set(doc.requirements.map((r) => r.id));
const kindLabel = (r) => getKind(r.kind)?.label ?? r.kind;
const catLabels = (r) => (r.categories || []).map((c) => getCategory(c)?.label ?? c);
const sourceText = (r) => r.source?.parentId ? `requirement ${r.source.parentId}` : (r.source?.stakeholder || "");
const verifText = (r) => [r.verification?.method, r.verification?.condition].map((s) => String(s || "").trim()).filter(Boolean).join(": ");

// One trait check per requirement: { r, text, chk, failing: [trait ids] | null }.
function rows(doc, opts = {}) {
  const ctx = { ids: ids(doc), ...opts };
  return doc.requirements.map((r) => {
    const chk = checkTraits(r, ctx);
    return { r, text: assembleStatement(r), chk, failing: chk.applicable ? chk.failing : null };
  });
}
const failLabels = (x) => x.failing.map((t) => TRAIT_LABELS[t]);
const traitSummary = (x) => !x.chk.applicable ? NA : x.failing.length ? `FAIL: ${failLabels(x).join(", ")}` : "met";

// ---- Markdown ----
const mdCell = (s) => String(s ?? "").replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/\r?\n/g, "<br>");
export function toMarkdown(doc, opts) {
  const rs = rows(doc, opts), out = [];
  out.push(`# ${doc.title || "Requirements"}`, "");
  out.push("| ID | Kind | Requirement | Verification | Traits |", "| --- | --- | --- | --- | --- |");
  for (const x of rs) out.push(`| ${mdCell(x.r.id)} | ${mdCell(kindLabel(x.r))} | ${mdCell(x.text)} | ${mdCell(verifText(x.r))} | ${mdCell(traitSummary(x))} |`);
  for (const x of rs) {
    const r = x.r;
    out.push("", `## ${r.id}`, "", `- Kind: ${kindLabel(r)}`);
    if (catLabels(r).length) out.push(`- Categories: ${catLabels(r).join(", ")}`);
    out.push(`- Requirement: ${x.text}`);
    for (const fl of fieldsFor(r)) { const v = String(r.fields?.[fl.key] ?? "").trim(); if (v) out.push(`- ${fl.label}: ${v}`); }
    if (sourceText(r)) out.push(`- Source: ${sourceText(r)}`);
    if (verifText(r)) out.push(`- Verification: ${verifText(r)}`);
    if (r.verification?.substitute) out.push(`- Substitute test: ${r.verification.substitute}`);
    out.push(`- Status: ${r.status}`);
    if (r.notes) out.push(`- Notes: ${r.notes}`);
    if (!x.chk.applicable) out.push(`- Traits: ${NA}`);
    else for (const t of Object.keys(TRAIT_LABELS)) { const c = x.chk.traits[t]; out.push(`- ${TRAIT_LABELS[t]}: ${c.ok ? "met" : "FAIL"} (${c.reason})`); }
  }
  return out.join("\n") + "\n";
}

// ---- LaTeX ----
const TEX = { "\\": "\\textbackslash{}", "&": "\\&", "%": "\\%", "$": "\\$", "#": "\\#", "_": "\\_", "{": "\\{", "}": "\\}", "~": "\\textasciitilde{}", "^": "\\textasciicircum{}" };
export const texEscape = (s) => String(s ?? "").replace(/[\\&%$#_{}~^]/g, (c) => TEX[c]).replace(/\r?\n/g, " ");
export function toLatex(doc, opts) {
  const rs = rows(doc, opts), e = texEscape;
  const caption = e(doc.title || "Requirements");
  const head = "ID & Kind & Requirement & Verification & Traits \\\\\n\\hline";
  const out = [
    "% Needs \\usepackage{longtable,array}. Caption prints as TABLE I.",
    "\\begingroup\\renewcommand{\\tablename}{TABLE}\\renewcommand{\\thetable}{\\Roman{table}}",
    "\\begin{longtable}{@{}p{0.08\\linewidth}p{0.14\\linewidth}p{0.33\\linewidth}p{0.22\\linewidth}p{0.18\\linewidth}@{}}",
    `\\caption{${caption}}\\label{tab:requirements}\\\\`, "\\hline", head, "\\endfirsthead", "\\hline", head, "\\endhead",
  ];
  for (const x of rs) {
    const t = !x.chk.applicable ? e(NA) : x.failing.length ? `\\textbf{FAIL:} ${e(failLabels(x).join(", "))}` : "met";
    out.push(`${e(x.r.id)} & ${e(kindLabel(x.r))} & ${e(x.text)} & ${e(verifText(x.r))} & ${t} \\\\`);
  }
  out.push("\\hline", "\\end{longtable}", "\\endgroup");
  return out.join("\n") + "\n";
}

// ---- CSV (RFC 4180, CRLF) ----
const csvCell = (s) => { s = String(s ?? ""); return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function toCsv(doc, opts) {
  const head = ["id", "kind", "categories", "requirement", "stakeholder", "parent", "verification_method", "verification_condition", "substitute_test", "status", "traits", "notes"];
  const lines = [head.join(",")];
  for (const x of rows(doc, opts)) {
    const r = x.r;
    lines.push([r.id, kindLabel(r), catLabels(r).join("; "), x.text, r.source?.stakeholder, r.source?.parentId,
      r.verification?.method, r.verification?.condition, r.verification?.substitute, r.status, traitSummary(x), r.notes].map(csvCell).join(","));
  }
  return lines.join("\r\n") + "\r\n";
}

// ---- JSON (round trip, versioned) ----
export const toJson = (doc) => toJSON({ ...doc, version: VERSION });
export const fromJson = (text) => fromJSON(text);
