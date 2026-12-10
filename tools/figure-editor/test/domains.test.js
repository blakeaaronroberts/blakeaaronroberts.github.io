// EMB1.3 and EMB1.4: the Workbench's domains (domains.js) and the shell's tabs per domain and mode.
import { DOMAINS, fromSearch, modeFor, partsToDrop, resolve, storageFor, tabsFor, viewFor } from "../src/domains.js";
import { shell } from "../src/index.js";
import { SECTIONS } from "../src/tabs.js";

const assert = (condition, message) => { if (!condition) throw new Error(message); };
const eq = (a, b, message) => assert(JSON.stringify(a) === JSON.stringify(b), `${message}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);
const ALL = SECTIONS.map(([k]) => k);
const tg = new Proxy({}, { get: () => "" });   // the toolbar's buttons do not matter here
const tabsOf = (html) => [...html.matchAll(/data-tab="(\w+)"/g)].map((m) => m[1]);

Deno.test("DOMAINS: Digital, Analog (stub) and System; every tab is a real section", () => {
  eq(Object.keys(DOMAINS), ["digital", "analog", "system"], "domains");
  assert(DOMAINS.analog.stub === true, "analog is a stub");
  for (const d of Object.values(DOMAINS)) for (const k of d.tabs) assert(ALL.includes(k), `unknown tab ${k}`);
  assert(!Object.values(DOMAINS).some((d) => d.modes.some((m) => /multi/i.test(m))), "Multi-module is not offered");
});

Deno.test("tabsFor: Digital by mode, System, Analog", () => {
  eq(tabsFor("digital", "combinational"), ["figure", "timing", "sim", "function", "sv", "slide"], "combinational");
  eq(tabsFor("digital", "sequential"), ["figure", "machine", "timing", "sim", "function", "sv", "slide"], "sequential: State machine after the Schematic");
  eq(tabsFor("system"), ["blocks", "slide"], "system");
  eq(tabsFor("system", "sequential"), ["blocks", "slide"], "System has no modes");
  eq(tabsFor("analog"), [], "analog stub");
  eq(tabsFor("digital"), tabsFor("digital", "combinational"), "a bare Digital is Combinational (EMB1.5)");
});

Deno.test("tabsFor: no or unknown domain is the full Workbench; tabs are copies", () => {
  for (const d of [undefined, null, "", "nope", "__proto__", "constructor", 7]) eq(tabsFor(d, "sequential"), ALL, `domain ${String(d)}`);
  tabsFor("system").push("x");
  eq(tabsFor("system"), ["blocks", "slide"], "the data is not shared");
});

Deno.test("resolve and fromSearch: aliases, bad modes and bad domains", () => {
  eq(resolve("digital", "comb"), { domain: "digital", mode: "combinational" }, "alias comb");
  eq(resolve("digital", "seq"), { domain: "digital", mode: "sequential" }, "alias seq");
  eq(resolve("digital", "multi-module"), { domain: "digital", mode: "combinational" }, "Multi-module falls back to the default, Combinational");
  eq(resolve("digital"), { domain: "digital", mode: "combinational" }, "a bare domain is Combinational");
  eq(resolve("system", "combinational"), { domain: "system", mode: null }, "System ignores a mode");
  eq(resolve("analog", "x"), null, "a stub mounts as the full Workbench");
  eq(resolve("nope"), null, "unknown");
  eq(fromSearch("?domain=digital&mode=comb&embed"), { domain: "digital", mode: "combinational" }, "query");
  eq(fromSearch("?embed"), null, "no params");
  eq(fromSearch("?domain=%00&mode=%"), null, "garbage");
});

Deno.test("modeFor: the analysis verdict points to a mode, or to none", () => {
  eq(modeFor({ combinational: true, undecided: false, sequential: false }), "combinational", "combinational");
  eq(modeFor({ combinational: false, undecided: false, sequential: true }), "sequential", "sequential");
  eq(modeFor({ combinational: false, undecided: true, sequential: false }), null, "undecided");
  eq(modeFor({ combinational: true, undecided: true }), null, "undecided wins");
  for (const v of [undefined, null, {}, "x", 3]) eq(modeFor(v), null, `verdict ${String(v)}`);
});

Deno.test("viewFor, partsToDrop and storageFor", () => {
  eq([viewFor("digital"), viewFor("system"), viewFor("nope")], ["figure", "blocks", "figure"], "views");
  eq(partsToDrop("digital", "combinational"), ["machine", "blocks"], "combinational drops the machine and blocks");
  eq(partsToDrop("digital", "sequential"), ["blocks"], "sequential drops blocks");
  eq(partsToDrop("system"), ["sim", "func", "machine", "sv"], "system");
  eq(partsToDrop(undefined), [], "full Workbench drops nothing");
  eq(storageFor("digital", true), "embed/figure-editor/digital/", "digital embed");
  eq(storageFor("system", true), "embed/figure-editor/system/", "system embed");
  eq(storageFor(undefined, true), "embed/figure-editor/", "full embed unchanged");
  eq(storageFor("digital", false), "figure-editor/", "not embedded: the site's keys");
  eq(storageFor("analog", true), "embed/figure-editor/", "stub falls back");
});

Deno.test("shell: tab count per domain and mode; default unchanged", () => {
  eq(tabsOf(shell(tg)), ALL, "default: all eight, in order");
  assert(shell(tg) === shell(tg, ALL), "default shell is the explicit full one");
  eq(tabsOf(shell(tg, tabsFor("digital", "combinational"))).length, 6, "combinational");
  eq(tabsOf(shell(tg, tabsFor("digital", "sequential"))).length, 7, "sequential");
  eq(tabsOf(shell(tg, tabsFor("system"))), ["blocks", "slide"], "system");
  eq(tabsOf(shell(tg, tabsFor("bogus", "x"))).length, 8, "invalid domain: eight");
  const html = shell(tg, tabsFor("system"));
  assert(html.includes('id="fe-tab-blocks"') && html.includes('aria-selected="true"') && !html.includes('id="fe-tab-figure"'), "first tab selected, others absent");
  assert(ALL.every((k) => html.includes(`id="fe-sec-${k}"`)), "every panel stays in the stack");
});
