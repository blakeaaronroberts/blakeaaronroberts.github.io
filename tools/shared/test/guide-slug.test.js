// GUIDE1: which guide page each tool id and Workbench view opens (src/guide-slug.js).
import { guideSlug, guideId, GUIDE_SLUGS } from "../src/guide-slug.js";
import { TOOLS } from "../src/tools.js";
const eq = (a, b) => { if (a !== b) throw new Error(`expected ${b}, got ${a}`); };

Deno.test("guide slug: every tool maps to a known guide", () => {
  for (const t of TOOLS) { const s = guideSlug(t.id); if (s !== "index" && !GUIDE_SLUGS.includes(s)) throw new Error(t.id); }
  eq(guideSlug("figure-editor"), "workbench");
  eq(guideSlug("schematic-editor"), "schematic-editor");
  eq(guideSlug("kmap"), "logic-tools");
  eq(guideSlug("number-systems"), "logic-tools");
  eq(guideSlug("doc-generator"), "doc-generator");
  eq(guideSlug("nonsense"), "index");
});
Deno.test("guide slug: Workbench views map to the tab's tool", () => {
  eq(guideSlug("figure"), "schematic-editor"); eq(guideSlug("timing"), "timing-diagram"); eq(guideSlug("slide"), "slides");
  eq(guideSlug("sv"), "simulator"); eq(guideSlug("function"), "logic-tools");
});
Deno.test("guide id: path and view", () => {
  eq(guideId({ path: "/tools/workbench/", view: "timing" }), "timing");
  eq(guideId({ path: "/tools/workbench/index.html", view: "form" }), "figure-editor");
  eq(guideId({ path: "/tools/fsm-editor/", view: "x" }), "fsm-editor");
  eq(guideId({ path: "/tools/logic/kmap/index.html" }), "kmap");
});
