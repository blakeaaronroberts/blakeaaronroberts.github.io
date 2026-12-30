// The project file for this tool: one ZIP (shared/src/project.js) holding the document, the sources autofill used, attached figure
// files and the generated output. Open it again to carry on. No DOM, no storage.
import { buildProject } from "../../shared/src/project.js";
import { projectSlug } from "../../shared/src/projectname.js";
import { outlineOf, serializeDoc } from "./model.js";
import { serializeOutline } from "./outline-io.js";

/** The document's file name inside a project ZIP. */
export const DOC_FILE = "doc-generator.json";
/** The base name of exported files, from the title. */
export const stem = (doc) => projectSlug(doc.front.title || doc.outlineId) || "document";

/**
 * @param {object} doc
 * @param {{ diagram: object|null, requirements: object|null, interfaces?: object|null }} sources
 * @param {{ tex: string, figures: { name: string, svg: string }[] }} out  the compile result (derived files, never read back)
 * @param {Map<string, Uint8Array>} attached figure files by name
 * @returns {Promise<{ manifest: object, bytes: Uint8Array }>}
 */
export function buildDocProject(doc, sources, out, attached = new Map()) {
  const files = [{ path: DOC_FILE, role: "source", data: serializeDoc(doc) }, { path: "outline.json", role: "source", data: serializeOutline(outlineOf(doc)) }];   // outline.json is for reuse; on reopen the one in the document wins
  if (sources.diagram) files.push({ path: "diagram.json", role: "diagram", data: JSON.stringify(sources.diagram, null, 2) + "\n" });
  if (sources.requirements) files.push({ path: "requirements.json", role: "source", data: JSON.stringify(sources.requirements, null, 2) + "\n" });
  if (sources.interfaces) files.push({ path: "interfaces.json", role: "source", data: JSON.stringify(sources.interfaces, null, 2) + "\n" });
  for (const [name, data] of attached) files.push({ path: `figures/${name}`, role: "image", data });
  files.push({ path: `${stem(doc)}.tex`, role: "derived", data: out.tex });
  for (const f of out.figures) files.push({ path: `figures/${f.name}.svg`, role: "derived", data: f.svg });
  return buildProject({ name: doc.front.title?.trim() || doc.outlineId, files, tool: "doc-generator" });
}
