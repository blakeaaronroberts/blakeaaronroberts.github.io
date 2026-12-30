// The document: front matter, one Markdown body per outline section, repeats, and the compile to LaTeX. Pure, no DOM, no storage.
// Every edit returns a new document, so shared/src/history.js can keep whole values.
//
//   Document: { format: "doc-generator/1", outlineId, outline: null | custom outline, front: { <key>: text },
//               sections: { <section id>: { body, auto } }, repeats: { <repeat id>: [{ key, name, owner }] }, seq,
//               orphans: [{ id, title, body }], style?: "ieee"|"article"|"corporate" }   orphans: text of sections an outline edit removed; kept, never compiled.
//               style (DOCFIG2): absent = the embed default.
//   A section with an autofill adapter follows its source (`auto`, the default) until its text is typed; "Autofill again" turns it back on.
import { S, fill } from "./strings.js";
import { ADAPTERS, autofill } from "./autofill.js";
import { bibItems, inline, labelId, mdToLatex, reserveAt, texEscape, unicodeDecls } from "./markdown.js";
import { expand, outlineProblems, presetById } from "./outline.js";
import { STYLE_IDS, styleOf } from "./styles.js";

export const FORMAT = "doc-generator/1";
const SECTION_CMD = ["", "section", "subsection", "subsubsection", "paragraph", "subparagraph"];

/** The document's own outline, else its preset. */
export const outlineOf = (doc) => doc.outline ?? presetById(doc.outlineId);
/** An empty document for an outline. Throws when the outline is not usable. */
export function newDoc(outline) {
  const problems = outlineProblems(outline);
  if (problems.length) throw new Error(fill(S.problem.notUsable, { problem: problems[0] }));
  const preset = presetById(outline.id) === outline;
  return { format: FORMAT, outlineId: outline.id, outline: preset ? null : outline, front: {}, sections: {}, repeats: {}, seq: 0, orphans: [] };
}

/** The document read back from text. Throws with a plain message when it cannot be used. */
export function parseDoc(text) {
  let o;
  try { o = JSON.parse(text); } catch { throw new Error(S.problem.notDocFile); }
  if (!o || o.format !== FORMAT) throw new Error(fill(S.problem.docFormat, { format: JSON.stringify(o?.format ?? null) }));
  const outline = o.outline ?? presetById(o.outlineId);
  if (!outline) throw new Error(fill(S.problem.unknownOutline, { id: o.outlineId }));
  const problems = outlineProblems(outline);
  if (problems.length) throw new Error(fill(S.problem.notUsable, { problem: problems[0] }));
  const str = (v) => (typeof v === "string" ? v : "");
  const sections = {};
  for (const [k, v] of Object.entries(o.sections ?? {})) if (v && typeof v === "object") sections[k] = { body: str(v.body), auto: v.auto === true };
  const repeats = {};
  for (const [k, list] of Object.entries(o.repeats ?? {})) if (Array.isArray(list)) repeats[k] = list.filter((r) => r && typeof r.key === "string").map((r) => ({ key: r.key, name: str(r.name), owner: str(r.owner) }));
  const front = {};
  for (const [k, v] of Object.entries(o.front ?? {})) front[k] = str(v);
  const orphans = (Array.isArray(o.orphans) ? o.orphans : []).filter((x) => x && typeof x === "object").map((x) => ({ id: str(x.id), title: str(x.title), body: str(x.body) })).filter((x) => x.body);
  const out = { format: FORMAT, outlineId: o.outlineId, outline: o.outline ?? null, front, sections, repeats, seq: Number.isInteger(o.seq) ? o.seq : 0, orphans };
  if (STYLE_IDS.includes(o.style)) out.style = o.style;
  return out;
}
export const serializeDoc = (doc) => JSON.stringify(doc, null, 2) + "\n";

// ---- edits ----
/** DOCFIG2: the document style; an unknown id leaves the document unchanged. */
export const setStyle = (doc, id) => (STYLE_IDS.includes(id) && doc.style !== id ? { ...doc, style: id } : doc);
/** Set one front matter field. */
export const setFront = (doc, key, value) => ({ ...doc, front: { ...doc.front, [key]: String(value ?? "") } });
/** Set a section's text; typing stops it following its source. */
export const setBody = (doc, id, body) => ({ ...doc, sections: { ...doc.sections, [id]: { body: String(body ?? ""), auto: false } } });
/** Turn "follow the source" on or off for a section; its typed text is kept. */
export const setAuto = (doc, id, auto) => ({ ...doc, sections: { ...doc.sections, [id]: { body: doc.sections[id]?.body ?? "", auto: !!auto } } });
/** Add one instance to a repeating section. */
export function addInstance(doc, repeatId, { name = "", owner = "" } = {}) {
  const seq = doc.seq + 1;
  return { ...doc, seq, repeats: { ...doc.repeats, [repeatId]: [...(doc.repeats[repeatId] ?? []), { key: `i${seq}`, name, owner }] } };
}
/** Change an instance's name or owner. */
export const setInstance = (doc, repeatId, key, patch) => ({ ...doc, repeats: { ...doc.repeats, [repeatId]: (doc.repeats[repeatId] ?? []).map((r) => (r.key === key ? { ...r, ...patch } : r)) } });
/** Remove an instance and the text of its sections. */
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
/** Whether text holds nothing but blank lines and ellipses. */
export const isBlank = (text) => String(text ?? "").split("\n").every((l) => BLANK.test(l));

// ---- changing the outline ----
/**
 * The document on a new outline (`doc.outline` becomes it; a shipped preset object is stored as null). Text follows its section
 * (same section id and repeat instance, wherever it now sits). Text whose section is gone, or has no body now, goes to `doc.orphans`
 * with its old title; blank text is dropped. Where ids repeat in different places, only the same place matches.
 */
export function reconcile(doc, outline) {
  const problems = outlineProblems(outline);
  if (problems.length) throw new Error(fill(S.problem.notUsable, { problem: problems[0] }));
  const oldItems = expand(outlineOf(doc), doc.repeats), newItems = expand(outline, doc.repeats);
  const sections = {}, orphans = [...(doc.orphans ?? [])];
  const used = new Set();
  for (const [id, s] of Object.entries(doc.sections)) {
    const old = oldItems.find((i) => i.id === id);
    const same = old ? newItems.filter((i) => i.nodeId === old.nodeId && (i.instance?.key ?? null) === (old.instance?.key ?? null)) : [];
    const target = same.length === 1 ? same[0] : same.find((i) => i.id === id);
    if (target && target.hasBody && !used.has(target.id)) { sections[target.id] = s; used.add(target.id); }
    else if (!isBlank(s.body)) orphans.push({ id, title: old?.title ?? id, body: s.body });
  }
  const preset = presetById(outline.id) === outline;
  return { ...doc, outlineId: outline.id, outline: preset ? null : outline, sections, orphans };
}

/** Removed text `index` put into section `id`, after any text typed there. */
export function restoreOrphan(doc, index, id) {
  const o = doc.orphans?.[index];
  if (!o || !id) return doc;
  const old = doc.sections[id];
  const body = old && !old.auto && !isBlank(old.body) ? `${old.body}\n\n${o.body}` : o.body;
  return { ...setBody(doc, id, body), orphans: doc.orphans.filter((_, i) => i !== index) };
}

/** An edited outline (from outline-edit.js) as the document's own. A preset's first edit makes a copy that remembers its origin. */
export function useEditedOutline(doc, outline) {
  const out = outline.origin || !presetById(doc.outlineId) ? outline : { ...outline, origin: { preset: doc.outlineId, presetVersion: outline.version ?? 1 } };
  return reconcile(doc, out);
}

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
  "% Generated by the Documentation Generator. Needs its class and: graphicx, float (figures stay where written, [H]), tabularx, array, amsmath, amssymb, hyperref.",
  "% Figure files named in \\includegraphics sit in the figures zip (.svg and .png); put them beside this file.",
  "% Prompts and hints from the outline are not in this file. A line \"% UNFILLED\" marks a section with no text.",
  "\\usepackage{graphicx}", "\\usepackage{float}", "\\usepackage{subcaption}", "\\usepackage{tabularx}", "\\usepackage{array}", "\\usepackage{amsmath}", "\\usepackage{amssymb}", "\\usepackage{url}", "\\usepackage{hyperref}",
  "\\usepackage{needspace}", "\\clubpenalty=10000", "\\widowpenalty=10000", "\\displaywidowpenalty=10000",
];

/**
 * Compile to LaTeX.
 * @param {object} doc
 * @param {{ diagram?: object|null, requirements?: object|null }} sources
 * @param {Iterable<string>} attached names of the figure files the person attached (extension kept)
 * @param {{ todoMarkers?: boolean, style?: object }} options `style`: a styles.js STYLES entry (default: styleOf(doc)); `todoMarkers` (default true): also print a red "TODO: title" line per unfilled section (adds xcolor)
 * @returns {{ tex: string, warnings: { id: string|null, title: string, code: string, message: string }[], unfilled: { id: string, title: string }[],
 *   figures: { name: string, svg: string }[], files: string[] }}
 *   `figures` are the drawings made from the sources (each is `<name>.svg`; the page adds `<name>.png`); `files` are the other figure
 *   files the text names (they must be attached).
 */
export function compile(doc, sources = {}, attached = [], options = {}) {
  const todo = options.todoMarkers !== false;
  const style = options.style ?? styleOf(doc), SPACE = style.space;
  const unfilledTex = (t) => `% UNFILLED: ${t}` + (todo ? `\n\\textcolor{red}{TODO: ${texEscape(t)}}` : "");
  const outline = outlineOf(doc), items = expand(outline, doc.repeats).map((it) => ({ ...it, title: it.title.replace(/[\r\n]+/g, " ") }));   // a line break would leave a % comment
  const warnings = [], empty = [], figures = new Map(), cites = new Map(), named = new Set();
  const warn = (item, code, message) => warnings.push({ id: item?.id ?? null, title: item?.title ?? "", code, message });
  const body = [];
  let bib = null;

  for (const it of items) {
    const cmd = SECTION_CMD[Math.min(it.depth, 5)];
    if (it.kind === "toc") { body.push("\\tableofcontents"); continue; }
    if (it.kind === "references") {
      const c = sectionContent(doc, it, sources);
      if (isBlank(c.body)) { empty.push({ id: it.id, title: it.title }); warn(it, "unfilled", fill(S.warn.empty, { title: it.title })); body.push(unfilledTex(it.title)); continue; }
      bib = bibItems(c.body);
      bib.warnings.forEach((w) => warn(it, w.code, w.message));
      body.push(bib.tex);
      continue;
    }
    const c = it.hasBody ? sectionContent(doc, it, sources) : null;
    body.push(`${reserveAt(Math.max(1, Math.min(5, it.depth)), String(c?.body ?? "").split("\n"), 0, 0, SPACE)}\n\\${cmd}{${texEscape(it.title)}}\\label{sec:${labelId(it.id)}}`);
    if (!c) continue;
    c.notes.forEach((n) => warn(it, "autofill", n));
    if (isBlank(c.body)) { empty.push({ id: it.id, title: it.title }); warn(it, "unfilled", fill(S.warn.empty, { title: it.title })); body.push(unfilledTex(it.title)); continue; }
    c.figures.forEach((f) => figures.set(f.name, f));
    const r = mdToLatex(c.body, { depth: it.depth, prefix: labelId(it.id), space: SPACE, tableStyle: style.tableStyle });
    r.warnings.forEach((w) => warn(it, w.code, w.message));
    for (const k of r.cites) if (!cites.has(k)) cites.set(k, it);
    for (const f of r.figures) named.add(f.source);
    body.push(r.tex);
  }

  if (bib) {
    const keys = new Set(bib.items.map((b) => b.key));
    for (const [k, it] of cites) if (!keys.has(k)) warn(it, "cite-undefined", fill(S.warn.citeUndefined, { key: k }));
    for (const k of keys) if (!cites.has(k)) warn(null, "ref-uncited", fill(S.warn.refUncited, { key: k }));
  } else if (cites.size) for (const [k, it] of cites) warn(it, "cite-undefined", fill(S.warn.citeNoRefs, { key: k }));

  const have = new Set([...attached].map((n) => n.toLowerCase()));
  const files = [...named].filter((n) => !figures.has(n.replace(/\.svg$/i, "")) && !have.has(n.toLowerCase()));
  for (const n of files) warn(null, "figure-missing", fill(S.warn.figureMissing, { name: n }));

  const title = (doc.front.title ?? "").trim();
  if (!title) warn(null, "title", S.warn.noTitle);
  const authors = (doc.front.authors ?? "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const [head, ...rest] = PREAMBLE;
  const tex = [head, style.documentclass, ...rest, ...style.preamble, ...unicodeDecls(body.join("\n")), ...(todo && empty.length && !style.xcolor ? ["\\usepackage{xcolor}"] : []), `\\title{${title ? texEscape(title) : "Untitled"}}`, `\\author{${authors.map(texEscape).join(", ")}}`,
    "\\begin{document}", "\\maketitle", "", body.join("\n\n"), "", "\\end{document}", ""].join("\n");
  return { tex, warnings, unfilled: empty, figures: [...figures.values()], files };
}
