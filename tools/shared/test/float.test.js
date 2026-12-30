// RAIL1, BUG53: the side pane is docked (left or right); only the rail floats. Pure state.
import { DOCK_MIN_W, DOCK_NAMES, FLOAT_ICONS, SIDES, dockWidth, normalizeFloat, resizedWidth, sheetRect } from "../src/editor/shell/float.js";
import * as float from "../src/editor/shell/float.js";
import { normalizeRail } from "../src/editor/shell/rail.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

Deno.test("BUG53: normalizeFloat docks right by default and drops anything unknown, rect and lock included", () => {
  eq(normalizeFloat(undefined), { slide: true, dock: "right" });
  eq(normalizeFloat({ slide: 1, dock: "middle", rect: { x: "a" } }), { slide: true, dock: "right" });
  eq(normalizeFloat({ slide: true, dock: "right", locked: true, rect: { x: 5, y: 6, w: 10, h: 10 } }), { slide: true, dock: "right" });
  eq(normalizeFloat({ dock: "top" }).dock, "right", "old top dock");
  eq(normalizeFloat({ dock: null }).dock, "right", "old floating pane docks right");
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
Deno.test("the docked pane is 176 px wide (slightly wider than the icons; fits the width); phone sheet fills", () => {
  eq(dockWidth(1000), 176); eq(dockWidth(150), 150);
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
  if (f.dock !== "right") throw new Error("top dock resets to right");
  const p = railPanes([{ key: "a", title: "A", views: ["x"], icon: "<path/>" }], "x");
  if (p[0].icon !== "<path/>") throw new Error("icon kept");
});
Deno.test("DOCK1: stored pinned, collapsed, locked and rect fields are dropped on load", () => {
  eq(normalizeFloat({ slide: true, dock: "right", pinned: false, collapsed: true, locked: true, rect: { x: 1, y: 2, w: 3, h: 4 } }), { slide: true, dock: "right" });
  eq(loadLayout('{"pinned":false,"collapsed":true}', undefined), { slide: true, dock: "right" });
});
Deno.test("DOCK1: the shell has no pin control, collapse button, move, lock or resize", async () => {
  const src = await Deno.readTextFile(new URL("../src/editor/shell/panes.js", import.meta.url));
  for (const k of ['data-fly="pin"', "togglePin", "collapsesOnAway", "paneUnpin", "paneCollapse", 'data-fly="lock"', 'data-fly="move"']) assert(!src.includes(k), k);
  const rail = await Deno.readTextFile(new URL("../src/editor/shell/rail.js", import.meta.url));
  assert(!rail.includes("resizeKey"), "no resize keys");
});

// SHELLFIX2 5: the pure edge-drag width. Left dock: drag right widens. Right dock: drag left widens. Clamp: DOCK_MIN_W and 70% of the editor.
Deno.test("SHELLFIX2 5: resizedWidth, left dock: drag right widens, drag left narrows, no move keeps the width", () => {
  eq(DOCK_MIN_W, 120, "minimum");
  eq(resizedWidth(176, 0, "left", 1000), 176, "no move");
  eq(resizedWidth(176, 50, "left", 1000), 226, "widens");
  eq(resizedWidth(176, -40, "left", 1000), 136, "narrows");
  eq(resizedWidth(176, -500, "left", 1000), 120, "clamped to DOCK_MIN_W");
  eq(resizedWidth(176, 600, "left", 1000), 700, "clamped to 70% of 1000");
  eq(resizedWidth(176, 524, "left", 1000), 700, "exactly at the 70% cap");
  eq(resizedWidth(176, 523, "left", 1000), 699, "one px under the cap");
  eq(resizedWidth(176, 600, "left", 999), 699, "70% of 999 floors to 699");
});
Deno.test("SHELLFIX2 5: resizedWidth, right dock: drag left widens, drag right narrows, same clamps", () => {
  eq(resizedWidth(176, 0, "right", 1000), 176, "no move");
  eq(resizedWidth(176, -50, "right", 1000), 226, "widens");
  eq(resizedWidth(176, 40, "right", 1000), 136, "narrows");
  eq(resizedWidth(176, 500, "right", 1000), 120, "clamped to DOCK_MIN_W");
  eq(resizedWidth(176, -600, "right", 1000), 700, "clamped to 70% of 1000");
  eq(resizedWidth(288, -500, "right", 300), 210, "70% of a 300 px editor is 210, above the minimum");
});
Deno.test("SHELLFIX2 5: a tiny editor never sizes the pane under DOCK_MIN_W, either side", () => {
  eq(resizedWidth(200, 0, "left", 100), 120, "70% of 100 is 70; the minimum wins");
  eq(resizedWidth(200, 50, "right", 100), 120, "right dock, same floor");
  eq(resizedWidth(200, 0, "left", 0), 120, "an unmeasured editor (0 px) still gives the minimum");
});
Deno.test("SHELLFIX2 5: a saved width is kept from DOCK_MIN_W up and rounded; below it is dropped", () => {
  eq(normalizeFloat({ width: 119.6 }).width, undefined, "under the minimum after rounding is not kept");
  eq(normalizeFloat({ width: 120 }).width, 120, "the minimum is kept");
  eq(normalizeFloat({ width: 240.4 }).width, 240, "rounded");
});

// SHELLFIX2 2: the dock side is one value, rail.float.dock. rail.dock reads and writes it; resolution is layout, then saved options, then the tool, then the default.
Deno.test("SHELLFIX2 2: normalizeRail resolves the dock once: saved layout, then saved options, then the tool's default", () => {
  eq(normalizeRail({ float: { dock: "right" }, dock: "left" }).dock, "right", "saved layout wins over saved options");
  eq(normalizeRail({ float: { dock: "left" } }, { dock: "right" }).float.dock, "left", "saved layout beats the tool's side");
  eq(normalizeRail({ dock: "right" }).float.dock, "right", "saved options side when the layout has none");
  eq(normalizeRail({ float: { slide: true } }, { dock: "right" }).dock, "right", "the tool's side when nothing is saved");
  eq(normalizeRail({ dock: "middle" }, { dock: "right" }).dock, "right", "an unknown saved side falls to the tool");
  eq(normalizeRail(undefined).dock, "right", "the default");
});
Deno.test("SHELLFIX2 2: rail.dock is a view of rail.float.dock; writing either moves the one value", () => {
  const r = normalizeRail({ float: { dock: "right" } });
  eq(r.dock, r.float.dock, "mirror");
  r.dock = "left";
  eq(r.float.dock, "left", "a write to rail.dock lands in the layout");
  r.float.dock = "right";
  eq(r.dock, "right", "a write to the layout shows on rail.dock");
  r.dock = "top";
  eq(r.float.dock, "right", "an unknown side is ignored");
  eq(JSON.parse(JSON.stringify(r)).dock, "right", "saves with the value");
  eq(normalizeRail(JSON.parse(JSON.stringify(r))).float.dock, "right", "and loads back");
});

// SHELL5 step 1: the properties pane's saved part, side-aware resize, combined clamp, layout push term.
import { MIN_STACK, normalizeProps } from "../src/editor/shell/float.js";
import { flyoutLayout } from "../src/editor/shell/rail.js";
Deno.test("SHELL5: old saves load with no props key; new props round-trip; unknown keys dropped", () => {
  eq(normalizeFloat({ slide: true, dock: "left", width: 200 }), { slide: true, dock: "left", width: 200 }, "old save");
  eq(normalizeFloat({ props: { open: true, width: 300, x: 1 }, junk: 1 }).props, { open: true, width: 300 });
  eq(normalizeFloat({ props: { open: "yes", width: 5 } }).props, { open: false }, "bad values");
  eq(normalizeFloat({ props: 7 }), { slide: true, dock: "right" }, "non-object props");
  eq(normalizeFloat({ props: [] }), { slide: true, dock: "right" }, "array props");
  eq(normalizeProps(null), null);
  const rail = normalizeRail({ float: { slide: true, dock: "right", props: { open: true, width: 260 } } });
  eq(rail.float.props, { open: true, width: 260 }, "normalizeRail passes props");
  eq(loadLayout(layoutText(rail.float), null), rail.float, "layout text round trip");
});
Deno.test("SHELL5: resizedWidth side argument, both docks", () => {
  eq(resizedWidth(200, -40, "left", 1000, "right"), 240, "right pane grows when dragged left");
  eq(resizedWidth(200, 40, "left", 1000, "right"), 160, "and shrinks dragged right");
  eq(resizedWidth(200, 40, "right", 1000, "left"), 240, "explicit side overrides dock");
  eq(resizedWidth(200, 40, "right", 1000), 160, "default side is the dock");
});
Deno.test("SHELL5: combined clamp keeps the stack at MIN_STACK, each pane <= 70%", () => {
  eq(MIN_STACK, 240);
  eq(resizedWidth(200, 900, "left", 1000, "left", 300), 460, "1000-240-300");
  eq(resizedWidth(200, -900, "left", 1000, "right", 300), 460, "right pane too");
  eq(resizedWidth(200, 900, "left", 1000, "left", 0), 700, "no other pane: 70%");
  eq(resizedWidth(200, 900, "left", 1000, "left", 100), 660, "1000-240-100");
  eq(resizedWidth(200, 900, "left", 500, "left", 300), 120, "never under the minimum");
});
Deno.test("SHELL5: flyoutLayout push term includes the props pane; dock stays", () => {
  const base = { width: 1200, keep: true, dock: "left", panes: 2, open: 0 };
  eq(flyoutLayout(base).push, false);
  const a = flyoutLayout({ ...base, props: true });
  eq([a.props, a.propsPush, a.leftPush, a.push], [true, true, false, true]);
  eq(flyoutLayout({ ...base, props: true, width: 800 }).push, false, "narrow: overlay");
  eq(flyoutLayout({ ...base, props: true, keep: false }).push, false, "keep off");
  eq(flyoutLayout({ ...base, open: 1 }).push, true, "flyout alone as before");
  eq(flyoutLayout({ ...base, props: true, dock: "right" }).dock, "right");
});

Deno.test("DOC1/ER8: a first visit opens only the Requirements checker; a saved choice wins", () => {
  const { open } = normalizeRail({});
  eq(open.requirements, ["results"]);
  eq(Object.keys(open).filter((k) => open[k].length), ["requirements"]);
  eq(normalizeRail({ open: { requirements: [] } }).open.requirements, []);
});
