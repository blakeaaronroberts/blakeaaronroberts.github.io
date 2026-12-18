// WB2.3: the Workbench's icon rail and flyout as pure state (no DOM): which panes the rail lists, which are open per module,
// Keep open, docking, Ctrl+B and the flyout's width keys.
import { KEEP_FROM, RAIL_ICONS, fitFor, needsRefit, WIDTH_MAX, WIDTH_MIN, flyoutLayout, hideOrRestore, normalizeRail, openFor, paneKey, railPanes, resizeKey, togglePane } from "../../shared/src/editor/shell/rail.js";
import { assertEquals } from "./helpers.js";

const P = (key, views, group = false) => ({ key, title: key, views, group });
const PANES = [P("elements", ["figure"]), P("selection", ["figure"]), P("figure", ["figure", "timing", "function", "sv", "slide"], true), P("export", ["figure", "slide"], true), P("slide", ["slide"], true), { key: "warnings", title: "Warnings", views: null, present: false }];

Deno.test("a pane's key is its title in lower case, one word", () => {
  assertEquals(paneKey("Node levels"), "node-levels");
  assertEquals(paneKey("  Elements "), "elements");
});

Deno.test("the rail lists the panes of the module in view, Warnings only when there are warnings, none for a module with no panes", () => {
  assertEquals(railPanes(PANES, "figure").map((p) => p.key), ["elements", "selection", "figure", "export"]);
  assertEquals(railPanes(PANES, "timing").map((p) => p.key), ["figure"]);
  assertEquals(railPanes(PANES, "sim"), []);
  assertEquals(railPanes(PANES.map((p) => (p.key === "warnings" ? { ...p, present: true } : p)), "figure").map((p) => p.key).at(-1), "warnings");
  assertEquals(railPanes(PANES.map((p) => (p.key === "warnings" ? { ...p, present: true } : p)), "sim").map((p) => p.key), [], "no rail for a module with no panes, even with warnings");
});

Deno.test("WBFX2: one rail item at a time: selecting B closes A, selecting the open one closes it, rapid switching never stacks", () => {
  const p = railPanes(PANES, "figure");
  assertEquals(togglePane(["elements"], "selection", p), ["selection"], "A cleared, B active");
  assertEquals(togglePane(["elements", "figure"], "export", p), ["export"], "a stale stacked list collapses to the one chosen");
  assertEquals(togglePane(["export"], "export", p), []);
  assertEquals(togglePane([], "elements", p), ["elements"]);
  let open = [];
  for (const k of ["elements", "selection", "figure", "elements", "export", "export", "selection"]) { open = togglePane(open, k, p); assertEquals(open.length <= 1, true, k); }
  assertEquals(open, ["selection"]);
});

Deno.test("WBFX2: reload restore keeps one pane; an old saved stack keeps the last", () => {
  assertEquals(normalizeRail({ open: { figure: ["elements", "selection"] } }).open.figure, ["selection"]);
  assertEquals(openFor(["elements", "selection"], railPanes(PANES, "figure")), ["selection"]);
  assertEquals(hideOrRestore([], ["elements", "selection"], railPanes(PANES, "figure")).open, ["selection"]);
});

Deno.test("Elements is open on a first visit to the Schematic tab, nothing is open elsewhere; saved lists win, unknown panes drop", () => {
  const s = normalizeRail(undefined);
  assertEquals(s.open.figure, ["elements"]);
  assertEquals(s.open.timing, []);
  assertEquals(s.keep, null);
  assertEquals(s.dock, "left");
  const t = normalizeRail({ open: { figure: [], timing: ["figure", 3, "figure"] }, keep: false, dock: "right", junk: 1 });
  assertEquals(t.open.figure, [], "closed stays closed");
  assertEquals(t.open.timing, ["figure"]);
  assertEquals(t.keep, false);
  assertEquals(t.dock, "right");
  assertEquals(normalizeRail({ dock: "top", keep: "yes" }).dock, "left");
  assertEquals(normalizeRail({ dock: "top", keep: "yes" }).keep, null);
});

Deno.test("the rail and flyout: no rail without panes or under 600 px; the flyout pushes only when kept open at 1024 px or more", () => {
  const L = (o) => flyoutLayout({ width: 1280, keep: null, dock: "left", panes: 9, open: 0, ...o });
  assertEquals(L({}), { rail: true, flyout: false, push: false, dock: "left" });
  assertEquals(L({ open: 1 }), { rail: true, flyout: true, push: true, dock: "left" }, "kept open by default from 1024 px");
  assertEquals(L({ open: 1, keep: false }).push, false);
  assertEquals(L({ open: 1, width: 900 }), { rail: true, flyout: true, push: false, dock: "left" }, "narrower: over the module");
  assertEquals(L({ open: 1, width: 900, keep: true }).push, false, "keep open does not squeeze a narrow module");
  assertEquals(L({ open: 1, width: 1024 }).push, true);
  assertEquals(L({ panes: 0, open: 1 }), { rail: false, flyout: false, push: false, dock: "left" }, "Simulator: no rail, module at the edge");
  assertEquals(L({ open: 1, width: 599 }), { rail: false, flyout: false, push: false, dock: "left" }, "phone: ⋯ keeps its sheet");
  assertEquals(L({ open: 2, dock: "right" }).dock, "right");
  assertEquals(KEEP_FROM, 1024);
});

Deno.test("Ctrl+B hides what is open and brings the same panes back; with none remembered it opens the first", () => {
  const p = railPanes(PANES, "figure");
  assertEquals(hideOrRestore(["selection"], [], p), { open: [], last: ["selection"] });
  assertEquals(hideOrRestore([], ["selection", "gone"], p), { open: ["selection"], last: ["selection", "gone"] });
  assertEquals(hideOrRestore([], [], p).open, ["elements"]);
  assertEquals(hideOrRestore([], [], []).open, []);
});

Deno.test("the flyout's width keys follow the dock: Left widens toward the module on the left dock, Right on the right; 160 to 480", () => {
  assertEquals(resizeKey("ArrowRight", 240, "left"), 256);
  assertEquals(resizeKey("ArrowLeft", 240, "left"), 224);
  assertEquals(resizeKey("ArrowLeft", 240, "right"), 256);
  assertEquals(resizeKey("ArrowRight", 240, "right"), 224);
  assertEquals(resizeKey("Home", 300, "left"), WIDTH_MIN);
  assertEquals(resizeKey("End", 300, "right"), WIDTH_MAX);
  assertEquals(resizeKey("ArrowLeft", 160, "left"), 160);
  assertEquals(resizeKey("ArrowRight", 480, "left"), 480);
  assertEquals(resizeKey("a", 240, "left"), null);
});

Deno.test("every rail icon is a run of path, circle or rect in the 16-unit box with no literal colour, and each pane has one", () => {
  for (const key of ["elements", "selection", "figure", "calculate", "export", "theme", "frames", "backdrop", "node-levels", "slide", "warnings", "timing-controls"]) assertEquals(typeof RAIL_ICONS[key], "string", key);
  for (const [id, markup] of Object.entries(RAIL_ICONS)) {
    const tags = [...markup.matchAll(/<(\w+)((?:\s+[\w-]+="[^"]*")*)\s*\/>/g)];
    assertEquals(tags.map((t) => t[0]).join(""), markup, `${id}: self-closed elements only`);
    for (const [, name, attrs] of tags) {
      assertEquals(["path", "circle", "rect"].includes(name), true, `${id}: <${name}>`);
      assertEquals(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(/i.test(attrs), false, `${id}: literal colour`);
      for (const n of (/ d="([^"]*)"/.exec(attrs)?.[1] ?? "").match(/-?\d*\.?\d+/g) ?? []) assertEquals(Math.abs(+n) <= 16, true, `${id}: ${n}`);
    }
  }
});

// WB2.4: the layout follows the Workbench's own width (a drawer, an embed, the Schematic Editor's page), not the window's.
Deno.test("fitFor: narrow under 600, compact under 900, medium under 1024, wide from 1024; a zero width is wide (not measured yet)", () => {
  assertEquals([375, 599, 600, 899, 900, 1023, 1024, 1920].map(fitFor), ["narrow", "narrow", "compact", "compact", "medium", "medium", "wide", "wide"]);
  assertEquals([fitFor(0), fitFor(undefined), fitFor(NaN)], ["wide", "wide", "wide"]);
});

Deno.test("flyoutLayout: a page with no ⋯ sheet keeps its rail on a narrow screen, the flyout lying over the canvas", () => {
  const L = (o) => flyoutLayout({ width: 375, keep: null, dock: "left", panes: 9, open: 1, ...o });
  assertEquals(L({ sheet: false }), { rail: true, flyout: true, push: false, dock: "left" });
  assertEquals(L({ sheet: true }).rail, false, "the Workbench: no rail on a phone");
  assertEquals(L({}).rail, false, "the sheet is the default");
  assertEquals(L({ sheet: false, panes: 0 }).rail, false, "still no rail without panes");
});

Deno.test("needsRefit: the camera is fitted again once when the flyout starts or stops pushing, only if the view was still the fitted one", () => {
  assertEquals(needsRefit(false, true, true), true, "the flyout starts to push");
  assertEquals(needsRefit(true, false, true), true, "it stops pushing");
  assertEquals(needsRefit(true, true, true), false, "no change in the canvas's room");
  assertEquals(needsRefit(false, true, false), false, "the reader has zoomed or panned: the view is left alone");
});

Deno.test("saved rail state survives for every tab key, and the FSM tab has its first-open pane (UXFIX-A)", () => {
  const r = normalizeRail({ open: { fsm: ["states"], interface: ["a"], document: ["b"], spice: ["c"], waveforms: ["d"] } });
  for (const [k, v] of [["fsm", "states"], ["interface", "a"], ["document", "b"], ["spice", "c"], ["waveforms", "d"]]) assertEquals(r.open[k], [v], k);
  assertEquals(normalizeRail({}).open.fsm, ["states"]);
});
