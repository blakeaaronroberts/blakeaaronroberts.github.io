// RAIL1, BUG53: the side pane is docked (left or right); only the rail floats. Pure state.
import { DOCK_NAMES, FLOAT_ICONS, SIDES, dockWidth, normalizeFloat, sheetRect } from "../src/editor/shell/float.js";
import * as float from "../src/editor/shell/float.js";
import { normalizeRail } from "../src/editor/shell/rail.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

Deno.test("BUG53: normalizeFloat docks left by default and drops anything unknown, rect and lock included", () => {
  eq(normalizeFloat(undefined), { slide: true, dock: "left" });
  eq(normalizeFloat({ slide: 1, dock: "middle", rect: { x: "a" } }), { slide: true, dock: "left" });
  eq(normalizeFloat({ slide: true, dock: "right", locked: true, rect: { x: 5, y: 6, w: 10, h: 10 } }), { slide: true, dock: "right" });
  eq(normalizeFloat({ dock: "top" }).dock, "left", "old top dock");
  eq(normalizeFloat({ dock: null }).dock, "left", "old floating pane docks left");
});
Deno.test("BUG53: the floating-pane helpers are gone", () => {
  for (const k of ["moveRect", "resizeRect", "snapSide", "keyAction", "defaultRect", "clampRect", "dockRect", "PANE_MIN", "TILE_W", "DOCK_EDGE", "STEP"]) assert(!(k in float), k);
  eq(SIDES, ["left", "right"]); eq(Object.keys(DOCK_NAMES), ["left", "right"]);
  assert(!("move" in FLOAT_ICONS) && !("resize" in FLOAT_ICONS), "no move or resize icon");
});
Deno.test("the rail options carry the float layout", () => {
  eq(normalizeRail({ float: { slide: true, dock: "right" } }).float.dock, "right");
  eq(normalizeRail({}).float.slide, true);   // DOCK2: the rail is shown by default; first-open panes are none
  eq(normalizeRail({}, { slide: true }).float.slide, true);
});
Deno.test("the docked pane is 288 px wide (fits the width); phone sheet fills", () => {
  eq(dockWidth(1000), 288); eq(dockWidth(200), 200);
  eq(sheetRect({ w: 375, h: 700 }), { x: 0, y: 0, w: 375, h: 700 });
});

// RAIL1b: the layout lives in its own saved part, not in the options.
import { layoutText, loadLayout, railForOptions } from "../src/editor/shell/rail.js";
Deno.test("RAIL1b: the layout leaves the options and comes back from its own text", () => {
  const rail = normalizeRail({ float: { slide: true, dock: "right" } });
  assert(!("float" in railForOptions(rail)), "options carry no float");
  const back = loadLayout(layoutText(rail.float), null);
  eq(back, rail.float, "positions, sizes, docks, locks round-trip");
});
Deno.test("RAIL1b: no layout part opens with the old options value, else defaults", () => {
  eq(loadLayout(null, { slide: true, dock: "left" }).dock, "left");
  eq(loadLayout(null, undefined), normalizeFloat(undefined));
  eq(loadLayout('{"slide":true,"dock":"right","locked":true,"rect":{"x":4,"y":8,"w":300,"h":220}}', undefined), { slide: true, dock: "right" }, "old layout text opens");
  eq(loadLayout("not json", undefined), normalizeFloat(undefined));
});

Deno.test("SHELL4: unset slide takes the tool's default (open unless a tool opts out); old top/bottom dock resets the rect; a pane's own icon is drawn", async () => {
  const { normalizeFloat } = await import("../src/editor/shell/float.js");
  const { railPanes } = await import("../src/editor/shell/rail.js");
  if (normalizeFloat({}).slide !== true || normalizeFloat({}, { slide: false }).slide !== false) throw new Error("slide default");
  if (normalizeFloat({ slide: false }).slide !== false || normalizeFloat({ slide: true }).slide !== true) throw new Error("saved wins");
  const f = normalizeFloat({ dock: "top", rect: { x: 0, y: 0, w: 1280, h: 200 } });
  if (f.dock !== "left") throw new Error("top dock resets to left");
  const p = railPanes([{ key: "a", title: "A", views: ["x"], icon: "<path/>" }], "x");
  if (p[0].icon !== "<path/>") throw new Error("icon kept");
});
Deno.test("DOCK1: stored pinned, collapsed, locked and rect fields are dropped on load", () => {
  eq(normalizeFloat({ slide: true, dock: "right", pinned: false, collapsed: true, locked: true, rect: { x: 1, y: 2, w: 3, h: 4 } }), { slide: true, dock: "right" });
  eq(loadLayout('{"pinned":false,"collapsed":true}', undefined), { slide: true, dock: "left" });
});
Deno.test("DOCK1: the shell has no pin control, collapse button, move, lock or resize", async () => {
  const src = await Deno.readTextFile(new URL("../src/editor/shell/panes.js", import.meta.url));
  for (const k of ['data-fly="pin"', "togglePin", "collapsesOnAway", "paneUnpin", "paneCollapse", 'data-fly="lock"', 'data-fly="move"']) assert(!src.includes(k), k);
  const rail = await Deno.readTextFile(new URL("../src/editor/shell/rail.js", import.meta.url));
  assert(!rail.includes("resizeKey"), "no resize keys");
});
