// GUIDE1: which guide page a tool or Workbench tab opens. Pure; no DOM.
//   GUIDE_SLUGS                 the guide pages at <site root>/guides/<slug>.html
//   guideSlug(id)               tool id (tools.js) -> slug; a Workbench view name (figure, timing, ...) is accepted too; unknown -> "index"
//   guideId({ path, view })     the tool id for a page path and, on the Workbench, its active view
import { TOOLS } from "./tools.js";

export const GUIDE_SLUGS = ["block-diagram", "doc-generator", "fsm-editor", "interface-definition", "logic-tools", "requirements",
  "schematic-editor", "simulator", "slides", "timing-diagram", "workbench"];
const LOGIC = ["function-lab", "truth-table", "kmap", "solver", "analyze", "number-systems", "adder-delay", "setup-hold", "function"];
const VIEWS = { figure: "schematic-editor", timing: "timing-diagram", slide: "slides", sv: "simulator", function: "logic-tools" };

/** The guide page for a tool id or a Workbench view name; "index" when it is not known. */
export function guideSlug(id) {
  const k = VIEWS[id] ?? id;
  if (LOGIC.includes(k)) return "logic-tools";
  if (k === "figure-editor") return "workbench";
  return GUIDE_SLUGS.includes(k) ? k : "index";
}

/** On the Workbench (path tools/workbench/) the active view picks the guide; elsewhere the page's own tool. */
export function guideId({ path = "", view } = {}) {
  const p = String(path).replaceAll(String.fromCharCode(92), "/");
  const t = TOOLS.find((x) => p.includes(`/${x.path}`) || p.endsWith(`/${x.path.slice(0, -1)}`));
  if (!t) return view ?? "";
  return t.id === "figure-editor" && view && VIEWS[view] ? view : t.id;
}
