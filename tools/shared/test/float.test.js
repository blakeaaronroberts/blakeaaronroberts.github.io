// RAIL1: floating panes, pure state.
import { PANE_MIN, clampRect, defaultRect, dockRect, keyAction, moveRect, normalizeFloat, resizeRect, sheetRect, snapSide } from "../src/editor/shell/float.js";
import { normalizeRail } from "../src/editor/shell/rail.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const B = { w: 1000, h: 600 };

Deno.test("normalizeFloat drops anything unknown", () => {
  eq(normalizeFloat(undefined), { slide: false, dock: null, locked: false, rect: null });
  eq(normalizeFloat({ slide: 1, dock: "middle", rect: { x: "a" } }), { slide: false, dock: null, locked: false, rect: null });
  eq(normalizeFloat({ slide: true, dock: "left", locked: true, rect: { x: 5, y: 6, w: 10, h: 10 } }).rect, { x: 5, y: 6, w: PANE_MIN.w, h: PANE_MIN.h });
});
Deno.test("the rail options carry the float layout", () => {
  eq(normalizeRail({ float: { slide: true, dock: "right" } }).float.dock, "right");
  eq(normalizeRail({}).float.slide, false);
  eq(normalizeRail({}, { slide: true }).float.slide, true);
});
Deno.test("move stays inside bounds; a locked pane does not move or resize", () => {
  const r = { x: 10, y: 10, w: 300, h: 200 };
  eq(moveRect(r, -50, -50, B, false), { x: 0, y: 0, w: 300, h: 200 });
  eq(moveRect(r, 5000, 5000, B, false), { x: 700, y: 400, w: 300, h: 200 });
  eq(moveRect(r, 8, 8, B, true), r);
  eq(resizeRect(r, 8, 8, B, true), r);
});
Deno.test("resize keeps the minimum and the bounds", () => {
  const r = { x: 10, y: 10, w: 300, h: 200 };
  eq(resizeRect(r, -500, -500, B, false), { x: 10, y: 10, w: PANE_MIN.w, h: PANE_MIN.h });
  eq(resizeRect(r, 5000, 5000, B, false), { x: 10, y: 10, w: 990, h: 590 });
});
Deno.test("snap within 24 px of an edge, dock fills that side", () => {
  eq(snapSide({ x: 20, y: 100, w: 300, h: 200 }, B), "left");
  eq(snapSide({ x: 690, y: 100, w: 300, h: 200 }, B), "right");
  eq(snapSide({ x: 300, y: 10, w: 300, h: 200 }, B), null);
  eq(snapSide({ x: 300, y: 100, w: 300, h: 200 }, B), null);
  eq(dockRect("right", B), { x: 712, y: 0, w: 288, h: 600 });
  eq(dockRect("top", B), null);
  eq(dockRect("left", B).x, 0);
});
Deno.test("Alt+arrow moves 8 px, Alt+Shift+arrow resizes 8 px", () => {
  eq(keyAction({ altKey: true, key: "ArrowRight" }), { dx: 8, dy: 0, dw: 0, dh: 0 });
  eq(keyAction({ altKey: true, shiftKey: true, key: "ArrowDown" }), { dx: 0, dy: 0, dw: 0, dh: 8 });
  eq(keyAction({ altKey: false, key: "ArrowRight" }), null);
  eq(keyAction({ altKey: true, key: "a" }), null);
});
Deno.test("defaults and phone sheet", () => {
  const d = defaultRect(B); assert(d.w >= PANE_MIN.w && d.h >= PANE_MIN.h && d.x + d.w <= B.w);
  eq(sheetRect({ w: 375, h: 700 }), { x: 0, y: 0, w: 375, h: 700 });
  eq(clampRect({ x: -5, y: 900, w: 10, h: 10 }, B), { x: 0, y: 440, w: 96, h: 160 });
  eq(defaultRect(B).w, 288, "STAB1: default pane is dockRect width");
  eq(normalizeFloat({ rect: { x: 1, y: 2, w: 150, h: 200 } }).rect.w, 150, "a user resize is kept");
});

// RAIL1b: the layout lives in its own saved part, not in the options.
import { layoutText, loadLayout, railForOptions } from "../src/editor/shell/rail.js";
Deno.test("RAIL1b: the layout leaves the options and comes back from its own text", () => {
  const rail = normalizeRail({ float: { slide: true, dock: "left", locked: true, rect: { x: 5, y: 6, w: 300, h: 200 } } });
  assert(!("float" in railForOptions(rail)), "options carry no float");
  const back = loadLayout(layoutText(rail.float), null);
  eq(back, rail.float, "positions, sizes, docks, locks round-trip");
});
Deno.test("RAIL1b: no layout part opens with the old options value, else defaults", () => {
  eq(loadLayout(null, { slide: true, dock: "left" }).dock, "left");
  eq(loadLayout(null, undefined), normalizeFloat(undefined));
  eq(loadLayout("not json", undefined), normalizeFloat(undefined));
});

Deno.test("SHELL4: unset slide takes the tool's default (off unless chosen); old top/bottom dock resets the rect; a pane's own icon is drawn", async () => {
  const { normalizeFloat } = await import("../src/editor/shell/float.js");
  const { railPanes } = await import("../src/editor/shell/rail.js");
  if (normalizeFloat({}).slide !== false || normalizeFloat({}, { slide: true }).slide !== true) throw new Error("slide default");
  if (normalizeFloat({ slide: false }, { slide: true }).slide !== false || normalizeFloat({ slide: true }).slide !== true) throw new Error("saved wins");
  const f = normalizeFloat({ dock: "top", rect: { x: 0, y: 0, w: 1280, h: 200 } });
  if (f.dock !== null || f.rect !== null) throw new Error("top dock resets");
  if (normalizeFloat({ dock: "left", rect: { x: 1, y: 2, w: 300, h: 300 } }).rect.w !== 300) throw new Error("kept");
  const p = railPanes([{ key: "a", title: "A", views: ["x"], icon: "<path/>" }], "x");
  if (p[0].icon !== "<path/>") throw new Error("icon kept");
});
