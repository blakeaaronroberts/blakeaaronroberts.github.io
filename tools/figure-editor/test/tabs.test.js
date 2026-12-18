// WB2.1: the tab bar's pure state (tabs.js) and its keys in the Keys list.
import { clampRatio, dividerKey, migrateLayout, NEXT_KEY, orientationFor, PANE_KEY, PREVIOUS_KEY, ratioOf, rovingIndex, SECTIONS, shownPair, SPLIT_KEY, stepTab, tabKey, toolbarShows } from "../src/tabs.js";
import { MODULE_KEYS } from "../../schematic-editor/src/app.js";
import { keyChips } from "../../schematic-editor/src/tour.js";

const assert = (condition, message) => { if (!condition) throw new Error(message); };
const eq = (a, b, message) => assert(JSON.stringify(a) === JSON.stringify(b), `${message}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);
const KEYS = ["figure", "timing", "sim", "function", "fsm", "sv", "spice", "waveforms", "requirements", "interface", "blocks", "document", "solver", "numbers", "slide"];   // SPICE and Waveforms are placeholders (WB3.1); BUG24: Solver, Number systems, Slide last

Deno.test("the fifteen modules (thirteen real, two placeholders), in order: the State machine tab is the FSM Editor", () => {
  eq(SECTIONS.map(([k]) => k), KEYS, "keys");
  eq(SECTIONS.map(([, t]) => t), ["Schematic Editor", "Timing Diagram", "Simulator", "Function Lab", "State Machine", "SystemVerilog", "SPICE", "Waveforms", "Engineering Requirements", "Interface Definition", "Block Diagram", "Doc Generator", "Solver", "Number systems", "Slide"], "names");
});

Deno.test("stepTab: next and previous wrap round", () => {
  eq(stepTab(KEYS.slice(0, 9), "figure", 1), "timing", "next");
  eq(stepTab(KEYS.slice(0, 9), "requirements", 1), "figure", "next wraps");
  eq(stepTab(KEYS.slice(0, 9), "figure", -1), "requirements", "previous wraps");
  eq(stepTab(KEYS.slice(0, 9), "sim", -1), "timing", "previous");
  eq(stepTab(KEYS.slice(0, 9), "nope", 1), "figure", "an unknown tab goes to the first");
  eq(stepTab([], "figure", 1), null, "no tabs");
});

Deno.test("rovingIndex: Left, Right, Home, End move focus; other keys do not", () => {
  eq(rovingIndex(6, 0, "ArrowRight"), 1, "right");
  eq(rovingIndex(6, 5, "ArrowRight"), 0, "right wraps");
  eq(rovingIndex(6, 0, "ArrowLeft"), 5, "left wraps");
  eq(rovingIndex(6, -1, "ArrowLeft"), 5, "left from outside the tabs gives the last tab");
  eq(rovingIndex(6, 3, "Home"), 0, "home");
  eq(rovingIndex(6, 3, "End"), 5, "end");
  eq(rovingIndex(6, 3, "Enter"), null, "Enter opens, it does not move focus");
  eq(rovingIndex(6, 3, "ArrowDown"), null, "down is not used");
});

Deno.test("shownPair: the active module first, then at most one more", () => {
  eq(shownPair({ figure: 100 }, KEYS, "figure"), ["figure"], "one");
  eq(shownPair({ figure: 55, timing: 45 }, KEYS, "figure"), ["figure", "timing"], "Draw");
  eq(shownPair({ figure: 45, function: 55 }, KEYS, "figure"), ["figure", "function"], "Analyze");
  eq(shownPair({ figure: 40, timing: 20, sim: 30, sv: 10 }, KEYS, "figure"), ["figure", "sim"], "three open: the largest other one stays");
  eq(shownPair({ figure: 50, timing: 25, sim: 25 }, KEYS, "figure"), ["figure", "timing"], "a tie: the earlier tab");
  eq(shownPair({ figure: 50, timing: -3, sim: "x" }, KEYS, "figure"), ["figure"], "nonsense shares are closed");
});

Deno.test("migrateLayout: old workspacePanes become one module or a pair, summing to 100", () => {
  const sum = (p) => Math.round(Object.values(p).reduce((a, b) => a + b, 0));
  let m = migrateLayout({}, KEYS);
  eq(m.view, "figure", "nothing saved: the Schematic Editor");
  eq(m.panes.figure, 100, "nothing saved: alone");
  m = migrateLayout({ view: "sim", workspacePanes: { figure: 0, timing: 0, sim: 100 } }, KEYS);
  eq([m.view, m.panes.sim, sum(m.panes)], ["sim", 100, 100], "one open");
  m = migrateLayout({ view: "figure", workspacePanes: { figure: 55, timing: 45 } }, KEYS);
  eq([m.view, m.panes.figure, m.panes.timing], ["figure", 55, 45], "Draw kept");
  m = migrateLayout({ view: "figure", workspacePanes: { figure: 30, timing: 30, sim: 20, function: 20 } }, KEYS);
  eq([m.view, Math.round(m.panes.figure), Math.round(m.panes.timing), m.panes.sim, m.panes.function, sum(m.panes)], ["figure", 50, 50, 0, 0, 100], "four open: two stay, rescaled");
  m = migrateLayout({ view: "timing", workspacePanes: { figure: 70, timing: 0, sim: 30 } }, KEYS);
  eq([m.view, m.panes.timing, m.panes.figure], ["timing", 100, 0], "the view had been dragged shut: it opens alone");
  m = migrateLayout({ view: "gone", workspacePanes: { sv: 60, slide: 40 } }, KEYS);
  eq([m.view, Math.round(m.panes.sv), Math.round(m.panes.slide)], ["sv", 60, 40], "an unknown view: the largest open section");
  m = migrateLayout({ view: "figure", workspacePanes: "broken" }, KEYS);
  eq([m.view, m.panes.figure], ["figure", 100], "broken panes");
});

Deno.test("the module keys are in the Keys list as chips, and match the keys the shell handles", () => {
  eq(MODULE_KEYS.map(([k]) => k), [NEXT_KEY, PREVIOUS_KEY, SPLIT_KEY, PANE_KEY], "keys");
  eq(MODULE_KEYS.map(([, what]) => what), ["Next module", "Previous module", "Split the workspace", "Show or hide the side pane"], "words");
  for (const [k] of MODULE_KEYS) eq(keyChips(k), [k], `${k} is one chip`);
});

Deno.test("clampRatio: the divider keeps each module at 20 to 80 percent", () => {
  eq([clampRatio(50), clampRatio(10), clampRatio(95), clampRatio(20), clampRatio(80)], [50, 20, 80, 20, 80], "clamped");
  eq([clampRatio("x"), clampRatio(NaN), clampRatio(undefined)], [50, 50, 50], "nonsense is the middle");
});

Deno.test("orientationFor: side by side from 1024 px, stacked below, one module under 600 px, or by choice", () => {
  eq([orientationFor(1280), orientationFor(1024), orientationFor(1023), orientationFor(600), orientationFor(599), orientationFor(375)], ["side", "side", "stacked", "stacked", "single", "single"], "by width");
  eq([orientationFor(1280, "stacked"), orientationFor(1280, "side"), orientationFor(800, "side"), orientationFor(375, "side")], ["stacked", "side", "stacked", "single"], "by choice, never past what fits");
  eq(orientationFor(1280, "junk"), "side", "an unknown choice is automatic");
});

Deno.test("dividerKey: arrows along the divider's axis move 5, Home and End go to the ends", () => {
  eq([dividerKey("ArrowRight", 50, "side"), dividerKey("ArrowLeft", 50, "side"), dividerKey("ArrowDown", 50, "side")], [55, 45, null], "side by side: left and right");
  eq([dividerKey("ArrowDown", 50, "stacked"), dividerKey("ArrowUp", 50, "stacked"), dividerKey("ArrowRight", 50, "stacked")], [55, 45, null], "stacked: up and down");
  eq([dividerKey("Home", 50, "side"), dividerKey("End", 50, "side"), dividerKey("ArrowRight", 80, "side"), dividerKey("ArrowLeft", 22, "side"), dividerKey("a", 50, "side")], [20, 80, 80, 20, null], "ends and clamp");
});

Deno.test("ratioOf: the first module's share of the pair", () => {
  eq(ratioOf({ figure: 55, timing: 45 }, "figure", "timing"), 55, "Draw");
  eq(ratioOf({ figure: 1, timing: 99 }, "figure", "timing"), 20, "clamped");
  eq(ratioOf({ figure: 0, timing: 0 }, "figure", "timing"), 50, "no shares");
});

Deno.test("migrateLayout also returns the divider ratio", () => {
  eq(migrateLayout({ view: "figure", workspacePanes: { figure: 55, timing: 45 } }, KEYS).ratio, 55, "Draw");
  eq(migrateLayout({ view: "timing", workspacePanes: { figure: 70, timing: 30 } }, KEYS).ratio, 30, "the view's own share");
  eq(migrateLayout({ view: "figure", workspacePanes: { figure: 95, timing: 5 } }, KEYS).ratio, 80, "clamped");
  eq(migrateLayout({ view: "sim", workspacePanes: { sim: 100 } }, KEYS).ratio, 50, "one module: the middle");
});

// WB2.4: the toolbar follows the tab. Drawing tools are the Schematic tab's; name, File, Frames, Help and Open/save/export stay.
Deno.test("toolbarShows: Tool, Edit, History, Clipboard and Grid only on the Schematic tab, the rest everywhere", () => {
  for (const g of ["tool", "edit", "clipboard", "grid"]) {
    eq(KEYS.filter((v) => toolbarShows(g, v)), ["figure"], g + " is the Schematic tab's");
  }
  eq(KEYS.filter((v) => toolbarShows("view", v)), ["figure"], "View: Schematic only (the Slide tab is the Slides tool)");
  for (const g of ["name", "file", "frames", "help", "fileend", "something-new"]) {
    eq(KEYS.filter((v) => toolbarShows(g, v)), KEYS, g + " is on every tab");
  }
  eq(toolbarShows("tool", "sim"), false, "no Tool group on the Simulator");
});

// TM4: the Timing Diagram's Diagram and Source tabs sit in the toolbar, on the Timing tab only.
Deno.test("toolbarShows: the timing view tabs show only on the Timing tab", () => {
  eq(KEYS.filter((v) => toolbarShows("timingviews", v)), ["timing"]);
});

Deno.test("BD2, BUG13: the Block Diagram tab is a Systems module, reached by Alt+PageDown from Interface Definition, and shows only the shared toolbar groups", () => {
  const systems = ["requirements", "interface", "blocks", "document"];   // the tabs on screen in the Systems workbench
  eq(stepTab(systems, "interface", 1), "blocks", "after Interface");
  eq(stepTab(systems, "blocks", 1), "document", "then Doc Generator");
  eq(stepTab(systems, "document", 1), "requirements", "wraps inside Systems");
  for (const v of ["blocks", "interface", "fsm"]) for (const g of ["tool", "edit", "clipboard", "grid", "timingviews"]) eq(toolbarShows(g, v), false, `${g} on ${v}`);
  eq(toolbarShows("file", "blocks"), true, "file");
});

Deno.test("BUG11: the retired Truth table and K-map keys open Function Lab, from links and saved layouts", () => {
  eq(["truth", "kmap", "lab", "figure", "constructor"].map(tabKey), ["function", "function", "function", "figure", "constructor"], "keys");
  let m = migrateLayout({ view: "kmap", workspacePanes: { kmap: 100 } }, KEYS);
  eq([m.view, m.panes.function], ["function", 100], "one module");
  m = migrateLayout({ view: "figure", workspacePanes: { figure: 60, truth: 40 } }, KEYS);
  eq([m.view, m.panes.figure, m.panes.function], ["figure", 60, 40], "a pair");
  m = migrateLayout({ view: "truth", workspacePanes: { truth: 55, kmap: 45 } }, KEYS);
  eq([m.view, m.panes.function], ["function", 100], "both were the retired ones");
});

Deno.test("BUG16: the old State machine key opens the FSM Editor, from links and saved layouts", () => {
  eq(tabKey("machine"), "fsm", "key");
  const m = migrateLayout({ view: "machine", workspacePanes: { machine: 100 } }, KEYS);
  eq([m.view, m.panes.fsm], ["fsm", 100], "one module");
});
