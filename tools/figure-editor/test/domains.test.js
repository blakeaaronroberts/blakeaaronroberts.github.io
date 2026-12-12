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
  eq(tabsFor("digital", "combinational"), ["figure", "timing", "sim", "function", "sv", "slide"], "combinational: no State machine, no FSM");
  eq(tabsFor("digital", "sequential"), ["figure", "machine", "fsm", "timing", "sim", "function", "sv", "slide"], "sequential: State machine and FSM after the Schematic");
  eq(tabsFor("system"), ["blocks", "interface", "slide"], "system: Block and Interface");
  eq(tabsFor("system", "sequential"), ["blocks", "interface", "slide"], "System has no modes");
  eq(tabsFor("analog"), [], "analog stub");
  eq(tabsFor("digital"), tabsFor("digital", "combinational"), "a bare Digital is Combinational (EMB1.5)");
});

Deno.test("tabsFor: no or unknown domain is the full Workbench; tabs are copies", () => {
  for (const d of [undefined, null, "", "nope", "__proto__", "constructor", 7]) eq(tabsFor(d, "sequential"), ALL, `domain ${String(d)}`);
  tabsFor("system").push("x");
  eq(tabsFor("system"), ["blocks", "interface", "slide"], "the data is not shared");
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
  eq(partsToDrop("digital", "combinational"), ["machine", "blocks", "interface", "fsm"], "combinational drops the machine, blocks, interface and FSM");
  eq(partsToDrop("digital", "sequential"), ["blocks", "interface"], "sequential drops blocks and interface");
  eq(partsToDrop("system"), ["sim", "func", "machine", "sv", "fsm"], "system");
  eq(partsToDrop(undefined), [], "full Workbench drops nothing");
  eq(storageFor("digital", true), "embed/figure-editor/digital/", "digital embed");
  eq(storageFor("system", true), "embed/figure-editor/system/", "system embed");
  eq(storageFor(undefined, true), "embed/figure-editor/", "full embed unchanged");
  eq(storageFor("digital", false), "figure-editor/", "not embedded: the site's keys");
  eq(storageFor("analog", true), "embed/figure-editor/", "stub falls back");
});

Deno.test("shell: tab count per domain and mode; default unchanged", () => {
  eq(tabsOf(shell(tg)), ALL, "default: all ten, in order");
  assert(shell(tg) === shell(tg, ALL), "default shell is the explicit full one");
  eq(tabsOf(shell(tg, tabsFor("digital", "combinational"))).length, 6, "combinational");
  eq(tabsOf(shell(tg, tabsFor("digital", "sequential"))).length, 8, "sequential");
  eq(tabsOf(shell(tg, tabsFor("system"))), ["blocks", "interface", "slide"], "system");
  eq(tabsOf(shell(tg, tabsFor("bogus", "x"))).length, 10, "invalid domain: ten");
  const html = shell(tg, tabsFor("system"));
  assert(html.includes('id="fe-tab-blocks"') && html.includes('aria-selected="true"') && !html.includes('id="fe-tab-figure"'), "first tab selected, others absent");
  assert(ALL.every((k) => html.includes(`id="fe-sec-${k}"`)), "every panel stays in the stack");
});

// EMB1.8s and EMB1.9: System tabs, the Analog stub, and the embed snippet.
import { embedSnippet, embedUrl, isStub, STUB_TEXT } from "../src/domains.js";

Deno.test("System: tabs Blocks, Interface and Slide, opens on Blocks; Analog is a stub that shows no tabs", () => {
  eq(tabsFor("system"), ["blocks", "interface", "slide"], "three tabs");
  assert(tabsFor("system").length === 3, "tab count");
  assert(tabsFor("analog").length === 0, "analog has no tabs");
  eq(viewFor("system"), "blocks", "view");
  assert(isStub("analog") && !isStub("system") && !isStub("digital") && !isStub("nope") && !isStub(undefined), "isStub");
  assert(/SPICE/.test(STUB_TEXT) && !/has no/.test(STUB_TEXT), "stub text");
  eq(fromSearch("?domain=analog"), null, "?domain=analog mounts no Workbench");
  assert(isStub(new URLSearchParams("?domain=analog").get("domain")), "?domain=analog is the stub");
});

Deno.test("embedUrl and embedSnippet: URL parses and carries embed, domain and mode", () => {
  const page = "https://example.org/tools/workbench/?domain=digital&view=function#x";
  const u = new URL(embedUrl(page, "digital", "sequential"));
  eq(u.origin + u.pathname, "https://example.org/tools/workbench/", "same page, query and hash replaced");
  assert(u.searchParams.has("embed"), "embed");
  assert(u.searchParams.get("domain") === "digital", "domain");
  assert(u.searchParams.get("mode") === "seq", "mode short form");
  assert(!u.searchParams.has("view") && !u.hash, "nothing else carried");
  eq(resolve(u.searchParams.get("domain"), u.searchParams.get("mode")), { domain: "digital", mode: "sequential" }, "round trip");
  const s = new URL(embedUrl(page, "system"));
  assert(s.searchParams.get("domain") === "system" && !s.searchParams.has("mode") && s.searchParams.has("embed"), "system has no mode");
  const full = new URL(embedUrl(page));
  assert(full.searchParams.has("embed") && !full.searchParams.has("domain"), "full Workbench");
  assert(new URL(embedUrl(page, "digital", "combinational")).searchParams.get("mode") === "comb", "comb");
});

Deno.test("embedSnippet: an iframe whose src is the embed URL", () => {
  const html = embedSnippet("https://example.org/tools/workbench/", "digital", "combinational");
  const src = /<iframe src="([^"]+)"/.exec(html)?.[1];
  assert(src, "iframe src");
  const u = new URL(src.replaceAll("&amp;", "&"));
  assert(u.searchParams.has("embed") && u.searchParams.get("domain") === "digital" && u.searchParams.get("mode") === "comb", "params");
  assert(/title="[^"]+"/.test(html) && /width="100%"/.test(html) && /height="\d+"/.test(html) && /allowfullscreen/.test(html), "attributes");
});

// SHELL1.11: Block and Interface share one document key; the FSM has its own; keys are per domain in an embed.
import { moduleStorage } from "../src/domains.js";
import { projectKeys } from "../../schematic-editor/src/projectfiles.js";
import { STORAGE_KEYS } from "../../shared/src/project.js";

Deno.test("SHELL1.11: modules per domain, each tab a real section", () => {
  eq(tabsFor("system").filter((k) => k === "blocks" || k === "interface"), ["blocks", "interface"], "System: Block then Interface");
  assert(!tabsFor("system").includes("fsm") && !tabsFor("digital", "sequential").includes("interface"), "FSM is Digital, Interface is System");
  eq(tabsFor("digital", "sequential").slice(0, 3), ["figure", "machine", "fsm"], "Sequential: FSM after State machine");
  assert(!tabsFor("digital", "combinational").includes("fsm"), "Combinational has no FSM");
  assert(tabsFor("digital", "sequential").every((k) => ALL.includes(k)), "known tabs");
});

Deno.test("SHELL1.11: storage keys per module and per domain match the project's keys", () => {
  for (const prefix of ["figure-editor/", "embed/figure-editor/system/", "embed/figure-editor/digital/"]) {
    const keys = projectKeys({ prefix, id: "x" });
    assert(moduleStorage(prefix, "blocks") + "source" === keys.diagram, `diagram key under ${prefix}`);
    assert(moduleStorage(prefix, "interface") === moduleStorage(prefix, "blocks"), "Block and Interface share one document");
    assert(moduleStorage(prefix, "fsm") + "fsm" === keys.fsm, `fsm key under ${prefix}`);
  }
  assert(moduleStorage("p/", "figure") === null, "other tabs have none");
  assert(STORAGE_KEYS.find((s) => s.part === "fsm").key === projectKeys({ prefix: "figure-editor/", id: "x" }).fsm, "shared list agrees");
  assert(moduleStorage("embed/figure-editor/system/", "fsm") !== moduleStorage("embed/figure-editor/digital/", "fsm"), "per domain");
});
