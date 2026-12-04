// M2.1: the layout geometry moved to tools/shared/src/slide-layout.js without a change. The golden file was written by the
// code as it stood in figure-editor/src/slide.js before the move: for each of the 73 layouts in both formats, the content
// area, the regions and the `layoutThumb` text.

import { contentArea, FORMATS, fmt, layoutThumb, LAYOUTS, MODULE_CM, slideSize, withLayout } from "../src/slide-layout.js";
import * as slide from "../../figure-editor/src/slide.js";
import * as frame from "../../figure-editor/src/frame.js";
import * as geometry from "../../schematic-editor/src/geometry.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const same = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} differs`);
const golden = JSON.parse(await Deno.readTextFile(new URL("./golden/slide-layouts.json", import.meta.url)));
const roles = { ink: "#111", accent: "#222", flow: "#333", high: "#444", muted: "#555" };

Deno.test("73 layouts in 2 formats equal the golden regions, areas, names and thumbnails", () => {
  assert(Object.keys(LAYOUTS).length === 73, `73 layouts, got ${Object.keys(LAYOUTS).length}`);
  assert(Object.keys(golden).length === 146, "146 golden entries");
  for (const format of ["16:9", "4:3"]) {
    for (const id of Object.keys(LAYOUTS)) {
      const s = { format, headerCm: 3, footerCm: 1, splits: {} }, g = golden[`${format} ${id}`];
      assert(g, `golden for ${format} ${id}`);
      same(contentArea(s), g.area, `${format} ${id} area`);
      same(slideSize(format), g.size, `${format} ${id} size`);
      same(withLayout(s, id).regions, g.regions, `${format} ${id} regions`);
      assert(LAYOUTS[id].name === g.name, `${format} ${id} name`);
      assert(layoutThumb(id, s, roles) === g.thumb, `${format} ${id} thumbnail`);
    }
  }
});

Deno.test("the figure editor re-exports the shared geometry (one set of layouts), and the repeated constants agree", () => {
  for (const k of ["LAYOUTS", "FORMATS", "layoutThumb", "withLayout", "contentArea", "slideSize", "cleanSlide", "withSlide", "MIX_KINDS"]) assert(slide[k] === { LAYOUTS, FORMATS, layoutThumb, withLayout, contentArea, slideSize, cleanSlide: slide.cleanSlide, withSlide: slide.withSlide, MIX_KINDS: slide.MIX_KINDS }[k], `slide.${k}`);
  assert(frame.FORMATS === FORMATS, "frame.js FORMATS is the shared one");
  assert(MODULE_CM === geometry.MODULE_CM, "module size equals the Schematic Editor's");
  for (const v of [0, -0, 1.5, 1 / 3, 12.000004, -2.25, 67.7339999]) assert(fmt(v) === geometry.fmt(v), `fmt(${v})`);
});
