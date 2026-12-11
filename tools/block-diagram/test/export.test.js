// SHELL1.5: the Block Diagram's export window: its button, and the file names its provider writes (<id>_<kind>).
import { config } from "../src/config.js";
import { createEditor } from "../../shared/src/editor/editor.js";
import { coreExportProvider } from "../../shared/src/editor/shell/export-provider.js";
import { page } from "./dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

Deno.test("Block Diagram: Export button, kind block_diagram, file names after the project slug", async () => {
  const p = page(), ed = createEditor(p.root, config, { actions: false });
  assert(p.root.querySelector('[data-cmd="exportWindow"]'), "Export button in the toolbar");
  eq(config.exportKind, "block_diagram");
  const id = () => config.fileStem(ed.doc);
  const provider = coreExportProvider({ exports: { svg: async () => '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>', png: async () => new Blob(["x"]), project: async () => ({ bytes: new Uint8Array() }) }, id, kind: config.exportKind, download() {} });
  const names = (await provider.files("figures", { items: ["figure", "slide"], values: {} })).files.map((f) => f.path);
  eq(names, [`${id()}_block_diagram.svg`, `${id()}_block_diagram_slide.svg`]);
  ed.destroy();
});
