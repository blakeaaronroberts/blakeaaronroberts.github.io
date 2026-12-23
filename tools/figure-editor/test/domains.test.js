// What is left of the old domains (domains.js): placeholders, storage keys, the embed code and project routing.
import { embedSnippet, embedUrl, kindOf, moduleStorage, PLACEHOLDERS, tabsOf, WORKBENCHES, workbenchForProject, workbenchOf } from "../src/domains.js";
import { SECTIONS } from "../src/tabs.js";
import { projectKeys } from "../../schematic-editor/src/projectfiles.js";
import { STORAGE_KEYS } from "../../shared/src/project.js";

const assert = (condition, message) => { if (!condition) throw new Error(message); };
const eq = (a, b, message) => assert(JSON.stringify(a) === JSON.stringify(b), `${message}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);
const ALL = SECTIONS.map(([k]) => k);

Deno.test("WB3.1: placeholders are data; every one has a name, a sentence and a section", () => {
  for (const [key, p] of Object.entries(PLACEHOLDERS)) {
    assert(p.name && /\.$/.test(p.text) && !/has no|coming soon/i.test(p.text), `${key}: name and one plain sentence`);
    assert(kindOf(key) === "placeholder" && ALL.includes(key), `${key}: kind and section`);
  }
  assert(kindOf("figure") === "real" && kindOf("__proto__") === "real", "real tabs are not placeholders");
});

Deno.test("embed code: the page, the tab in view and ?embed, nothing else", () => {
  const page = "https://example.org/tools/workbench/?domain=digital&view=function#x";
  eq(embedUrl(page, "sim"), "https://example.org/tools/workbench/?view=sim&embed", "view and embed");
  eq(embedUrl(page), "https://example.org/tools/workbench/?embed", "no view");
  const html = embedSnippet(page, "sim");
  assert(html.includes('src="https://example.org/tools/workbench/?view=sim&amp;embed"'), html);
  assert(/title="Workbench"/.test(html) && /width="100%"/.test(html) && /height="\d+"/.test(html) && /allowfullscreen/.test(html), "attributes");
});

Deno.test("SHELL1.11: storage keys per module and per prefix match the project's keys", () => {
  for (const prefix of ["figure-editor/", "embed/figure-editor/system/", "embed/figure-editor/digital/"]) {
    const keys = projectKeys({ prefix, id: "x" });
    assert(moduleStorage(prefix, "blocks") + "source" === keys.diagram, `diagram key under ${prefix}`);
    assert(moduleStorage(prefix, "interface") === `${prefix}interface-definition/`, "Interface keeps its own form-tool storage");
    assert(moduleStorage(prefix, "fsm") + "fsm" === keys.fsm, `fsm key under ${prefix}`);
  }
  assert(moduleStorage("p/", "figure") === null, "other tabs have none");
  assert(STORAGE_KEYS.find((s) => s.part === "fsm").key === projectKeys({ prefix: "figure-editor/", id: "x" }).fsm, "shared list agrees");
  assert(moduleStorage("embed/figure-editor/system/", "fsm") !== moduleStorage("embed/figure-editor/digital/", "fsm"), "per prefix");
});

Deno.test("BUG13: every tab belongs to one workbench; Systems holds ER, Interface, Block Diagram and Doc Generator", () => {
  eq(WORKBENCHES.systems, ["requirements", "interface", "blocks", "document", "slide"], "systems tabs");
  const all = [...new Set([...WORKBENCHES.circuits, ...WORKBENCHES.systems])];
  eq([...all].sort(), [...ALL].sort(), "every section is in a set");
  eq(WORKBENCHES.circuits.filter((k) => WORKBENCHES.systems.includes(k)), ["slide"], "only Slide is in both sets");
  eq(tabsOf("systems", ALL), ["requirements", "interface", "blocks", "document", "slide"], "Systems tabs in section order");
  for (const k of ["figure", "timing", "sim", "function", "fsm", "slide"]) eq(workbenchOf(k), "circuits", k);
  for (const k of ["requirements", "interface", "blocks", "document"]) eq(workbenchOf(k), "systems", k);
  eq(tabsOf("circuits", ALL).includes("slide"), true, "Slide on Circuits");
  eq(tabsOf("systems", ALL).includes("slide"), true, "Slide on Systems");
  assert(tabsOf("circuits", ALL).length < ALL.length - 3, "fewer tabs on Circuits");
  assert(kindOf("document") === "real", "Doc Generator is a real tab");
});

Deno.test("BUG13: an opened project picks the workbench by its contents", () => {
  eq(workbenchForProject({ circuit: "x" }), "circuits", "a circuit");
  eq(workbenchForProject({ diagram: "x" }), "systems", "a diagram alone");
  eq(workbenchForProject({ requirements: "x" }), "systems", "requirements alone");
  eq(workbenchForProject({ circuit: "x", diagram: "y" }), "circuits", "a mixed project follows the circuit");
  eq(workbenchForProject({}), null, "empty");
  eq(workbenchForProject(undefined), null, "nothing");
});

Deno.test("embed code: the frame takes the ink given, else currentColor (no grey literal)", () => {
  const page = "https://example.org/tools/workbench/";
  assert(embedSnippet(page, "sim").includes("border:1px solid currentColor"), "default frame");
  assert(embedSnippet(page, "sim", "#101010").includes("border:1px solid #101010"), "given ink");
  assert(!embedSnippet(page, "sim").includes("#888"), "no old grey");
});
