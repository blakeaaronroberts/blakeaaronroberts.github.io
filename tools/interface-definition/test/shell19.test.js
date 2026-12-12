// SHELL1.9: Interface Definition on the shell: the Views pane, the names option as buttons, the system block as a symbol, 18 pt labels.
import * as D from "../../block-diagram/src/index.js";
import { createConfig } from "../src/config.js";
import { createEditor } from "../../shared/src/editor/editor.js";
import { project } from "../src/views.js";
import { page } from "./dom.js";
import { sample } from "./sample.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

function mounted() {
  const p = page(), config = createConfig();
  const ed = createEditor(p.root, config, { actions: false, className: "bd" });
  ed.load("block-diagram", D.serialize(sample().doc));
  return { p, config, ed, canvas: () => p.svg().children[0].innerHTML, views: () => p.root.querySelector(".fe-views-pane") };
}
const pressed = (p, text) => p.button(text).attrs["aria-pressed"];

Deno.test("the Views pane is in the rail and holds the three views and the two name options, none in the toolbar", () => {
  const { p, ed, views } = mounted();
  assert(ed.panes().some((x) => x.key === "views"), "a Views rail pane");
  const inPane = views().querySelectorAll("[data-cmd]").map((b) => b.dataset.cmd);
  eq(inPane, ["system", "architecture", "block", "namesFull", "namesType"]);
  const bar = p.bar().querySelectorAll("[data-cmd]").map((b) => b.dataset.cmd);
  assert(!bar.some((c) => inPane.includes(c)), "no view button in the toolbar");
  ed.destroy();
});

Deno.test("the current view and the current names option are pressed", () => {
  const { p, ed } = mounted();
  eq([pressed(p, "System"), pressed(p, "Architecture"), pressed(p, "Block")], ["false", "true", "false"]);
  p.press("System");
  eq([pressed(p, "System"), pressed(p, "Architecture")], ["true", "false"]);
  ed.destroy();
});

Deno.test("the names buttons change the labels, no document change, no Undo step", () => {
  const { p, ed, config, canvas } = mounted();
  const before = ed.save("block-diagram");
  eq([pressed(p, "Full (from_to_type)"), pressed(p, "Abbreviated (type only)")], ["true", "false"]);
  p.press("Abbreviated (type only)");
  eq(config.state.names, "abbreviated");
  assert(canvas().includes(">bus<") && !canvas().includes("CPU_Mem_bus"));
  eq([pressed(p, "Full (from_to_type)"), pressed(p, "Abbreviated (type only)")], ["false", "true"]);
  p.press("Full (from_to_type)");
  assert(canvas().includes("CPU_Mem_bus"));
  eq(ed.save("block-diagram"), before);
  assert(!ed.undo(), "a view option is not an Undo step");
  ed.destroy();
});

Deno.test("the Selection pane keeps Type and example lists for an interface and the hint for nothing", () => {
  const { p, ed } = mounted();
  const s = sample();
  assert(p.pane().innerHTML.includes("Nothing selected"));
  ed.select({ block: [], edge: [s.internal] });
  const html = p.pane().innerHTML;
  assert(html.includes('data-field="type"') && html.includes('data-field="preset"') && !html.includes('data-field="names"'));
  ed.destroy();
});

Deno.test("view projection with symbols: the system block is a symbol block on whole modules, its pins are the edge ports", () => {
  const { doc, down, up } = sample();
  const v = project(doc, { view: "system" }), sys = v.blocks[0];
  eq([sys.symbol, sys.params.shape], ["block", "rect"]);
  assert(sys.w % D.MODULE === 0 && sys.h % D.MODULE === 0 && sys.x % D.GRID === 0 && sys.y % D.GRID === 0, "modules and grid");
  const pins = D.pinsOf(sys).map((q) => q.id);
  for (const e of v.edges) { const end = [e.from, e.to].find((x) => x.block === "system"); assert(pins.includes(end.port), "edge ends on a pin"); }
  eq(D.edge(v, down).to.block, "system"); eq(D.edge(v, up).from.block, "system");
  for (const e of v.edges) D.edgePath(v, e);
});

Deno.test("every view draws through the symbols at the schematic's label size", () => {
  const s = sample();
  for (const view of ["system", "architecture", "block"]) {
    const svg = D.diagramSvg(project(s.doc, { view, blockId: s.mem }), {});
    assert(svg.includes('class="bd-block"'), `${view}: blocks are drawn from the symbol`);
    assert(!/font-size="(13|12|11|9)"/.test(svg), `${view}: no old label size`);
    assert(svg.includes(`font-size="${D.LABEL_PX}"`), `${view}: labels at ${D.LABEL_PX} px`);
  }
});

Deno.test("the system block is at least 140 by 80 so a 25 px name fits; an empty system has the same floor", () => {
  const sys = project(D.newDoc("S"), { view: "system" }).blocks[0];
  assert(sys.w >= 140 && sys.h >= 80 && sys.w % 20 === 0 && sys.h % 20 === 0, `${sys.w} by ${sys.h}`);
});
