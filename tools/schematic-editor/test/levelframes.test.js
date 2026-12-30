// F11.2: level frames kept in the figure's `groups`, applied to the drawing, and every frame on one slide.

import { drawing, exportGridSvg, exportSvg } from "../src/export.js";
import { parse, serialize, setLevel } from "../src/doc.js";
import { REFERENCE_TEX } from "../src/labels.js";
import {
  applyFrame, captureFrame, frameTex, framesFromSignals, framesOf, gridShape, moveFrame, numbered, recaptureFrame, removeFrame, renameFrame, setCalculatedFrames,
} from "../src/levelframes.js";
import { buildClaChevron } from "../examples/cla-chevron.js";
import { assert, assertEquals, pack, typeset } from "./helpers.js";

const base = () => buildClaChevron(pack);
const P = (at) => ({ kind: "point", at });

Deno.test("initial frame levels survive timing refresh and serialization", () => {
  const initial = setLevel(base(), [base().wires[0].id], "1");
  const saved = recaptureFrame(initial, 0);
  const reloaded = parse(serialize(saved, pack)).doc;
  assertEquals(framesOf(reloaded)[0].levels[initial.wires[0].id], "1");
  const refreshed = framesFromSignals(reloaded, {}, [{ name: "unmatched", levels: ["0"] }], pack).doc;
  assertEquals(framesOf(refreshed)[0].levels[initial.wires[0].id], "1");
  assertEquals(framesOf(removeFrame(refreshed, 0))[0].levels[initial.wires[0].id], "1");
});

Deno.test("timing refresh preserves initial and unrelated per-frame manual levels", () => {
  const doc = base();
  const [a, b] = doc.wires;
  doc.groups = { ...(doc.groups ?? {}), frames: [
    { name: "Frame 0", levels: { [a.id]: "1" } },
    { name: "Step 1", levels: { [b.id]: "0" } },
    { name: "Step 2", levels: { [b.id]: "1" } },
  ] };
  const refreshed = framesFromSignals(doc, {}, [{ name: "unmatched", levels: ["0", "1"] }], pack).doc;
  assertEquals(framesOf(refreshed).map((frame) => frame.levels), [{ [a.id]: "1" }, { [b.id]: "0" }, { [b.id]: "1" }]);
});

Deno.test("calculated frame levels survive refresh and manual levels take precedence", () => {
  const doc = base(), [a, b] = doc.wires;
  doc.groups = { ...(doc.groups ?? {}), wire_labels: { [a.id]: "A", [b.id]: "B" }, frames: [
    { name: "Frame 0", levels: {} },
    { name: "Step 1", levels: { [a.id]: "0" } },
    { name: "Step 2", levels: { [b.id]: "1" } },
  ] };
  const filled = setCalculatedFrames(doc, [{ [a.id]: "1", [b.id]: "0" }, { [b.id]: "0" }]);
  assertEquals(framesOf(filled)[1].levels[a.id], "0");
  assertEquals(framesOf(filled)[1].calculated[b.id], "0");
  assertEquals(framesOf(filled)[2].levels[b.id], "1");
  const refreshed = framesFromSignals(filled, {}, [{ name: "B", levels: ["0", "X"], calculated: [true, true] }], pack).doc;
  assertEquals(framesOf(refreshed)[1].levels[b.id], "0");
  assertEquals(framesOf(refreshed)[1].calculated[b.id], "0");
  assertEquals(framesOf(refreshed)[2].levels[b.id], "1");
  const edited = recaptureFrame(applyFrame(refreshed, framesOf(refreshed)[1]), 1, [b.id]);
  assertEquals(framesOf(edited)[1].calculated, undefined);
  assertEquals(framesOf(parse(serialize(edited, pack)).doc)[1].levels[b.id], "0");
});

Deno.test("capture stores the current levels; apply draws them; the figure's own levels are untouched", () => {
  let doc = setLevel(base(), [base().wires[0].id], "1");
  doc = captureFrame(doc);
  const doc2 = captureFrame(setLevel(doc, [doc.wires[0].id], "0"), "Reset");
  const [zero, a, b] = framesOf(doc2);
  assertEquals(zero.name, "Cycle 0");
  assertEquals(zero.levels, {});
  assertEquals(a.name, "Cycle 1");
  assertEquals(b.name, "Reset");
  assertEquals(a.levels[doc.wires[0].id], "1");
  assertEquals(b.levels[doc.wires[0].id], "0");
  assertEquals(applyFrame(doc2, zero).wires[0].level, undefined);
  assertEquals(drawing(applyFrame(doc2, zero), pack).wires[0].level, null);
  assertEquals(applyFrame(doc2, a).wires[0].level, "1");
  assertEquals(applyFrame(doc2, { name: "x", levels: {} }).wires[0].level, undefined);
  assertEquals(doc2.wires[0].level, "0");
});

Deno.test("rename, move and delete", () => {
  let doc = base();
  for (const n of ["a", "b", "c"]) doc = captureFrame(doc, n);
  doc = moveFrame(doc, 2, -1);
  assertEquals(framesOf(doc).map((f) => f.name), ["Cycle 0", "b", "a", "c"]);
  doc = renameFrame(doc, 0, "start");
  doc = removeFrame(doc, 1);
  assertEquals(framesOf(doc).map((f) => f.name), ["Cycle 0", "a", "c"]);
  assertEquals(framesOf(removeFrame(doc, 0)).map((f) => f.name), ["Cycle 0", "a", "c"]);
  assertEquals(removeFrame(doc, 0).groups.frames[0].name, "Cycle 0");
});

Deno.test("frames survive save and reload and the file stays within the schema's fields", () => {
  let doc = setLevel(base(), [base().wires[0].id], "X");
  doc = captureFrame(doc, "Step 1");
  const text = serialize(doc, pack);
  const back = parse(text).doc;
  assertEquals(framesOf(back), framesOf(doc));
  assertEquals(serialize(back, pack), text);
  assertEquals(Object.keys(JSON.parse(text)).filter((k) => k === "frames"), []);
});

Deno.test("names become TeX text with special characters made plain", () => {
  assertEquals(frameTex("A_1 & B"), "\text{A\_1 \& B}");
});

Deno.test("numbering and grid shape", () => {
  assertEquals([numbered(0, 3), numbered(9, 12), numbered(99, 120)], ["00", "09", "099"]);
  const g = gridShape(6, 16 / 9);
  assert(g.cols * g.rows >= 6 && g.cols >= g.rows, `${g.cols}x${g.rows}`);
  assertEquals(gridShape(1, 16 / 9), { cols: 1, rows: 1 });
});

Deno.test("all frames on one slide: slide-size SVG, every frame drawn once, no text elements", () => {
  let doc = base();
  const names = ["Frame 1", "Frame 2", "Frame 3"];
  for (const n of names) doc = captureFrame(setLevel(doc, [doc.wires[0].id], n === "Frame 2" ? "1" : "0"), n);
  const ts = new Map(typeset);
  for (const n of ["Cycle 0", ...names]) ts.set(frameTex(n.replace("Frame", "Cycle")), typeset.get(REFERENCE_TEX));
  const slide = { w: 33.867 / 0.5, h: 19.05 / 0.5 };
  const svg = exportGridSvg(doc, pack, framesOf(doc).map((f) => ({ name: f.name, doc: applyFrame(doc, f) })), slide, { typeset: ts });
  assert(/width="33\.867cm" height="19\.05cm"/.test(svg), "slide size");
  assertEquals((svg.match(/<g transform="translate\([^"]*\) scale\(/g) ?? []).length >= 6, true);
  assert(!/<text|<style|font/.test(svg));
  assert(svg !== exportSvg(doc, pack, { typeset: ts }));
});

Deno.test("a wire's net label is drawn as a label on the schematic", async () => {
  const { setWireLabels } = await import("../src/levelframes.js");
  const { labelItems } = await import("../src/labels.js");
  const doc = base();
  const id = doc.wires[0].id;
  const items = labelItems(setWireLabels(doc, [id], "CLK"), pack).filter((i) => i.kind === "net");
  assertEquals(items.map((i) => [i.id, i.text, i.error]), [[id, "CLK", null]]);
  assertEquals(labelItems(doc, pack).filter((i) => i.kind === "net").length, 0);
});

Deno.test("net label side and spacing move the label; the default is above a horizontal wire", async () => {
  const { setWireLabels, setWireLabelStyle } = await import("../src/levelframes.js");
  const { labelItems } = await import("../src/labels.js");
  let doc = base();
  const id = doc.wires[0].id;
  doc = setWireLabels(doc, [id], "CLK");
  const at = (d) => labelItems(d, pack).find((i) => i.kind === "net");
  const a = at(doc);
  assertEquals(a.dir, [0, 1]);
  const b = at(setWireLabelStyle(doc, [id], { side: "down", gap: 2 }));
  assertEquals(b.dir, [0, -1]);
  assertEquals(b.at[1], a.at[1] - 2);
});

Deno.test("net names can be hidden without hiding other schematic labels", async () => {
  const { drawing } = await import("../src/export.js");
  const { setWireLabels } = await import("../src/levelframes.js");
  const doc = setWireLabels(base(), [base().wires[0].id], "$X$");
  const shown = drawing(doc, pack, { typeset });
  const hidden = drawing(doc, pack, { typeset, netNames: false });
  assert(shown.labels.some((l) => l.kind === "net"));
  assert(!hidden.labels.some((l) => l.kind === "net"));
  assertEquals(hidden.labels.map((l) => l.key), shown.labels.filter((l) => l.kind !== "net").map((l) => l.key));
});

Deno.test("the schematic part is exported at exactly its slide size", async () => {
  const { regions, defaultFrame } = await import("../../figure-editor/src/frame.js");
  const { drawing } = await import("../src/export.js");
  const f = { ...defaultFrame(), layout: "below" }, r = regions(f).schematic;
  const doc = base(), d = drawing(doc, pack, { typeset });
  const rw = r.max[0] - r.min[0], rh = r.max[1] - r.min[1];
  const k = Math.max(1, (d.box.max[0] - d.box.min[0]) / rw, (d.box.max[1] - d.box.min[1]) / rh);
  const cx = (d.box.min[0] + d.box.max[0]) / 2, cy = (d.box.min[1] + d.box.max[1]) / 2;
  const svg = exportSvg(doc, pack, { typeset, scale: 1 / k, frame: { min: [cx - rw * k / 2, cy - rh * k / 2], max: [cx + rw * k / 2, cy + rh * k / 2] } });
  const w = +/width="([\d.]+)cm"/.exec(svg)[1], h = +/height="([\d.]+)cm"/.exec(svg)[1];
  assert(Math.abs(w - rw * 0.5) < 0.01 && Math.abs(h - rh * 0.5) < 0.01, `${w} x ${h}`);
});

Deno.test("a sent timing diagram is fitted into the timing part of the slide frame", async () => {
  const { timingGroup } = await import("../src/export.js");
  const g = timingGroup({ svg: '<svg width="100" height="50"><path d="M0 0"/></svg>', w: 100, h: 50 }, { min: [0, 0], max: [40, 10] });
  assert(g.includes("<path") && /translate\(/.test(g) && !g.includes("<svg"));
  assertEquals(timingGroup({ svg: "nope", w: 1, h: 1 }, { min: [0, 0], max: [1, 1] }), null);
});

Deno.test("frames fill from timing signals: a net label, a port and an element name each find their targets", async () => {
  const { framesFromSignals, setWireLabels } = await import("../src/levelframes.js");
  const { deriveNets } = await import("../src/doc.js");
  let doc = base();
  const w = doc.wires[0].id;
  doc = setWireLabels(doc, [w], "CLK");
  const port = doc.ports[0].id;
  const r = framesFromSignals(doc, deriveNets(doc, pack), [{ name: "CLK", levels: ["0", "1", null] }, { name: port, levels: ["1", "1", "X"] }, { name: "nothing_here", levels: ["0"] }]);
  assertEquals(r.steps, 3);
  assertEquals(r.unmatched, ["nothing_here"]);
  const f = framesOf(r.doc);
  assertEquals(f.map((x) => x.name), ["Cycle 0", "Step 1", "Step 2", "Step 3"]);
  assertEquals(f[0].levels[w], undefined);
  assertEquals(f[2].levels[w], "1");
  assert(Object.keys(f[3].levels).length > 0 && f[3].levels[w] === undefined || f[3].levels[w] === "X");
});

Deno.test("a timing signal drives every ordinary wire segment on its labelled net", async () => {
  const { addWire, deriveNets, newDoc } = await import("../src/doc.js");
  const { framesFromSignals, setWireLabels } = await import("../src/levelframes.js");
  let doc = addWire(newDoc(), pack, P([0, 0]), P([10, 0])).doc;
  doc = addWire(doc, pack, P([10, 0]), P([20, 0])).doc;
  doc = setWireLabels(doc, ["w1"], "CLK");
  const result = framesFromSignals(doc, deriveNets(doc, pack), [{ name: "CLK", levels: ["0", "1"] }], pack);
  assertEquals(result.matched, ["CLK"]);
  assertEquals(framesOf(result.doc).map((f) => [f.levels.w1, f.levels.w2]), [[undefined, undefined], ["0", "0"], ["1", "1"]]);
});

Deno.test("a timing signal drives disconnected wires with the same net label", async () => {
  const { addWire, deriveNets, newDoc } = await import("../src/doc.js");
  const { framesFromSignals, setWireLabels } = await import("../src/levelframes.js");
  let doc = addWire(newDoc(), pack, P([0, 0]), P([10, 0])).doc;
  doc = addWire(doc, pack, P([20, 0]), P([30, 0])).doc;
  doc = setWireLabels(doc, ["w1", "w2"], "READY");
  const result = framesFromSignals(doc, deriveNets(doc, pack), [{ name: "READY", levels: ["0", "1"] }], pack);
  assertEquals(result.matched, ["READY"]);
  assertEquals(framesOf(result.doc).map((f) => [f.levels.w1, f.levels.w2]), [[undefined, undefined], ["0", "0"], ["1", "1"]]);
});
