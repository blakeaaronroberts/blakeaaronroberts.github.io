// TM1: image size, label sizes and grid lines are optional config settings that the drawing (and so every export) follows.
import { drawTiming, naturalSize } from "../src/draw.js";
import { dataSizeOf, imageScaleOf, resetTimingLook, setDataSize, setGrid, setImageScale, setTickSize, tickSizeOf, gridOf } from "../src/model.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const V = () => ({ signal: [{ name: "B", wave: "=.=.", data: ["ABCD", "E"] }], head: { tick: 0 }, foot: { tock: 1, text: "t" } });

Deno.test("settings are optional, removable, kept by a load and cleared by Reset look", () => {
  let v = setGrid(setImageScale(setDataSize(setTickSize(V(), 20), 18), 1.5), true);
  assert(tickSizeOf(v) === 20 && dataSizeOf(v) === 18 && imageScaleOf(v) === 1.5 && gridOf(v));
  const kept = resetTimingLook({ ...v, config: { ...v.config, lineWidth: 3 } }, { keepSizes: true });
  assert(tickSizeOf(kept) === 20 && imageScaleOf(kept) === 1.5 && gridOf(kept) && kept.config.lineWidth === undefined);
  assert(resetTimingLook(v).config === undefined);
  v = setGrid(setImageScale(setDataSize(setTickSize(v, ""), ""), 1), false);
  assert(JSON.stringify(v.config) === "{}");
  assert(imageScaleOf(setImageScale(V(), 99)) === 4);
});

Deno.test("image size scales the SVG's width and height, not its layout", () => {
  const a = drawTiming(V()), b = drawTiming(V(), { scale: 2 });
  assert(b.svg.includes(`width="${a.geometry.width * 2}" height="${a.geometry.height * 2}" viewBox="0 0 ${a.geometry.width} ${a.geometry.height}"`));
  assert(b.geometry.width === a.geometry.width);
});

Deno.test("tick and data label sizes apply, and large ones stay inside the image", () => {
  const v = { ...V(), config: { tickSize: 48, dataSize: 40 } }, r = drawTiming(v, { fitText: true });
  const texts = [...r.svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*font-size="([\d.]+)"[^>]*>([^<]*)</g)].map((m) => ({ x: +m[1], y: +m[2], size: +m[3], s: m[4] }));
  assert(texts.find((t) => t.s === "ABCD").size === 40 && texts.find((t) => t.s === "0").size === 48);
  for (const t of texts) {
    assert(t.y - t.size * 0.75 >= 0 && t.y <= r.geometry.height, `${t.s} is clipped vertically`);
    assert(t.x - t.s.length * t.size * 0.25 >= 0 && t.x + t.s.length * t.size * 0.25 <= r.geometry.width, `${t.s} is clipped sideways`);
  }
  assert(r.geometry.stepW >= 4 * 40 * 0.6, "room for the data label");
  assert(naturalSize(v, 1, { fitText: true }).h > naturalSize(V(), 1, { fitText: true }).h);
});

Deno.test("grid: one line at each tick, with or without tick numbers; off by default", () => {
  const lines = (v) => [...drawTiming(v).svg.matchAll(/<line class="td-gridline" x1="([\d.]+)"/g)];
  assert(lines(V()).length === 0);
  const v = { signal: [{ name: "A", wave: "01.." }], config: { grid: true } };
  assert(lines(v).length === 5);
});
