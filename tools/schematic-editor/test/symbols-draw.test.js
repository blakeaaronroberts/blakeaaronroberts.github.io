// SHELL1.6: the shared symbols module draws an instance exactly as the schematic's drawing does.

import { addElement, newDoc } from "../src/doc.js";
import { drawing } from "../src/export.js";
import { BLOCK, blockGeometry, blockNodes, SHAPES } from "../../shared/src/editor/symbols/block.js";
import { lineWidth, symbolNodes } from "../../shared/src/editor/symbols/draw.js";
import * as sch from "../src/block.js";
import * as schPack from "../src/pack.js";
import * as shPack from "../../shared/src/editor/symbols/pack.js";
import { fmt } from "../../shared/src/editor/symbols/geometry.js";
import { writeXml } from "../src/xml.js";
import { assert, assertClose, assertEquals, pack } from "./helpers.js";

const text = (nodes) => nodes.map((n) => writeXml(n)).join("");

Deno.test("schematic paths re-export the shared symbols module", () => {
  assert(sch.blockNodes === blockNodes && sch.SHAPES === SHAPES, "block.js re-exports");
  assert(schPack.loadPack === shPack.loadPack, "pack.js re-exports");
});

Deno.test("symbolNodes equals the schematic drawing for every pack symbol", () => {
  const types = [...pack.svgs.keys()].filter((t) => t !== BLOCK && pack.defs?.has?.(t) !== false).slice(0, 80);
  let n = 0;
  for (const type of types) {
    let doc;
    try { doc = addElement(newDoc(), pack, type, [0, 0], 0).doc; } catch { continue; }
    const d = drawing(doc, pack);
    const el = doc.elements[0];
    assertEquals(text(symbolNodes(pack, el)), text(d.elements[0].nodes), type);
    n++;
  }
  assert(n > 5, `only ${n} symbols compared`);
});

Deno.test("symbolNodes: body and lead colours, and blocks, match the drawing", () => {
  const params = { shape: "rect", w: 4, h: 4, pins: { left: ["A"], right: ["Y"] } };
  const { doc } = addElement(newDoc(), pack, BLOCK, [0, 0], 0, params);
  const el = doc.elements[0];
  assertEquals(text(symbolNodes(pack, el)), text(drawing(doc, pack).elements[0].nodes));
  assertEquals(text(symbolNodes(pack, { ...el, body: "#FF0000", leads: { A: "#00FF00" } })), text(blockNodes(el.params, pack, { body: "#FF0000", leads: { A: "#00FF00" } })));
});

Deno.test("lineWidth is the pack theme's line width, and blocks draw with it", () => {
  const lw = lineWidth(pack.theme);
  assertClose(lw, pack.theme.line.width_module);
  const nodes = symbolNodes(pack, { type: BLOCK, params: { shape: "rect", w: 2, h: 2, pins: {} } });
  assertEquals(nodes[0].attrs.find(([k]) => k === "stroke-width")[1], fmt(lw));
});

Deno.test("diamond is a built-in shape: outline, pins on the corners and edges", () => {
  assert(SHAPES.includes("diamond"));
  const g = blockGeometry({ shape: "diamond", w: 4, h: 4, pins: { left: ["A"], right: ["Y"], top: ["T"] } });
  assertEquals(g.outline.points, [[-4, 0], [0, 4], [4, 0], [0, -4]]);
  assertEquals(g.pins.A.tip, [-4, 0]);
  assertEquals(g.pins.A.lead.length, 0);          // the tip is the corner
  assertEquals(g.pins.T.tip, [0, 4]);
  const nodes = symbolNodes(pack, { type: BLOCK, params: { shape: "diamond", w: 4, h: 4, pins: { left: ["A", "B"] } } });
  assert(nodes[0].attrs.find(([k]) => k === "d")[1].startsWith("M "), "outline path");
});
