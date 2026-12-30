// Autofill adapters: read what the Block Diagram, Interface Definition and Requirements tools saved and write the Markdown for a
// section. Pure, no DOM, no storage access (sources.js reads those). Nothing here invents data: a missing source gives an empty body
// and a note saying what is missing.
//
//   autofill(name, sources, ctx) -> { body: string, figures: [{ name, svg }], notes: [string] }
//     sources  { diagram: block-diagram doc | null, requirements: requirements doc | null, interfaces: interface set | null }
//              An arrow with an interfaceId that the set holds is filled from that interface; any other arrow from its own props.
//     ctx      { block: name of the block this section is about, if any }
import { S, fill } from "./strings.js";
import { diagramSvg } from "../../block-diagram/src/index.js";
import { isFree, parseName, project } from "../../block-diagram/src/index.js";
import { interfaceName, readDiagram, readInterfaces, readRequirements } from "../../shared/src/design/index.js";
import { assembleStatement } from "../../logic/requirements/src/index.js";

/** The names an outline node may give as `autofill`. */
export const ADAPTERS = Object.freeze(["er", "system-diagram", "architecture-diagram", "block-list", "system-interfaces", "block-diagram", "block-interfaces", "er-trace", "verification"]);
/** Which source each adapter reads. */
export const NEEDS = Object.freeze({ "er": "requirements", "system-diagram": "diagram", "architecture-diagram": "diagram", "block-list": "diagram", "system-interfaces": "diagram", "block-diagram": "diagram", "block-interfaces": "diagram", "er-trace": "requirements", "verification": "requirements" });
/** An interface with fewer properties than this gets a note. */
export const MIN_PROPERTIES = 3;

const slug = (s) => String(s ?? "").normalize("NFKD").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "").toLowerCase() || "x";
const cell = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();
const isExternal = (b) => ["outside", "external"].includes(String(b.tag ?? "").trim().toLowerCase());
const blockByName = (doc, name) => {
  const k = slug(name);
  return name ? doc.blocks.find((b) => slug(b.name) === k || b.id === name) ?? null : null;
};
const none = (note) => ({ body: "", figures: [], notes: [note] });

const MISSING = { diagram: S.note.noDiagram, requirements: S.note.noRequirements };
const figure = (doc, view, file, caption, id) => {
  const svg = diagramSvg(view);
  return { md: `![${caption}](${file}.svg){#fig:${id}}`, fig: { name: file, svg } };
};

const text = (v) => cell(v?.text ?? "");
/** The name of an open arrow's free end ("" for an arrow between blocks). */
const openName = (e) => [e.from, e.to].filter(isFree).map((end) => end.name.trim())[0] ?? "";
/** The end the arrow points at, as the shared reader has it: "start" is drawn backwards. */
const headOf = (e) => (e.arrows === "start" ? e.from : e.to);
/** What one arrow shows: its interface (when linked and found) or its own props. rows: [property, why, how]. */
function arrowInterface(e, set, doc) {
  const i = e.interfaceId && set?.interfaces?.find((x) => x.id === e.interfaceId);
  if (i) {
    const rows = i.properties.filter((p) => String(p.name ?? "").trim()).map((p) => [`${cell(p.name)} = ${cell(p.value)}`, text(p.why), text(p.how)]);
    return { name: e.label?.text?.trim() || interfaceName(i, readDiagram(doc)), rows, linked: true };
  }
  return { name: e.label?.text?.trim() || openName(e), open: !e.label?.text?.trim(), rows: Object.entries(e.props ?? {}).filter(([k]) => k.trim()).map(([k, v]) => [`${cell(k)} = ${cell(v)}`, "", ""]), linked: false };
}

function interfaceTables(doc, edges, direction, notes, set) {
  const out = [], ids = new Set();
  for (const e of edges) {
    const a = arrowInterface(e, set, doc), name = a.name || "unnamed interface";
    if (!a.name) notes.push(S.note.unnamed);
    else if (!a.linked && !a.open && !parseName(name)) notes.push(fill(S.note.badName, { name }));
    if (a.rows.length < MIN_PROPERTIES) notes.push(fill(S.note.fewProps, { name, n: a.rows.length, min: MIN_PROPERTIES }));
    let id = slug(name);
    for (let k = 2; ids.has(id); k++) id = `${slug(name)}_${k}`;   // two arrows may share a name; a table id may not repeat
    ids.add(id);
    out.push([`Table: Interface ${name} (${direction(e)}) {#tbl:if-${id}}`, "",
      "| Interface property | Why is this property this value? | How do you know it will be met? |", "| :--- | :--- | :--- |",
      ...(a.rows.length ? a.rows.map((r) => `| ${r[0]} | ${r[1]} | ${r[2]} |`) : ["|  |  |  |"])].join("\n"));
  }
  return out.join("\n\n");
}

const systemEdges = (doc) => {
  const inside = new Set(doc.blocks.filter((b) => !isExternal(b)).map((b) => b.id));
  return { inside, edges: doc.edges.filter((e) => inside.has(e.from.block) !== inside.has(e.to.block)) };
};

const A = {
  er(src) {
    const rs = (src.requirements?.requirements ?? []).map((r) => assembleStatement(r).trim()).filter(Boolean);
    return rs.length ? { body: rs.map((t, i) => `${i + 1}. ${t}`).join("\n"), figures: [], notes: [] } : none(MISSING.requirements);
  },
  "system-diagram"(src) {
    if (!src.diagram) return none(MISSING.diagram);
    const { md, fig } = figure(src.diagram, project(src.diagram, { view: "system", names: "full" }), "system_block_diagram", "System-level block diagram", "system");
    return { body: md, figures: [fig], notes: [] };
  },
  "architecture-diagram"(src) {
    if (!src.diagram) return none(MISSING.diagram);
    const { md, fig } = figure(src.diagram, project(src.diagram, { view: "architecture", names: "full" }), "top_level_architecture", "Top-level architecture", "architecture");
    return { body: md, figures: [fig], notes: [] };
  },
  "block-list"(src) {
    if (!src.diagram) return none(MISSING.diagram);
    const bs = src.diagram.blocks.filter((b) => !isExternal(b) && b.name.trim());
    return bs.length ? { body: bs.map((b) => `- ${b.name}${b.desc ? `: ${b.desc}` : ""}`).join("\n"), figures: [], notes: [] } : none(S.note.noNamedBlocks);
  },
  "system-interfaces"(src) {
    if (!src.diagram) return none(MISSING.diagram);
    const { inside, edges } = systemEdges(src.diagram), notes = [];
    if (!edges.length) return none(S.note.noCrossing);
    return { body: interfaceTables(src.diagram, edges, (e) => (inside.has(headOf(e).block) ? "input" : "output"), notes, src.interfaces), figures: [], notes };
  },
  "block-diagram"(src, ctx) {
    if (!src.diagram) return none(MISSING.diagram);
    const b = blockByName(src.diagram, ctx.block);
    if (!b) return none(ctx.block ? fill(S.note.noBlockNamed, { name: ctx.block }) : S.note.pickDiagram);
    const { md, fig } = figure(src.diagram, project(src.diagram, { view: "block", blockId: b.id, names: "full" }), `block_${slug(b.name || b.id)}_diagram`, `${b.name || b.id} block diagram`, `block-${slug(b.name || b.id)}`);
    return { body: md, figures: [fig], notes: [] };
  },
  "block-interfaces"(src, ctx) {
    if (!src.diagram) return none(MISSING.diagram);
    const b = blockByName(src.diagram, ctx.block);
    if (!b) return none(ctx.block ? fill(S.note.noBlockNamed, { name: ctx.block }) : S.note.pickInterfaces);
    const edges = src.diagram.edges.filter((e) => e.from.block === b.id || e.to.block === b.id), notes = [];
    if (!edges.length) return none(fill(S.note.noInterfaces, { name: b.name || b.id }));
    return { body: interfaceTables(src.diagram, edges, (e) => (headOf(e).block === b.id ? "input" : "output"), notes, src.interfaces), figures: [], notes };
  },
};

/** The requirements source read by the shared reader (a v1 file has no customers; it reads as ERs with no CR links). */
const readReqs = (r) => (r ? readRequirements({ customers: [], ...r }) : null);
const checkRow = (c) => (c && (c.setup || c.steps || c.passRule || c.result) ? [c.setup, c.steps, c.passRule, c.result || "not run"].map(cell) : null);
const T = (caption, id, head, rows) => [`Table: ${caption} {#tbl:${id}}`, "", `| ${head.join(" | ")} |`, `| ${head.map(() => ":---").join(" | ")} |`, ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");

A["er-trace"] = (src) => {
  const req = readReqs(src.requirements);
  if (!req?.ers.length) return none(MISSING.requirements);
  const set = readInterfaces(src.interfaces), notes = [];
  const crs = new Map(req.crs.map((c) => [c.id, c.text]));
  const rows = req.ers.map((e) => {
    const ifs = (set?.interfaces ?? []).filter((i) => (i.erIds ?? []).includes(e.id)).map((i) => i.id);
    const v = checkRow(e.check);
    if (!e.crIds.length) notes.push(fill(S.note.erNoCr, { id: e.id }));
    return [e.id, cell(e.statement), e.crIds.map((c) => (crs.get(c) ? `${c}: ${cell(crs.get(c))}` : c)).join("; ") || "-", ifs.join(", ") || "-", v ? v[3] : "-"];
  });
  return { body: T("Traceability from customer requirements to verification", "er-trace", ["ER", "Engineering requirement", "Customer requirements", "Interfaces", "Verification"], rows), figures: [], notes };
};

A.verification = (src) => {
  const req = readReqs(src.requirements);
  if (!req?.ers.length) return none(MISSING.requirements);
  const set = readInterfaces(src.interfaces), rows = [];
  for (const e of req.ers) { const v = checkRow(e.check); if (v) rows.push([e.id, "-", ...v]); }
  for (const i of set?.interfaces ?? []) for (const p of i.properties ?? []) for (const [b, c] of Object.entries(p.checks ?? {})) {
    const v = checkRow(c); if (v) rows.push([`${i.id}.${p.id}`, cell(b), ...v]);
  }
  if (!rows.length) return none(S.note.noVerification);
  return { body: T("Verification", "verification", ["Item", "Block", "Setup", "Steps", "Pass rule", "Result"], rows), figures: [], notes: [] };
};

/** Run one adapter. An unknown name gives an empty result with a note. */
export function autofill(name, sources, ctx = {}) {
  const f = A[name];
  return f ? f(sources ?? {}, ctx) : none(fill(S.note.unknown, { name }));
}

/** The block names in a diagram (for the repeat import): blocks inside the system with a name. */
export function diagramBlocks(doc) {
  return (doc?.blocks ?? []).filter((b) => !isExternal(b) && b.name.trim()).map((b) => ({ id: b.id, name: b.name.trim() }));
}
