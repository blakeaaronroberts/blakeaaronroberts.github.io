// IF1: Interface Definition as a config of the shared editor core, on a DOM stand-in (no browser, no MathJax).
import * as D from "../../block-diagram/src/index.js";
import { createConfig } from "../src/config.js";
import { createEditor } from "../../shared/src/editor/editor.js";
import { mouse, page } from "./dom.js";
import { sample } from "./sample.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

function mounted() {
  const p = page(), config = createConfig();
  const ed = createEditor(p.root, config, { actions: false, className: "bd" });
  ed.load("block-diagram", D.serialize(sample().doc));
  return { p, config, ed, m: mouse(p), canvas: () => p.svg().children[0].innerHTML };
}
const ids = (ed) => [...ed.doc.blocks.map((b) => b.id)];

Deno.test("it is the block-diagram format: no format of its own, the same file loads and saves", () => {
  const { config, ed } = mounted();
  eq(config.format.id, "block-diagram");
  eq(JSON.parse(ed.save("block-diagram")).format, D.FORMAT);
});

Deno.test("the view buttons switch what is drawn; the model never changes and Undo is untouched", () => {
  const { p, ed, config, canvas } = mounted();
  const before = ed.save("block-diagram"), s = sample();
  assert(canvas().includes(`data-block="${s.cpu}"`) && canvas().includes(`data-block="${s.mem}"`) && canvas().includes(`data-block="${s.host}"`), "architecture shows all");
  p.press("System");
  eq(config.state.view, "system");
  assert(!canvas().includes(`data-block="${s.cpu}"`) && canvas().includes(`data-block="system"`) && canvas().includes(`data-block="${s.host}"`), "system shows the system block and the external block");
  assert(!canvas().includes(`data-edge="${s.internal}"`), "no internal interface in the system view");
  p.press("Architecture");
  eq(config.state.view, "architecture");
  eq(ed.save("block-diagram"), before, "the document is the same string");
  assert(!ed.undo(), "a view change is not an Undo step");
});

Deno.test("Block view follows the selected block and is enabled only with exactly one block selected", () => {
  const { p, ed, config, canvas } = mounted();
  const s = sample();
  assert(p.button("Block").disabled, "nothing selected: disabled");
  ed.select({ block: [s.mem], edge: [] });
  assert(!p.button("Block").disabled);
  p.press("Block");
  eq([config.state.view, config.state.blockId], ["block", s.mem]);
  assert(canvas().includes(`data-edge="${s.up}"`) && !canvas().includes(`data-edge="${s.down}"`), "only the edges of this block");
  assert(p.button("Block").disabled, "already showing it");
});

Deno.test("hidden items cannot be picked, selected all or deleted from another view", () => {
  const { p, ed, m } = mounted();
  const s = sample();
  p.press("System");
  ed.select({ block: [], edge: [] });
  m.click(120, 130);   // inside the cpu block, which the system view hides behind the system block
  assert(!ed.selection.block.includes(s.cpu), "a hidden block is not hit");
  p.root.l.keydown({ key: "a", ctrlKey: true, target: { tagName: "svg" }, preventDefault() {} });
  eq(ed.selection.block, [s.host], "select all takes what is shown");
  p.root.l.keydown({ key: "Delete", target: { tagName: "svg" }, preventDefault() {} });
  eq(ids(ed).sort(), [s.cpu, s.mem].sort(), "only the shown block went");
});

Deno.test("switching view drops selected items that the new view hides", () => {
  const { p, ed } = mounted();
  const s = sample();
  ed.select({ block: [s.cpu], edge: [s.internal] });
  p.press("System");
  eq(ed.selection, { block: [], edge: [] });
});

Deno.test("structure edits are refused in the system view, with a message", () => {
  const { p, ed, m } = mounted();
  p.press("System"); p.press("Add port");
  const n = JSON.stringify(ed.doc);
  m.click(100, 100);
  eq(JSON.stringify(ed.doc), n);
  assert(p.status().textContent.startsWith("Switch to the Architecture"), p.status().textContent);
});

Deno.test("the pane option: full or abbreviated names redraw the labels and change no document", () => {
  const { p, ed, config, canvas } = mounted();
  const s = sample(), doc = ed.doc;
  assert(canvas().includes("CPU_Mem_bus"));
  eq(config.onField(doc, "names", "abbreviated", { block: [], edge: [] }), doc, "no document change");
  eq(config.state.names, "abbreviated");
  assert(canvas().includes(">bus<") && !canvas().includes("CPU_Mem_bus"), "labels show the type only");
  assert(config.pane(doc, { block: [], edge: [s.internal] }).key.endsWith(":abbreviated"), "the pane rebuilds with the option");
  config.onField(doc, "names", "full", { block: [], edge: [] });
  assert(canvas().includes("CPU_Mem_bus"));
  assert(p.button("Undo").disabled, "no history from a view option");
});

Deno.test("the Type field names an interface from_to_type; one edit is one Undo step; an empty type removes the name", () => {
  const { ed, config } = mounted();
  const s = sample(), sel = { block: [], edge: [s.internal] };
  ed.commit(config.onField(ed.doc, "type", "axi", sel));
  eq(D.edge(ed.doc, s.internal).label.text, "CPU_Mem_axi");
  eq(D.edge(ed.doc, s.internal).label.mode, "text");
  assert(ed.undo()); eq(D.edge(ed.doc, s.internal).label.text, "CPU_Mem_bus");
  assert(!ed.undo(), "exactly one step");
  const pane = config.pane(ed.doc, sel);
  eq(pane.values.type, "bus"); eq(pane.text.name, "CPU_Mem_bus");
  ed.commit(config.onField(ed.doc, "type", "  ", sel));
  eq(D.edge(ed.doc, s.internal).label, null);
});

Deno.test("renaming a block renames its interfaces in the same Undo step", () => {
  const { ed, config } = mounted();
  const s = sample();
  ed.commit(config.onField(ed.doc, "name", "Core", { block: [s.cpu], edge: [] }));
  eq(D.edge(ed.doc, s.internal).label.text, "Core_Mem_bus"); eq(D.edge(ed.doc, s.down).label.text, "Host_Core_usb");
  assert(ed.undo()); eq(D.edge(ed.doc, s.internal).label.text, "CPU_Mem_bus");
  assert(!ed.undo());
});

Deno.test("an edge label drags along the edge as drawn in the system view and only its position is written back", () => {
  const { p, ed } = mounted();
  const s = sample();
  p.press("System");
  const before = D.edge(ed.doc, s.down), nameBefore = before.label.text;
  ed.commit(D.setEdgeLabel(ed.doc, s.down, { t: 0.2 }));
  const t0 = D.edge(ed.doc, s.down).label.t;
  const config = createConfig(); config.state.view = "system";
  const out = config.kinds.edge.move(ed.doc, [s.down], [0, 0], { top: { kind: "edge", id: s.down, part: "label" }, p: [0, 0], start: [0, 0] });
  eq(D.edge(out, s.down).label.text, nameBefore);
  assert(Number.isFinite(D.edge(out, s.down).label.t) && t0 === 0.2);
});

Deno.test("exports draw the current view; the project file is the whole model", () => {
  const { ed, config } = mounted();
  const s = sample();
  config.state.view = "system";
  const svg = config.exports.svg(ed.doc, { cache: new Map() });
  assert(svg.includes('data-block="system"') && !svg.includes(`data-block="${s.cpu}"`));
  const files = config.exports.projectFiles(ed.doc, { cache: new Map() });
  eq(files[0].path, "diagram.json"); eq(JSON.parse(files[0].data).blocks.length, 3);
  assert(files[1].path.endsWith("_interfaces.svg"));
});

Deno.test("the page is the shared shell: View level is a toolbar group, Symbols and Selection are panes, the count is Interfaces", () => {
  const { p, ed } = mounted();
  const groups = p.bar().querySelectorAll(".fe-group").map((g) => g.attrs["aria-label"]);
  assert(groups.includes("View level") && groups.at(-1) === "Help", groups.join());
  eq(p.bar().querySelectorAll(".fe-group").find((g) => g.attrs["aria-label"] === "View level").querySelectorAll("[data-cmd]").map((b) => b.dataset.cmd), ["system", "architecture", "block"]);
  eq(ed.panes().map((x) => x.title), ["Symbols", "Selection"]);
  assert(/^Interfaces \d+$/.test(p.root.querySelector(".fe-sb-tool").textContent));
  ed.destroy();
});
