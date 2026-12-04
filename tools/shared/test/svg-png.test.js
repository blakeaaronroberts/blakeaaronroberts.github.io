// M2.1: the PNG sizes (the pure part of svg-png.js) and a run with a fake canvas.

import { pngOf, pngOfPx, pngSize, pngSizePx } from "../src/svg-png.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const svg = (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}cm" height="${h}cm"></svg>`;

Deno.test("sizes: 300 dpi from cm, capped at 16000 px on the long side, px SVGs scaled by 300/96", () => {
  const a = pngSize(svg(33.867, 19.05));
  assert(a.w === Math.round(33.867 / 2.54 * 300) && a.h === Math.round(19.05 / 2.54 * 300), `${a.w} x ${a.h}`);
  const big = pngSize(svg(200, 100));
  assert(big.w === 16000 && big.h === 8000, `${big.w} x ${big.h}`);
  const p = pngSizePx('<svg width="96" height="48"></svg>');
  assert(p.w === 300 && p.h === 150, `${p.w} x ${p.h}`);
});

Deno.test("pngOf draws at that size on a canvas it is given and returns the blob", async () => {
  const seen = {};
  const env = {
    Image: class { set src(v) { seen.src = v; } async decode() {} },
    document: { createElement: () => ({ getContext: () => ({ drawImage: (_i, x, y, w, h) => { seen.draw = [x, y, w, h]; } }), toBlob(cb, type) { cb({ type, w: this.width, h: this.height }); } }) },
  };
  const blob = await pngOf(svg(2.54, 1.27), env);
  assert(blob.type === "image/png" && blob.w === 300 && blob.h === 150, JSON.stringify(blob));
  assert(seen.draw.join() === "0,0,300,150" && seen.src.startsWith("data:image/svg+xml"), "drawn");
  const b2 = await pngOfPx('<svg width="96" height="96"></svg>', undefined, env);
  assert(b2.w === 300, "px version");
});
