// F19: the slide model, the 18 layouts, saving in the figure, and the slide and part exports.

import { contentArea, cleanSlide, defaultSlide, LAYOUTS, nudgeRegion, slideOf, slideSize, slideSvg, splitsOf, withLayout, withSlide, withSplit } from "../src/slide.js";
import { parse, serialize } from "../../schematic-editor/src/doc.js";
import { captureFrame } from "../../schematic-editor/src/levelframes.js";
import { buildClaChevron } from "../../schematic-editor/examples/cla-chevron.js";
import { drawTiming } from "../../timing/src/draw.js";
import { assert, assertClose, assertEquals, pack, typeset } from "../../schematic-editor/test/helpers.js";

const doc = () => buildClaChevron(pack);
const inside = (r, a) => r.x >= a.x && r.y >= a.y && r.x + r.w <= a.x + a.w && r.y + r.h <= a.y + a.h;
const root = (svg) => ({ w: +/width="([\d.]+)cm"/.exec(svg)[1], h: +/height="([\d.]+)cm"/.exec(svg)[1] });

Deno.test("sizes are PowerPoint's; the content area sits between the header and footer on whole modules", () => {
  assertClose(slideSize("16:9").w * 0.5, 33.867, 1e-9);
  const a = contentArea({ format: "16:9", headerCm: 3, footerCm: 1 });
  assertEquals([a.x, a.y], [1, 6]);
  assert(Number.isInteger(a.w) && Number.isInteger(a.h));
});

Deno.test("each layout fills both slide formats with regions on the grid, none overlapping", () => {
  assertEquals(Object.values(LAYOUTS).filter((l) => !l.mix).length, 18);   // and the W3 combinations (their own test below)
  for (const format of ["16:9", "4:3"]) {
    for (const id of Object.keys(LAYOUTS)) {
      const s = withLayout({ format, headerCm: 3, footerCm: 1 }, id), a = contentArea(s);
      for (const r of s.regions) {
        assert(inside(r, a), `${format} ${id}: ${r.id} inside the content area`);
        assert([r.x, r.y, r.w, r.h].every(Number.isInteger), `${format} ${id}: ${r.id} on the module grid`);
        assert(r.w >= 2 && r.h >= 2, `${format} ${id}: ${r.id} is large enough`);
      }
      for (const p of s.regions) for (const q of s.regions) if (p !== q) assert(p.x + p.w <= q.x || q.x + q.w <= p.x || p.y + p.h <= q.y || q.y + q.h <= p.y, `${format} ${id}: ${p.id} and ${q.id} overlap`);
    }
  }
});

Deno.test("the slide is saved in the figure and comes back; bad values are repaired", () => {
  const s = withLayout({ ...defaultSlide(), format: "4:3", headerCm: 2.5 }, "side");
  const text = serialize(withSlide(doc(), s), pack);
  assertEquals(slideOf(parse(text).doc), cleanSlide(s));
  const bad = cleanSlide({ format: "1:1", headerCm: -4, regions: [{ kind: "nope" }, { kind: "text", x: 999, y: -5, w: 1, h: 1 }] });
  assertEquals(bad.format, "16:9");
  assertEquals(bad.headerCm, 0);
  assertEquals(bad.regions.length, 1);
  assert(bad.regions[0].w >= 2 && bad.regions[0].x + bad.regions[0].w <= Math.floor(slideSize("16:9").w));
  const moved = nudgeRegion(s, s.regions[0].id, { dx: 2, dw: -3 });
  assertEquals([moved.regions[0].x - s.regions[0].x, moved.regions[0].w - s.regions[0].w], [2, -3]);
});

Deno.test("whole slide: slide size, no text placeholders or header in the file; strokes keep their drawn width", () => {
  const s = withLayout(defaultSlide(), "caption");
  const svg = slideSvg(doc(), pack, s, { typeset });
  assertEquals(root(svg), { w: 33.867, h: 19.05 });
  assert(!/fill-opacity="0.08"|stroke-dasharray="0.3/.test(svg), "no placeholder");
  const lw = pack.theme.line.width_module;
  const scale = +/scale\(([\d.]+)\)/.exec(svg)[1];
  const widths = [...svg.matchAll(/stroke-width="([\d.]+)"/g)].map((m) => +m[1] * scale);
  assert(widths.some((x) => Math.abs(x - lw) < 1e-3), `a wire is ${lw} module wide on the slide (scale ${scale})`);
});

Deno.test("a part exports at exactly its slot size; a timing part is laid out at that size", () => {
  const s = withLayout(defaultSlide(), "over");
  const [sch, tim] = s.regions;
  assertEquals(root(slideSvg(doc(), pack, s, { typeset, only: sch.id })), { w: sch.w * 0.5, h: sch.h * 0.5 });
  const t = slideSvg(doc(), pack, s, { only: tim.id, timing: { source: { signal: [{ name: "clk", wave: "p..." }] } } });
  assertEquals(root(t), { w: tim.w * 0.5, h: tim.h * 0.5 });
  assert(t.includes(">clk</text>"));
});

Deno.test("the slide timing region keeps the viewer's text and line settings and TeX names", () => {
  const s = withLayout(defaultSlide(), "over"), timingRegion = s.regions.find((r) => r.kind === "timing");
  const name = "$Q_0$", edgeLabel = "$t_{pd}$";
  const parsed = { ok: true, left: 0, width: 0.9, height: 0.7, depth: 0.2, nodes: [{ tag: "path", attrs: [["d", "M0 0L1 1"], ["fill", "currentColor"]], children: [] }] };
  const labels = new Map([[name, parsed], [edgeLabel, parsed]]);
  const svg = slideSvg(doc(), pack, s, { typeset, only: timingRegion.id, timing: {
    source: { signal: [{ name, wave: "01", node: "a." }, { name: "D", wave: "01", node: ".b" }], edge: [`a->b ${edgeLabel}`] },
    fontSize: 18, signalNameSize: 18, arrowLabelSize: 15, lineWidth: 2.4, nameTypeset: labels, edgeLabelTypeset: labels,
  } });
  assert(svg.includes('class="td-name-math"') && svg.includes('class="td-edge-label-math"') && svg.includes('font-size="18"') && svg.includes('stroke-width="2.4"'));
});

Deno.test("slide timing uses the beta default sizes, line width and dotted accent arrows", () => {
  const s = withLayout(defaultSlide(), "over"), region = s.regions.find((r) => r.kind === "timing");
  const source = { signal: [{ name: "A", wave: "01", node: ".a" }, { name: "B", wave: "01", node: ".b" }], edge: ["a->b delay"] };
  const svg = slideSvg(doc(), pack, s, { only: region.id, timing: { source } });
  assert(/font-size="32"[^>]*>A<\/text>/.test(svg) && /font-size="30"[^>]*>delay<\/text>/.test(svg), "default label sizes reach the slide");
  assert(svg.includes('stroke-width="2"') && svg.includes(`stroke="${pack.theme.roles.accent}" stroke-width="3" stroke-dasharray="6 6"`), "default lines and arrows reach the slide");
  const headLength = (markup) => {
    const m = new RegExp(`<path d="M ([\\d.]+) ([\\d.]+) L ([\\d.]+) ([\\d.]+) L [\\d.]+ [\\d.]+ Z" fill="${pack.theme.roles.accent}"`).exec(markup);
    assert(m, "slide arrowhead exists");
    return Math.abs(Number(m[2]) - Number(m[4]));
  };
  assertEquals(headLength(svg), 16);
  const larger = slideSvg(doc(), pack, s, { only: region.id, timing: { source: { ...source, config: { arrowHeadSize: 32, edgeLineWidth: 1.25 } } } });
  assertEquals(headLength(larger), 32);
  assert(larger.includes(`stroke="${pack.theme.roles.accent}" stroke-width="1.25"`), "saved arrow line width is preserved");
});

Deno.test("slide timing aligns arrows and grid with centered transitions", () => {
  const s = withLayout(defaultSlide(), "over"), timingRegion = s.regions.find((r) => r.kind === "timing");
  const svg = slideSvg(doc(), pack, s, { only: timingRegion.id, timing: { source: {
    signal: [{ name: "A", wave: "01", node: ".a" }, { name: "B", wave: "0h", node: ".b" }],
    edge: ["a->b"], head: { tick: 0 }, config: { edgeLineColour: "#123456" },
  } } });
  const edge = /<path d="M ([\d.]+) [\d.]+ L ([\d.]+) [\d.]+" fill="none" stroke="#123456"/.exec(svg);
  assert(edge && edge[1] === edge[2], "simultaneous transitions have a vertical arrow");
  assert(svg.includes(`<line x1="${edge[1]}"`) && svg.includes(`x2="${edge[1]}"`), "the grid shares the transition center");
});

Deno.test("slide timing keeps independent large label sizes and fits the region", () => {
  const s = withLayout(defaultSlide(), "over"), region = s.regions.find((r) => r.kind === "timing");
  const source = { signal: [{ name: "A", wave: "01", node: ".a" }, { name: "B", wave: "01", node: ".b" }], edge: ["a->b delay"] };
  const svg = slideSvg(doc(), pack, s, { only: region.id, timing: {
    source, fontSize: 18, signalNameSize: 40, arrowLabelSize: 64,
  } });
  assert(/font-size="40"[^>]*>A<\/text>/.test(svg) && /font-size="64"[^>]*>delay<\/text>/.test(svg), "slide retains both label sizes");
  const transform = /<g transform="translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)">/.exec(svg);
  assert(transform, "timing region has a transform");
  const pxPerModule = (0.5 / 2.54) * 96;
  const drawing = drawTiming(source, { width: region.w * pxPerModule, height: region.h * pxPerModule, fontSize: 18, signalNameSize: 40, arrowLabelSize: 64, fitText: true, centerTransitions: true });
  const [x, y, scale] = transform.slice(1).map(Number);
  assert(scale < 1 / pxPerModule, "oversized text is scaled to fit");
  assert(x >= region.x - 0.001 && y >= region.y - 0.001 && x + drawing.geometry.width * scale <= region.x + region.w + 0.01 && y + drawing.geometry.height * scale <= region.y + region.h + 0.01, "the entire timing drawing fits inside the region");
});

Deno.test("slide timing diagrams keep all lanes and steps, in two regions, with no clipPath or pattern (plain vector shapes, F28)", () => {
  const base = defaultSlide(), region = base.regions.find((r) => r.kind === "timing");
  const s = { ...base, regions: [region, { ...region, id: "another", x: region.x + 1 }] };
  const source = { signal: Array.from({ length: 20 }, (_, i) => ({ name: `S${i}`, wave: "0x".repeat(40) })), head: { tick: 0 } };
  const svg = slideSvg(doc(), pack, s, { timing: { source } });
  assert(svg.includes("<svg") && (svg.match(/S19/g) ?? []).length >= 2, "both regions draw every lane");
  for (const token of ["<clipPath", "<pattern", "clip-path", "url(#hatch", "url(#plot"]) assert(!svg.includes(token), `${token} is in the slide`);
});

Deno.test("a 2 by 2 grid draws each frame's own levels", () => {
  let d = doc();
  for (const n of ["a", "b", "c", "d"]) d = captureFrame(d, n);
  const svg = slideSvg(d, pack, withLayout(defaultSlide(), "grid"), { typeset });
  assertEquals((svg.match(/<g fill="none" stroke=/g) ?? []).length, 4);   // one wire group per drawn schematic
});

Deno.test("timing across the bottom, text and schematic splitting the top, in either order", () => {
  for (const [id, left] of [["textover", "text"], ["schemover", "schematic"]]) {
    const s = withLayout(defaultSlide(), id), [l, r, t] = s.regions, a = contentArea(s);
    assertEquals([l.kind, r.kind, t.kind], [left, left === "text" ? "schematic" : "text", "timing"]);
    assertEquals([t.x, t.w], [a.x, a.w]);            // the diagram spans the whole width
    assert(l.y + l.h < t.y && r.y + r.h < t.y, "the top parts sit above the diagram");
    assert(l.x + l.w < r.x, "text and schematic side by side");
  }
});

Deno.test("every layout has default dividers; they are editable, kept in range, saved, and reset with the layout", () => {
  for (const [id, L] of Object.entries(LAYOUTS)) assertEquals(Object.keys(splitsOf({ layout: id }, id)).sort().join(), [...L.uses].sort().join(), id);
  const s = withLayout(defaultSlide(), "textover");
  assertEquals(splitsOf(s), { h: 62, v: 40 });
  const moved = withSplit(s, "h", 50), t = moved.regions[2];
  assert(t.y < s.regions[2].y && t.h > s.regions[2].h, "a smaller top part gives the diagram more height");
  assertEquals(splitsOf(withSplit(s, "v", 5)).v, 20);   // kept inside its range
  assertEquals(splitsOf(slideOf(parse(serialize(withSlide(doc(), moved), pack)).doc)).h, 50);
  assertEquals(splitsOf(withLayout(moved, "textover", { reset: true })).h, 62);
  assertEquals(splitsOf(withLayout(moved, "textover")).h, 50);   // changing the header keeps the dividers
});

Deno.test("a schematic fitted into a slide region keeps its joints and dots in proportion to its lines (Blake, 2026-11-29)", async () => {
  const doc = parse(await Deno.readTextFile(new URL("../../schematic-editor/examples/full-adder.json", import.meta.url))).doc;
  for (const [format, layout] of [["16:9", "schematicOnly"], ["4:3", "grid"]]) {   // one region larger than the figure, four smaller
    const s = withLayout({ ...defaultSlide(), format }, layout);
    const svg = slideSvg(doc, pack, s, { typeset, only: "r1" });
    const lw = pack.theme.line.width_module, frac = pack.theme.line.straight_joint_frac, dot = pack.theme.junction.radius_module;
    {
      const m = /scale\(([\d.]+)\)">/.exec(svg), k = +m[1], body = svg.slice(m.index);
      const sw = +/<g fill="none" stroke="[^"]*" stroke-width="([\d.]+)"/.exec(body)[1];
      assertClose(sw * k, lw, 1e-3, `${layout}: the wires keep their drawn width`);
      const circles = /<g fill="[^"]*" stroke="none">((?:\s*<circle [^>]*\/>)+)/.exec(body)?.[1] ?? "";
      const radii = [...circles.matchAll(/ r="([\d.]+)"/g)].map((m) => +m[1] * k);
      assert(radii.length > 0, `${layout}: joints drawn`);
      for (const r of radii) assert([lw / 2, (lw / 2) * frac, dot].some((x) => Math.abs(r - x) < 2e-3), `${layout}: a joint or dot of ${r} modules on a ${lw} line`);
    }
  }
});

Deno.test("W3 slides: every combination of circuit, timing, truth table and K-map, in every arrangement, fills the content area", async () => {
  const { MIX_KINDS, mixArrangements, mixId, mixOf } = await import("../src/slide.js");
  let n = 0;
  for (let mask = 1; mask < 16; mask++) {
    const kinds = MIX_KINDS.filter((_, i) => mask & (1 << i));
    for (const [arr] of mixArrangements(kinds)) {
      const id = mixId(kinds, arr), L = LAYOUTS[id];
      assert(L, `layout ${id}`);
      assertEquals(mixOf(id).kinds, kinds);
      const s = withLayout(defaultSlide(), id), a = contentArea(s);
      assertEquals(s.regions.map((r) => r.kind).sort(), [...kinds].sort(), id);
      for (const r of s.regions) assert(r.x >= a.x && r.y >= a.y && r.x + r.w <= a.x + a.w && r.y + r.h <= a.y + a.h && r.w >= 2 && r.h >= 2, `${id}: ${JSON.stringify(r)} inside ${JSON.stringify(a)}`);
      for (const [i, p] of s.regions.entries()) for (const q of s.regions.slice(i + 1)) assert(p.x + p.w <= q.x || q.x + q.w <= p.x || p.y + p.h <= q.y || q.y + q.h <= p.y, `${id}: ${p.id} and ${q.id} overlap`);
      if (arr.startsWith("large-")) { const big = s.regions.find((r) => r.kind === arr.slice(6)); assert(s.regions.every((r) => r.w * r.h <= big.w * big.h), `${id}: the large pane is the largest`); }
      n++;
    }
  }
  assert(n >= 15, `${n} layouts`);
});

Deno.test("W3 slides: the table columns and K-map outputs are saved with the slide", () => {
  const s = cleanSlide({ ...withLayout(defaultSlide(), "mix-truth+kmap-side"), tableOutputs: ["s"], kmapOutputs: ["c_out", "bad name!"] });
  assertEquals([s.tableOutputs, s.kmapOutputs], [["s"], ["c_out"]]);
  assertEquals(cleanSlide(withLayout(defaultSlide(), "over")).tableOutputs, undefined);
});

Deno.test("W3 slides: a truth table and K-maps are drawn into their regions, marked at the frame's row", async () => {
  const { truthTableSvg, kmapSvg } = await import("../../shared/src/logic/figures.js");
  const { kmap } = await import("../../shared/src/logic/model/logic/kmap.mjs");
  const doc = parse(await Deno.readTextFile(new URL("../../schematic-editor/examples/full-adder.json", import.meta.url))).doc;
  const rows = [["0", "0", "0"], ["0", "1", "0"], ["1", "0", "0"], ["1", "1", "1"]];
  const logic = {
    truth: truthTableSvg({ inputs: [{ tex: "A" }, { tex: "B" }], outputs: [{ tex: "Y" }], rows, highlight: 3 }),
    kmaps: [{ output: "y", svg: kmapSvg({ map: kmap(["A", "B"], "0001"), varTex: (x) => x, nameTex: "Y", highlight: 3 }) }],
  };
  const s = withLayout(defaultSlide(), "mix-truth+kmap-side");
  const svg = slideSvg(doc, pack, s, { typeset, logic });
  assertEquals((svg.match(/fill-opacity="0.18"/g) ?? []).length, 2, "one marked row, one marked cell");
  assert(!/width="100%"/.test(svg), "no figure background spills over the slide");
  const only = slideSvg(doc, pack, s, { typeset, logic, only: "r2" });
  assertEquals((only.match(/fill-opacity="0.18"/g) ?? []).length, 1, "the K-map region alone");
});
