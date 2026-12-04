// WB2.1: the tab bar's pure state (tabs.js) and its keys in the Keys list.
import { migrateLayout, NEXT_KEY, PREVIOUS_KEY, rovingIndex, SECTIONS, shownPair, stepTab } from "../src/tabs.js";
import { MODULE_KEYS } from "../../schematic-editor/src/app.js";
import { keyChips } from "../../schematic-editor/src/tour.js";

const assert = (condition, message) => { if (!condition) throw new Error(message); };
const eq = (a, b, message) => assert(JSON.stringify(a) === JSON.stringify(b), `${message}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);
const KEYS = ["figure", "timing", "sim", "function", "machine", "sv", "slide"];

Deno.test("the seven modules, in order, with the State machine after Function", () => {
  eq(SECTIONS.map(([k]) => k), KEYS, "keys");
  eq(SECTIONS.map(([, t]) => t), ["Schematic Editor", "Timing Diagram", "Simulator", "Function", "State machine", "SystemVerilog", "Slide"], "names");
});

Deno.test("stepTab: next and previous wrap round", () => {
  eq(stepTab(KEYS, "figure", 1), "timing", "next");
  eq(stepTab(KEYS, "slide", 1), "figure", "next wraps");
  eq(stepTab(KEYS, "figure", -1), "slide", "previous wraps");
  eq(stepTab(KEYS, "sim", -1), "timing", "previous");
  eq(stepTab(KEYS, "nope", 1), "figure", "an unknown tab goes to the first");
  eq(stepTab([], "figure", 1), null, "no tabs");
});

Deno.test("rovingIndex: Left, Right, Home, End move focus; other keys do not", () => {
  eq(rovingIndex(6, 0, "ArrowRight"), 1, "right");
  eq(rovingIndex(6, 5, "ArrowRight"), 0, "right wraps");
  eq(rovingIndex(6, 0, "ArrowLeft"), 5, "left wraps");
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
  eq(MODULE_KEYS.map(([k]) => k), [NEXT_KEY, PREVIOUS_KEY], "keys");
  eq(MODULE_KEYS.map(([, what]) => what), ["Next module", "Previous module"], "words");
  for (const [k] of MODULE_KEYS) eq(keyChips(k), [k], `${k} is one chip`);
});
