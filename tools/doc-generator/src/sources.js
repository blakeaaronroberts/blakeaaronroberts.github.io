// The sources autofill reads: the Block Diagram or Interface Definition document, and the Requirements document. No DOM.
// Read from browser storage (the keys those tools autosave to), from a JSON file, or from a project ZIP. Never a sweep of storage.
import { S } from "./strings.js";
import { parse as parseDiagram } from "../../block-diagram/src/index.js";
import { fromJSON as parseRequirements } from "../../logic/requirements/src/index.js";
import { openProject } from "../../shared/src/project.js";
import { INTERFACE_FORMAT, problems as interfaceProblems } from "../../shared/src/design/schema.js";
import { FORMAT, parseDoc } from "./model.js";

/** The only storage keys read. The interface set comes from the Interface Definition tool; the arrows (with their links) from the Block Diagram. */
export const SOURCE_KEYS = Object.freeze({ diagram: ["block-diagram/source"], requirements: ["requirements/requirements"], interfaces: ["interface-definition/interfaces"] });
const dec = new TextDecoder("utf-8", { fatal: false });

/** No source of any kind. */
export const emptySources = () => ({ diagram: null, requirements: null, interfaces: null });

/** What a piece of text is: { kind: "diagram" | "requirements" | "interfaces" | "document", value } or { kind: null, why }. */
export function classify(text) {
  let o;
  try { o = JSON.parse(text); } catch { return { kind: null, why: S.problem.notJsonFile }; }
  if (o && typeof o.format === "string" && o.format.startsWith("block-diagram/")) {
    try { return { kind: "diagram", value: parseDiagram(text) }; } catch (e) { return { kind: null, why: e.message }; }
  }
  if (o && o.format === INTERFACE_FORMAT) {
    const p = interfaceProblems(o);
    return p.length ? { kind: null, why: p[0] } : { kind: "interfaces", value: o };
  }
  if (o && o.format === FORMAT) {
    try { return { kind: "document", value: parseDoc(text) }; } catch (e) { return { kind: null, why: e.message }; }
  }
  if (o && Array.isArray(o.requirements)) {
    try { return { kind: "requirements", value: parseRequirements(text) }; } catch (e) { return { kind: null, why: e.message }; }
  }
  // the Requirements autosave wraps its document: { version, doc }
  if (o && o.doc && Array.isArray(o.doc.requirements)) return classify(JSON.stringify(o.doc));
  return { kind: null, why: S.problem.unknownFile };
}

/** Sources kept by the tools in this browser. `storage` is a Storage or null. */
export function readSources(storage) {
  const out = emptySources();
  const get = (k) => { try { return storage?.getItem(k) ?? null; } catch { return null; } };
  for (const k of SOURCE_KEYS.diagram) {
    const t = get(k), c = t ? classify(t) : null;
    if (c?.kind === "diagram" && c.value.blocks.length) { out.diagram = c.value; break; }
  }
  for (const k of SOURCE_KEYS.requirements) {
    const t = get(k), c = t ? classify(t) : null;
    if (c?.kind === "requirements") { out.requirements = c.value; break; }
  }
  for (const k of SOURCE_KEYS.interfaces) {
    const t = get(k), c = t ? classify(t) : null;
    if (c?.kind === "interfaces") { out.interfaces = c.value; break; }
  }
  return out;
}

/**
 * Take sources out of a picked file: a JSON file, or a project ZIP (any listed JSON file that is a diagram or requirements document).
 * @returns {Promise<{ sources: object, document: object|null, images: { name: string, data: Uint8Array }[], notes: string[] }>}
 */
export async function readFile(name, bytes) {
  const out = { sources: emptySources(), document: null, images: [], notes: [] };
  const take = (label, text, quiet = false) => {
    const c = classify(text);
    if (c.kind === "document") out.document = c.value;
    else if (c.kind) out.sources[c.kind] = c.value;
    else if (!quiet) out.notes.push(`${label}: ${c.why}`);
  };
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {   // "PK": a ZIP
    const p = await openProject(bytes);
    if (!p.ok) { out.notes.push(p.problems[0]?.message ?? S.problem.notProject); return out; }
    for (const [path, data] of p.files) {
      if (/\.json$/i.test(path)) take(path, dec.decode(data), true);
      else if (/^figures\/.+\.(png|jpe?g|pdf)$/i.test(path)) out.images.push({ name: path.replace(/^figures\//, ""), data });
    }
    return out;
  }
  take(name, dec.decode(bytes));
  return out;
}
