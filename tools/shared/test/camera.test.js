// The shared camera (EC1.3), with a fake <svg>: a client rect and an identity-ish screen matrix. No browser.
import { createCamera, MAX_SCALE, MIN_SCALE } from "../src/editor/camera.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const near = (a, b, m = "") => assert(Math.abs(a - b) < 1e-9, `${m} expected ${b}, got ${a}`);

/** A fake svg 800x600 at (100, 50). Its screen-to-svg map is read from the viewBox the camera wrote. */
function fake(w = 800, h = 600) {
  const attrs = {};
  const rect = { left: 100, top: 50, width: w, height: h, right: 100 + w, bottom: 50 + h };
  const svg = {
    getBoundingClientRect: () => rect,
    setAttribute: (k, v) => { attrs[k] = v; },
    createSVGPoint: () => ({ x: 0, y: 0, matrixTransform(m) { return m.apply(this); } }),
    getScreenCTM: () => {
      const [x, y, vw, vh] = attrs.viewBox.split(" ").map(Number);
      return { inverse: () => ({ apply: (p) => ({ x: x + (p.x - rect.left) * vw / rect.width, y: y + (p.y - rect.top) * vh / rect.height }) }) };
    },
    attrs,
  };
  return svg;
}

Deno.test("zoom clamps to 0.004 .. 1 units per pixel", () => {
  const c = createCamera(fake());
  c.zoomAt(1e-6); near(c.cam.scale, MIN_SCALE, "in");
  c.zoomAt(1e9); near(c.cam.scale, MAX_SCALE, "out");
  near(MIN_SCALE, 0.004); near(MAX_SCALE, 1);
});

Deno.test("zoomAt keeps the point under the cursor fixed", () => {
  const svg = fake(), c = createCamera(svg);
  c.applyCamera();
  const evt = { clientX: 300, clientY: 400 };
  const before = c.toWorld(evt);
  c.zoomAt(1 / 1.15, evt); c.zoomAt(1 / 1.15, evt); c.zoomAt(1.15, evt);
  const after = c.toWorld(evt);
  near(after[0], before[0], "x"); near(after[1], before[1], "y");
  assert(c.cam.scale < 0.05, "zoomed in");
});

Deno.test("zoomAt without an event zooms about the centre", () => {
  const c = createCamera(fake()); c.cam.cx = 3; c.cam.cy = -2;
  c.zoomAt(2); near(c.cam.cx, 3); near(c.cam.cy, -2); near(c.cam.scale, 0.1);
});

Deno.test("panBy moves the centre against the drag, in world units", () => {
  const c = createCamera(fake());
  c.panBy(20, -10);
  near(c.cam.cx, -1); near(c.cam.cy, 0.5);
});

Deno.test("applyCamera writes the viewBox and calls onApply", () => {
  const svg = fake(); let got = null;
  const c = createCamera(svg, { onApply: (b, cam) => { got = { b, cam }; } });
  c.applyCamera();
  assert(svg.attrs.viewBox === "-20 -15 40 30", svg.attrs.viewBox);
  assert(got.b.w === 40 && got.cam === c.cam);
});

Deno.test("fit without cover: the box plus margin fills the limiting axis, centred", () => {
  const c = createCamera(fake());
  c.fit({ min: [0, 0], max: [76, 20] });          // (76+4)/800 = 0.1 wide, (20+4)/600 = 0.04 tall
  near(c.cam.scale, 0.1); near(c.cam.cx, 38); near(c.cam.cy, 10);
  assert(c.isFitted());
  c.panBy(1, 0); assert(!c.isFitted());
});

Deno.test("fit with a cover on the left fits into what it leaves clear", () => {
  const c = createCamera(fake());
  const cover = { getBoundingClientRect: () => ({ left: 100, right: 300, width: 200 }) };   // covers 200 px of 800
  c.fit({ min: [0, 0], max: [56, 20] }, { cover });                                         // 60 / 600 = 0.1
  near(c.cam.scale, 0.1);
  near(c.cam.cx, 28 - 100 * 0.1, "centre shifts right of the cover");
});

Deno.test("fit with a cover on the right, and one too wide to honour", () => {
  const c = createCamera(fake());
  c.fit({ min: [0, 0], max: [56, 20] }, { cover: () => ({ left: 700, right: 900, width: 200 }) });
  near(c.cam.scale, 0.1); near(c.cam.cx, 28 + 100 * 0.1);
  c.fit({ min: [0, 0], max: [56, 20] }, { cover: () => ({ left: 100, right: 800, width: 700 }) });
  near(c.cam.cx, 28, "ignored");
});

Deno.test("refit repeats the last fit, cover and all, after the canvas changes", () => {
  const svg = fake(), c = createCamera(svg);
  c.fit({ min: [0, 0], max: [76, 20] });
  const rect = svg.getBoundingClientRect(); rect.width = 400; rect.right = 500;
  assert(c.isFitted());
  c.refit(); near(c.cam.scale, 0.2);
});
