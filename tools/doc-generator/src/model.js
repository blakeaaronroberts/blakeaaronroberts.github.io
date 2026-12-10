// The document: front matter, one Markdown body per outline section, repeats, and the compile to LaTeX. Pure, no DOM, no storage.
// Every edit returns a new document, so shared/src/history.js can keep whole values.
//
//   Document: { format: "doc-generator/1", outlineId, outline: null | custom outline, front: { <key>: text },
//               sections: { <section id>: { body, auto } }, repeats: { <repeat id>: [{ key, name, owner }] }, seq }
//   A section with an autofill adapter follows its source (`auto`, the default) until its text is typed; "Autofill again" turns it back on.
import { ADAPTERS, autofill } from "./autofill.js";
import { bibItems, inline, labelId, mdToLatex, texEscape } from "./markdown.js";
import { expand, outlineProblems, presetById } from "./outline.js";

export const FORMAT = "doc-generator/1";
const SECTION_CMD = ["", "section", "subsection", "subsubsection", "paragraph", "subparagraph"];

export const outlineOf = (doc) => doc.outline ?? presetById(doc.outlineId);
export function newDoc(outline) {
  const problems = outlineProblems(outline);
  if (problems.length) throw new Error(`Not a usable outline: ${problems[0]}`);
  const preset = presetById(outline.id) === outline;
  return { format: FORMAT, outlineId: outline.id, outline: preset ? null : outline, front: {}, sections: {}, repeats: {}, seq: 0 };
}

/** The document read back from text. Throws with a plain message when it cannot be used. */
export function parseDoc(text) {
  let o;
  try { o = JSON.parse(text); } catch { throw new Error("Not a Documentation Generator file."); }
  if (!o || o.format !== FORMAT) throw new Error(`Not a Documentation Generator file: its format is ${JSON.stringify(o?.format ?? null)}.`);
  const outline = o.outline ?? presetById(o.outlineId);
  if (!outline) throw new Error(`The outline "${o.outlineId}" is not one this tool has.`);
  const problems = outlineProblems(outline);
  if (problems.length) throw new Error(`Not a usable outline: ${problems[0]}`);
  const str = (v) => (typeof v === "string" ? v : "");
  const sections = {};
  for (const [k, v] of Object.entries(o.sections ?? {})) if (v && typeof v === "object") sections[k] = { body: str(v.body), auto: v.auto === true };
  const repeats = {};
  for (const [k, list] of Object.entries(o.repeats ?? {})) if (Array.isArray(list)) repeats[k] = list.filter((r) => r && typeof r.key === "string").map((r) => ({ key: r.key, name: str(r.name), owner: str(r.owner) }));
  const front = {};
  for (const [k, v] of Object.entries(o.front ?? {})) front[k] = str(v);
  return { format: FORMAT, outlineId: o.outlineId, outline: o.outline ?? null, front, sections, repeats, seq: Number.isInteger(o.seq) ? o.seq : 0 };
}
export const serializeDoc = (doc) => JSON.stringify(doc, null, 2) + "\n";

// ---- edits ----
export const setFront = (doc, key, value) => ({ ...doc, front: { ...doc.front, [key]: String(value ?? "") } });
export const setBody = (doc, id, body) => ({ ...doc, sections: { ...doc.sections, [id]: { body: String(body ?? ""), auto: false } } });
export const setAuto = (doc, id, auto) => ({ ...doc, sections: { ...doc.sections, [id]: { body: doc.sections[id]?.body ?? "", auto: !!auto } } });
export function addInstance(doc, repeatId, { name = "", owner = "" } = {}) {
  const seq = doc.seq + 1;
  return { ...doc, seq, repeats: { ...doc.repeats, [repeatId]: [...(doc.repeats[repeatId] ?? []), { key: `i${seq}`, name, owner }] } };
}
export const setInstance = (doc, repeatId, key, patch) => ({ ...doc, repeats: { ...doc.repeats, [repeatId]: (doc.repeats[repeatId] ?? []).map((r) => (r.key === key ? { ...r, ...patch } : r)) } });
export function removeInstance(doc, repeatId, key) {
  const sections = Object.fromEntries(Object.entries(doc.sections).filter(([id]) => !id.includes(`@${key}`)));
  return { ...doc, sections, repeats: { ...doc.repeats, [repeatId]: (doc.repeats[repeatId] ?? []).filter((r) => r.key !== key) } };
}
/** Replace the instances of a repeat by one per name, keeping the owner and text of a name already there. */
export function setInstancesFromNames(doc, repeatId, names) {
  const old = doc.repeats[repeatId] ?? [];
  let seq = doc.seq;
  const next = names.map((name) => old.find((r) => r.name === name) ?? { key: `i${++seq}`, name, owner: "" });
  const gone = old.filter((r) => !next.some((n) => n.key === r.key)).map((r) => `@${r.key}`);
  const sections = Object.fromEntries(Object.entries(doc.sections).filter(([id]) => !gone.some((g) => id.includes(g))));
  return { ...doc, seq, sections, repeats: { ...doc.repeats, [repeatId]: next } };
}

// ---- reading a section ----
const BLANK = /^\s*(?:…|\.{3})?\s*$/;
export const isBlank = (text) => String(text ?? "").split("\n").every((l) => BLANK.test(l));

/**
 * What a section holds now: { body, mode: "auto" | "manual", figures, notes }. An auto section is read from `sources` each time.
 * `item` is one entry of expand().
 */
export function sectionContent(doc, item, sources) {
  const s = doc.sections[item.id];
  const auto = item.autofill && ADAPTERS.includes(item.autofill) && (s?.auto ?? true);
  if (auto) {
    const r = autofill(item.autofill, sources, { block: item.instance?.name || doc.front.block || "" });
    return { body: r.body, mode: "auto", figures: r.figures, notes: r.notes };
  }
  return { body: s?.body ?? "", mode: "manual", figures: [], notes: [] };
}

/** "filled" (has text), "auto" (filled by a source), or "empty". Headings, the contents and group sections have no status (null). */
export function sectionStatus(doc, item, sources) {
  if (!item.hasBody) return null;
  const c = sectionContent(doc, item, sources);
  return isBlank(c.body) ? "empty" : c.mode === "auto" ? "auto" : "filled";
}

/** Every section that needs text and has none: [{ id, title }]. */
export const unfilled = (doc, sources) => expand(outlineOf(doc), doc.repeats).filter((it) => sectionStatus(doc, it, sources) === "empty").map(({ id, title }) => ({ id, title }));

// ---- compile ----
const PREAMBLE = [
  "% Generated by the Documentation Generator. Needs the IEEEtran class and: graphicx, tabularx, array, amsmath, hyperref.",
  "% Figure files named in \\includegraphics sit in the figures zip (.svg and .png); put them beside this file.",
  "% Prompts and hints from the outline are not in this file. A line \"% UNFILLED\" marks a section with no text.",
  "\\documentclass[journal,onecolumn,11pt]{IEEEtran}",
  "\\usepackage{graphicx}", "\\usepackage{tabularx}", "\\usepackage{array}", "\\usepackage{amsmath}", "\\usepackage{url}", "\\usepackage{hyperref}",
];

/**
 * Compile to LaTeX.
 * @param {object} doc
 * @param {{ diagram?: object|null, requirements?: object|null }} sources
 * @param {Iterable<string>} attached names of the figure files the person attached (extension kept)
 * @param {{ todoMarkers?: boolean }} options `todoMarkers` (default true): also print a red "TODO: title" line per unfilled section (adds xcolor)
 * @returns {{ tex: string, warnings: { id: string|null, title: string, code: string, message: string }[], unfilled: { id: string, title: string }[],
 *   figures: { name: string, svg: string }[], files: string[] }}
 *   `figures` are the drawings made from the sources (each is `<name>.svg`; the page adds `<name>.png`); `files` are the other figure
 *   files the text names (they must be attached).
 */
export function compile(doc, sources = {}, attached = [], options = {}) {
  const todo = options.todoMarkers !== false;
  const unfilledTex = (t) => `% UNFILLED: ${t}` + (todo ? `\n\\textcolor{red}{TODO: ${texEscape(t)}}` : "");
  const outline = outlineOf(doc), items = expand(outline, doc.repeats);
  const warnings = [], empty = [], figures = new Map(), cites = new Map(), named = new Set();
  const warn = (item, code, message) => warnings.push({ id: item?.id ?? null, title: item?.title ?? "", code, message });
  const body = [];
  let bib = null;

  for (const it of items) {
    const cmd = SECTION_CMD[Math.min(it.depth, 5)];
    if (it.kind === "toc") { body.push("\\tableofcontents"); continue; }
    if (it.kind === "references") {
      const c = sectionContent(doc, it, sources);
      if (isBlank(c.body)) { empty.push({ id: it.id, title: it.title }); warn(it, "unfilled", `${it.title} is empty.`); body.push(unfilledTex(it.title)); continue; }
      bib = bibItems(c.body);
      bib.warnings.forEach((w) => warn(it, w.code, w.message));
      body.push(bib.tex);
      continue;
    }
    body.push(`\\${cmd}{${inline(it.title)}}\\label{sec:${labelId(it.id)}}`);
    if (!it.hasBody) continue;
    const c = sectionContent(doc, it, sources);
    c.notes.forEach((n) => warn(it, "autofill", n));
    if (isBlank(c.body)) { empty.push({ id: it.id, title: it.title }); warn(it, "unfilled", `${it.title} is empty.`); body.push(unfilledTex(it.title)); continue; }
    c.figures.forEach((f) => figures.set(f.name, f));
    const r = mdToLatex(c.body, { depth: it.depth, prefix: labelId(it.id) });
    r.warnings.forEach((w) => warn(it, w.code, w.message));
    for (const k of r.cites) if (!cites.has(k)) cites.set(k, it);
    for (const f of r.figures) named.add(f.source);
    body.push(r.tex);
  }

  if (bib) {
    const keys = new Set(bib.items.map((b) => b.key));
    for (const [k, it] of cites) if (!keys.has(k)) warn(it, "cite-undefined", `Citation [@${k}] has no entry in References.`);
    for (const k of keys) if (!cites.has(k)) warn(null, "ref-uncited", `Reference ${k} is never cited.`);
  } else if (cites.size) for (const [k, it] of cites) warn(it, "cite-undefined", `Citation [@${k}] has no References section to point to.`);

  const have = new Set([...attached].map((n) => n.toLowerCase()));
  const files = [...named].filter((n) => !figures.has(n.replace(/\.svg$/i, "")) && !have.has(n.toLowerCase()));
  for (const n of files) warn(null, "figure-missing", `Figure file ${n} is named in the text but not attached.`);

  const title = (doc.front.title ?? "").trim();
  if (!title) warn(null, "title", "The document has no title.");
  const authors = (doc.front.authors ?? "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const tex = [...PREAMBLE, ...(todo && empty.length ? ["\\usepackage{xcolor}"] : []), `\\title{${title ? texEscape(title) : "Untitled"}}`, `\\author{${authors.map(texEscape).join(", ")}}`,
    "\\begin{document}", "\\maketitle", "", body.join("\n\n"), "", "\\end{document}", ""].join("\n");
  return { tex, warnings, unfilled: empty, figures: [...figures.values()], files };
}
