// SHELL1.5: the Export window's provider for the core's tools: targets, file names, file tree, slide frame, the key and the button.
import { coreExportProvider } from "../src/editor/shell/export-provider.js";
import { exportName, fileTree, targetList } from "../src/editor/shell/export-helpers.js";
import { slideFrame } from "../src/editor/shell/slide-frame.js";
import { keyAction } from "../src/editor/keys.js";
import { createExports } from "../src/editor/exports.js";
import { createEditor } from "../src/editor/editor.js";
import { config } from "./editor-config.js";
import { page } from "./editor-page.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100" viewBox="0 0 200 100" font-family="x"><rect width="10" height="10"/></svg>';
const rig = (kind = "block_diagram") => {
  const written = [], progress = [];
  const exports = createExports({ svg: () => SVG, png: () => new Blob(["png"]), projectFiles: () => [{ path: "diagram.json", role: "diagram", data: "{}" }] }, { ready: async () => {}, doc: () => ({}), name: () => "adder", tool: "block-diagram" });
  const provider = coreExportProvider({ exports, id: () => "adder", kind, download: (data, name, type) => written.push({ data, name, type }), env: { pngCm: async () => new Blob(["slidepng"]) } });
  return { provider, written, progress, p: (m) => progress.push(m) };
};
const names = async (provider, target, state) => (await provider.files(target, state)).files.map((f) => f.path);

Deno.test("naming: <id>_<kind>, the kind of each tool, and a part last", () => {
  eq(exportName("adder", "block_diagram", "svg"), "adder_block_diagram.svg");
  eq(exportName("adder", "fsm_slide", "png"), "adder_fsm_slide.png");
  eq(exportName("adder", "slide", "png", "03"), "adder_slide_03.png");
});

Deno.test("targets: Figures and Project only; no Hardware, Data or Slides", () => {
  const { provider } = rig();
  eq(targetList(provider.targets).map((t) => t.id), ["project", "figures"]);
  eq(targetList({ project: true, data: false }).map((t) => t.id), ["project", "figures", "hardware"], "the schematic's list is unchanged");
});

Deno.test("Figures: the figure and the slide frame, SVG or PNG, named after the id and kind", async () => {
  const { provider } = rig("interfaces");
  const d = provider.describe("figures");
  eq(d.items.map((i) => i.id), ["figure", "slide"]);
  eq(d.items.map((i) => !!i.checked), [true, false]);
  eq(await names(provider, "figures", { items: ["figure"], values: {} }), ["adder_interfaces.svg"]);
  eq(await names(provider, "figures", { items: ["figure", "slide"], values: { format: "png" } }), ["adder_interfaces.png", "adder_interfaces_slide.png"]);
  eq(await names(provider, "figures", { items: [], values: {} }), []);
});

Deno.test("Figures: running writes each file once with its type, and reports them", async () => {
  const { provider, written, p } = rig("fsm");
  provider.begin();
  const msg = await provider.run("figures", { items: ["figure", "slide"], values: { format: "svg", slideSize: "4:3" } }, p);
  eq(written.map((w) => [w.name, w.type]), [["adder_fsm.svg", "image/svg+xml"], ["adder_fsm_slide.svg", "image/svg+xml"]]);
  assert(written[1].data.includes('width="25.4cm"'), "the 4:3 slide");
  eq(msg, "Exported adder_fsm.svg, adder_fsm_slide.svg.");
  const png = await provider.run("figures", { items: ["slide"], values: { format: "png" } }, p);
  eq(written.at(-1).name, "adder_fsm_slide.png");
  assert(written.at(-1).data instanceof Blob, "PNG is a blob");
  assert(png.includes("adder_fsm_slide.png"));
});

Deno.test("Figures: file sizes come from the bytes that would be written", async () => {
  const { provider } = rig();
  const [f] = (await provider.files("figures", { items: ["figure"], values: {} })).files;
  eq(f.size, new TextEncoder().encode(SVG).length);
});

Deno.test("Project: the file tree is the written ZIP (project.json first), and the click writes <id>.zip", async () => {
  const { provider, written, p } = rig();
  provider.begin();
  const { files } = await provider.files("project", { items: [], values: {} });
  eq(fileTree(files).filter((r) => !r.dir).map((r) => r.path), ["project.json", "diagram.json"]);
  const msg = await provider.run("project", { items: [], values: {} }, p);
  eq([written[0].name, written[0].type], ["adder.zip", "application/zip"]);
  eq(msg, "Wrote adder.zip.");
});

Deno.test("slide frame: cm size, the figure scaled to fit the content area and centred", () => {
  const s = slideFrame(SVG);
  assert(s.startsWith('<svg xmlns="http://www.w3.org/2000/svg" width="33.867cm" height="19.05cm" viewBox="0 0 33.867 19.05">'), s.slice(0, 120));
  assert(s.includes('viewBox="0 0 200 100"') && s.includes('preserveAspectRatio="xMidYMid meet"') && s.includes('font-family="x"'), "the figure keeps its box and font");
  assert(s.endsWith("</svg>") && (s.match(/xmlns=/g) ?? []).length === 1, "one namespace");
  const m = /<svg x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/.exec(s);
  assert(+m[3] / +m[4] === 2, "aspect kept");
  assert(+m[1] >= 0.5 && +m[1] + +m[3] <= 33.867 - 0.5, "inside the sides");
  assert(+m[2] >= 1.5 && +m[2] + +m[4] <= 19.05 - 0.5, "between the header and footer");
  let bad = false; try { slideFrame(SVG, { format: "A4" }); } catch { bad = true; }
  assert(bad, "unknown format refused");
  eq(/width="([\d.]+)"/.exec(slideFrame('<svg width="50" height="50"></svg>'))[1], "15", "a figure with no viewBox uses width and height");
});

Deno.test("Ctrl+Enter is the export key; plain Enter is not", () => {
  eq(keyAction({ key: "Enter", ctrlKey: true }), "export");
  eq(keyAction({ key: "Enter", metaKey: true }), "export");
  eq(keyAction({ key: "Enter" }), null);
});

Deno.test("the editor has an Export button in the File group, the command and a Keys row, only where it exports", () => {
  const p = page(), ed = createEditor(p.root, config, { actions: false });
  const b = p.bar().querySelector('[data-cmd="exportWindow"]');
  assert(b && b.attrs["aria-label"] === "Export", "Export button");
  assert(ed.commands().includes("exportWindow"), "command");
  ed.destroy();
  const q = page(), plain = createEditor(q.root, { ...config, exports: undefined }, { actions: false });
  assert(!q.bar().querySelector('[data-cmd="exportWindow"]'), "no exports, no button");
  plain.destroy();
});

Deno.test("DOC1: a click on the toolbar's Export button opens the Export window", () => {
  const p = page(), before = globalThis.document;
  globalThis.document = p.docs;
  try {
    const ed = createEditor(p.root, config, { actions: false });
    assert(!p.root.querySelector("dialog.fe-xw"), "not built before it is asked for");
    const b = p.bar().querySelector('[data-cmd="exportWindow"]');
    b.fire("click", { target: b });
    const win = p.root.querySelector("dialog.fe-xw");
    assert(win && win.hasAttribute("open"), "the window is open");
    win.close();   // the file list is not under test
    ed.destroy();
  } finally { globalThis.document = before; }
});
