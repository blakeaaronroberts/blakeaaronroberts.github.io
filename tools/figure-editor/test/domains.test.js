// What is left of the old domains (domains.js): placeholders, storage keys, the embed code and project routing.
import { domainForProject, embedSnippet, embedUrl, kindOf, moduleStorage, PLACEHOLDERS } from "../src/domains.js";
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
    assert(moduleStorage(prefix, "interface") === moduleStorage(prefix, "blocks"), "Block and Interface share one document");
    assert(moduleStorage(prefix, "fsm") + "fsm" === keys.fsm, `fsm key under ${prefix}`);
  }
  assert(moduleStorage("p/", "figure") === null, "other tabs have none");
  assert(STORAGE_KEYS.find((s) => s.part === "fsm").key === projectKeys({ prefix: "figure-editor/", id: "x" }).fsm, "shared list agrees");
  assert(moduleStorage("embed/figure-editor/system/", "fsm") !== moduleStorage("embed/figure-editor/digital/", "fsm"), "per prefix");
});

Deno.test("WB3.8: domainForProject: the contents choose the domain", () => {
  eq(domainForProject({ circuit: "x" }, "analog"), "analog", "a circuit stays in the current circuit domain");
  eq(domainForProject({ circuit: "x" }, "system"), "digital", "a circuit opened in System goes to Digital");
  eq(domainForProject({ diagram: "x" }, "digital"), "system", "a diagram alone is System");
  eq(domainForProject({ circuit: "x", diagram: "y" }, "digital"), "digital", "a mixed project follows the circuit");
  eq(domainForProject({}, "digital"), null, "empty: no change");
  eq(domainForProject(undefined, "digital"), null, "nothing: no change");
});
