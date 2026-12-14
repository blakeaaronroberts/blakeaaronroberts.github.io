// BUG10: Function Lab in the Workbench, and the old analog Workbench's saved circuits carried into the one Workbench.
import * as domains from "../src/domains.js";
import { MODULES } from "../src/modules.js";
import { LAYOUT_PAIRS } from "../src/menus.js";
import { SECTIONS, TAB_ICONS, tabKey } from "../src/tabs.js";

const assert = (c, m = "assertion failed") => { if (!c) throw new Error(m); };
const eq = (a, b, m) => assert(JSON.stringify(a) === JSON.stringify(b), `${m ?? ""}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);
const read = (p) => Deno.readTextFile(new URL(p, import.meta.url));
const memory = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };

Deno.test("BUG12: one Function Lab tab, and it opens the Function section; no second module tab", async () => {
  eq(SECTIONS.filter(([, t]) => /^Function/.test(t)), [["function", "Function Lab"]], "one entry");
  eq(tabKey("lab"), "function", "old links and saved tabs");
  assert(TAB_ICONS.function && !TAB_ICONS.lab, "icon");
  assert(!MODULES.some((m) => m.key === "lab"), "no lab module");
  assert(LAYOUT_PAIRS.filter((p) => p.join() === "figure,function").length === 1 && !LAYOUT_PAIRS.some((p) => p.includes("lab")), "one layout");
  for (const key of ["truth", "kmap"]) eq(tabKey(key), "function", key);
  const app = await read("../../schematic-editor/src/app.js");
  assert(!app.includes("viewlab") && !app.includes('data-mod="lab"'), "no dead command or section");
  assert(!(await read("../../workbench/index.qmd")).includes("function-lab"), "no leftover styles");
});

const MAIN = "figure-editor/", OLD = "figure-editor/analog/";
const saves = (s) => JSON.parse(s.getItem(`${MAIN}saves`) ?? "[]").map((x) => x.text);

Deno.test("old analog circuits: the autosave becomes current only when there is none", () => {
  const m = memory({ [`${OLD}autosave`]: '{"id":"amp"}' });
  assert(domains.adoptAnalogCircuits(m), "adopted");
  eq([m.getItem(`${MAIN}autosave`), m.getItem(`${OLD}autosave`)], ['{"id":"amp"}', '{"id":"amp"}'], "copied, old kept");
  eq(saves(m), [], "no extra saved copy");
});

Deno.test("old analog circuits: current work is never overwritten; the rest is added to the saved list, once", () => {
  const m = memory({
    [`${MAIN}autosave`]: '{"id":"mine"}', [`${MAIN}saves`]: JSON.stringify([{ id: "a", saved: "2026-01-01", text: "A" }]),
    [`${OLD}autosave`]: '{"id":"amp"}', [`${OLD}saves`]: JSON.stringify([{ id: "a", saved: "2026-02-01", text: "A" }, { id: "b", saved: "2026-02-02", text: "B" }]),
  });
  assert(domains.adoptAnalogCircuits(m), "adopted");
  eq(m.getItem(`${MAIN}autosave`), '{"id":"mine"}', "current work");
  eq(saves(m), ["A", '{"id":"amp"}', "B"], "own saves first, no doubles");
  assert(!domains.adoptAnalogCircuits(m), "only once");
});

Deno.test("old analog circuits: nothing saved, bad lists and blocked storage", async () => {
  assert(!domains.adoptAnalogCircuits(memory({ [`${MAIN}autosave`]: "x" })), "nothing there");
  const bad = memory({ [`${OLD}saves`]: "{", [`${OLD}autosave`]: "B", [`${MAIN}autosave`]: "A", [`${MAIN}saves`]: "{" });
  domains.adoptAnalogCircuits(bad);
  eq([bad.getItem(`${MAIN}autosave`), saves(bad)], ["A", ["B"]]);
  assert(!domains.adoptAnalogCircuits({ getItem() { throw new Error("blocked"); } }), "blocked");
  assert((await read("../src/index.js")).includes("adoptAnalogCircuits"), "the Workbench runs it");
});
