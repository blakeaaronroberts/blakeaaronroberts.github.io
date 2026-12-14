// EMB1.3 and EMB1.4: the Workbench's domains (domains.js) and the shell's tabs per domain and mode.
import { DOMAINS, fromSearch, kindOf, modeFor, partsToDrop, resolve, storageFor, tabsFor, viewFor } from "../src/domains.js";
import { shell } from "../src/index.js";
import { SECTIONS } from "../src/tabs.js";

const assert = (condition, message) => { if (!condition) throw new Error(message); };
const eq = (a, b, message) => assert(JSON.stringify(a) === JSON.stringify(b), `${message}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);
const ALL = SECTIONS.map(([k]) => k);
const REAL = ALL.filter((k) => kindOf(k) === "real");   // what a call with no domain shows
const tg = new Proxy({}, { get: () => "" });   // the toolbar's buttons do not matter here
const tabsOf = (html) => [...html.matchAll(/data-tab="(\w+)"/g)].map((m) => m[1]);

Deno.test("DOMAINS: Digital, Analog and System; every tab is a section", () => {
  eq(Object.keys(DOMAINS), ["digital", "analog", "system"], "domains");
  assert(!("stub" in DOMAINS.analog), "analog is no longer a stub (WB3.3)");
  for (const d of Object.values(DOMAINS)) for (const k of d.tabs) assert(ALL.includes(k), `unknown tab ${k}`);
  assert(!Object.values(DOMAINS).some((d) => d.modes.some((m) => /multi/i.test(m))), "Multi-module is not offered");
});

Deno.test("tabsFor: Digital by mode, System, Analog", () => {
  eq(tabsFor("digital", "combinational"), ["figure", "timing", "sim", "function", "truth", "kmap", "solver", "numbers", "sv", "slide"], "combinational: no State machine, no FSM");
  eq(tabsFor("digital", "sequential"), ["figure", "machine", "fsm", "timing", "sim", "function", "solver", "numbers", "sv", "slide"], "sequential: State machine and FSM after the Schematic, no Truth table or K-map");
  eq(tabsFor("system"), ["requirements", "blocks", "interface", "document", "slide"], "system: Requirements, Block, Interface, Document, Slide");
  eq(tabsFor("system", "sequential"), tabsFor("system"), "System has no modes");
  eq(tabsFor("analog"), ["figure", "spice", "waveforms", "slide"], "analog: Schematic, SPICE, Waveforms, Slide");
  eq(tabsFor("digital"), tabsFor("digital", "combinational"), "a bare Digital is Combinational (EMB1.5)");
});

Deno.test("tabsFor: no or unknown domain is the full Workbench; tabs are copies", () => {
  for (const d of [undefined, null, "", "nope", "__proto__", "constructor", 7]) eq(tabsFor(d, "sequential"), REAL, `domain ${String(d)}`);
  tabsFor("system").push("x");
  eq(tabsFor("system"), DOMAINS.system.tabs, "the data is not shared");
});

Deno.test("resolve and fromSearch: aliases, bad modes and bad domains", () => {
  eq(resolve("digital", "comb"), { domain: "digital", mode: "combinational" }, "alias comb");
  eq(resolve("digital", "seq"), { domain: "digital", mode: "sequential" }, "alias seq");
  eq(resolve("digital", "multi-module"), { domain: "digital", mode: "combinational" }, "Multi-module falls back to the default, Combinational");
  eq(resolve("digital"), { domain: "digital", mode: "combinational" }, "a bare domain is Combinational");
  eq(resolve("system", "combinational"), { domain: "system", mode: null }, "System ignores a mode");
  eq(resolve("analog", "x"), { domain: "analog", mode: null }, "Analog has no modes");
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
  eq([viewFor("digital"), viewFor("analog"), viewFor("system"), viewFor("nope")], ["figure", "figure", "blocks", "figure"], "views");
  eq(partsToDrop("digital", "combinational"), ["machine", "blocks", "interface", "fsm"], "combinational drops the machine, blocks, interface and FSM");
  eq(partsToDrop("digital", "sequential"), ["blocks", "interface"], "sequential drops blocks and interface");
  eq(partsToDrop("system"), ["sim", "func", "machine", "sv", "fsm"], "system");
  eq(partsToDrop("analog"), ["sim", "func", "machine", "sv", "blocks", "interface", "fsm"], "analog drops sim, func, machine, sv, blocks, interface, fsm");
  eq(partsToDrop(undefined), [], "full Workbench drops nothing");
  eq(storageFor("digital", true), "embed/figure-editor/digital/", "digital embed");
  eq(storageFor("system", true), "embed/figure-editor/system/", "system embed");
  eq(storageFor(undefined, true), "embed/figure-editor/", "full embed unchanged");
  eq(storageFor("digital", false), "figure-editor/", "not embedded: the site's keys");
  eq([storageFor("analog", false), storageFor("system", false)], ["figure-editor/analog/", "figure-editor/system/"], "WB3.6: a domain keeps its own circuit");
  eq(storageFor(undefined, false), "figure-editor/", "no domain: the old key");
  eq(storageFor("analog", true), "embed/figure-editor/analog/", "analog embed (WB3.9)");
});

Deno.test("shell: tab count per domain and mode; default unchanged", () => {
  eq(tabsOf(shell(tg)), REAL, "default: the real tabs, in order");
  assert(shell(tg) === shell(tg, REAL), "default shell is the explicit full one");
  eq(tabsOf(shell(tg, tabsFor("digital", "combinational"))).length, 10, "combinational");
  eq(tabsOf(shell(tg, tabsFor("digital", "sequential"))).length, 10, "sequential");
  eq(tabsOf(shell(tg, tabsFor("system"))), DOMAINS.system.tabs, "system");
  eq(tabsOf(shell(tg, tabsFor("bogus", "x"))).length, REAL.length, "invalid domain: every real tab");
  const html = shell(tg, tabsFor("system"));
  assert(html.includes('id="fe-tab-requirements"') && html.includes('aria-selected="true"') && !html.includes('id="fe-tab-figure"'), "first tab selected, others absent");
  assert(ALL.every((k) => html.includes(`id="fe-sec-${k}"`)), "every panel stays in the stack");
});

// EMB1.8s and EMB1.9: System tabs, the Analog stub, and the embed snippet.
import { chooseDomain, circuitDomains, clampView, domainForProject, embedSnippet, embedUrl, inheritKeys, loadCircuitDomain, loadDomain, PLACEHOLDERS, placeholderFor, saveDomain, switchOptions, SYSTEM_INHERIT } from "../src/domains.js";

Deno.test("System: Requirements, Block, Interface, Document, Slide, opens on Blocks; Analog has Schematic, SPICE, Waveforms, Slide", () => {
  eq(tabsFor("system"), ["requirements", "blocks", "interface", "document", "slide"], "five tabs");
  eq(viewFor("system"), "blocks", "view");
  eq(tabsFor("analog"), ["figure", "spice", "waveforms", "slide"], "analog tabs");
  eq(fromSearch("?domain=analog"), { domain: "analog", mode: null }, "?domain=analog is a Workbench");
  eq(clampView("analog", undefined, "sim"), "figure", "a digital tab clamps to the Schematic");
  eq(clampView("analog", undefined, "spice"), "spice", "a placeholder is a valid view");
  eq(clampView("digital", "sequential", "blocks"), "figure", "Digital never opens Block (WB3.5)");
  eq(clampView("digital", "combinational", "interface"), "figure", "nor Interface");
});

Deno.test("WB3.1 and WB3.2: placeholders are data; every one has a name and a sentence and a real section", () => {
  for (const [key, p] of Object.entries(PLACEHOLDERS)) {
    assert(p.name && /\.$/.test(p.text) && !/has no|coming soon/i.test(p.text), `${key}: name and one plain sentence`);
    assert(kindOf(key) === "placeholder" && placeholderFor(key).text === p.text, `${key}: kind and lookup`);
    assert(ALL.includes(key), `${key} has a section`);
  }
  assert(kindOf("figure") === "real" && placeholderFor("figure") === null && placeholderFor("__proto__") === null, "real tabs are not placeholders");
  const used = new Set(Object.values(DOMAINS).flatMap((d) => d.tabs));
  for (const key of Object.keys(PLACEHOLDERS)) assert(used.has(key), `${key} is in some domain`);
  assert(Object.keys(PLACEHOLDERS).every((k) => !tabsFor("digital", "sequential").includes(k)), "Digital has no placeholders");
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

// WB3.5 to WB3.9: remembered domain, switch options, inherited keys, projects, embeds.
const memory = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m }; };
const blocked = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };

Deno.test("WB3.5/6: chooseDomain: ?domain=, old bare links, the remembered domain, else Digital", () => {
  eq(chooseDomain("", memory()), "digital", "bare, nothing saved: Digital");
  eq(chooseDomain("", memory({ "figure-editor/domain": "analog" })), "analog", "bare: the remembered domain");
  eq(chooseDomain("?domain=system", memory({ "figure-editor/domain": "analog" })), "system", "?domain= wins");
  eq(chooseDomain("?view=blocks", memory()), "system", "an old Blocks link means System");
  eq(chooseDomain("?view=interface", memory({ "figure-editor/domain": "analog" })), "system", "and Interface");
  eq(chooseDomain("?view=function", memory({ "figure-editor/domain": "system" })), "system", "other views follow the remembered domain");
  eq(chooseDomain("?domain=nope", memory()), "digital", "an unknown domain is ignored");
  eq(chooseDomain("?domain=__proto__", blocked), "digital", "blocked storage still opens Digital");
  eq(chooseDomain("", memory({ "figure-editor/domain": "garbage" })), "digital", "a bad remembered value is ignored");
});

Deno.test("WB3.6: saveDomain and loadDomain round-trip; storage that refuses does not throw; the last circuit domain is kept", () => {
  const m = memory();
  assert(saveDomain(m, "analog") && loadDomain(m) === "analog" && loadCircuitDomain(m) === "analog", "analog saved");
  assert(saveDomain(m, "system") && loadDomain(m) === "system" && loadCircuitDomain(m) === "analog", "System keeps the last circuit domain");
  assert(!saveDomain(m, "nope") && loadDomain(m) === "system", "an unknown domain is not saved");
  assert(!saveDomain(blocked, "digital") && loadDomain(blocked) === undefined && loadCircuitDomain(null) === undefined, "blocked or missing storage");
});

Deno.test("WB3.6: inheritKeys copies first-time keys from the shared prefix and deletes nothing", () => {
  const m = memory({ "figure-editor/block-diagram/source": "OLD" });
  eq(inheritKeys(m, "figure-editor/", "figure-editor/system/", SYSTEM_INHERIT), ["block-diagram/source"], "copied");
  assert(m.getItem("figure-editor/system/block-diagram/source") === "OLD" && m.getItem("figure-editor/block-diagram/source") === "OLD", "copy, not move");
  m.setItem("figure-editor/system/block-diagram/source", "NEW");
  eq(inheritKeys(m, "figure-editor/", "figure-editor/system/", SYSTEM_INHERIT), [], "never overwrites");
  eq(inheritKeys(blocked, "a/", "b/", SYSTEM_INHERIT), [], "blocked storage: nothing, no throw");
  eq(inheritKeys(memory(), "a/", "b/", SYSTEM_INHERIT), [], "nothing to copy");
});

Deno.test("WB3.7: switchOptions: Circuits/Systems switch and the Digital/Analog sub-selector", () => {
  let o = switchOptions("digital");
  eq(o.switch.map((x) => [x.key, x.selected, x.domain]), [["circuits", true, "digital"], ["systems", false, "system"]], "Digital: Circuits selected");
  eq(o.sub.map((x) => [x.key, x.selected]), [["digital", true], ["analog", false]], "Digital selected in the sub-selector");
  o = switchOptions("analog");
  eq(o.sub.map((x) => x.selected), [false, true], "Analog selected");
  o = switchOptions("system", "analog");
  eq(o.switch.map((x) => [x.selected, x.domain]), [[false, "analog"], [true, "system"]], "System: Circuits goes back to the last circuit domain");
  eq(o.sub, [], "no sub-selector in Systems");
  eq(switchOptions("system", "nope").switch[0].domain, "digital", "default Digital");
  eq(circuitDomains, ["digital", "analog"], "circuit domains");
});

Deno.test("WB3.8: domainForProject: the contents choose the domain", () => {
  eq(domainForProject({ circuit: "x" }, "analog"), "analog", "a circuit stays in the current circuit domain");
  eq(domainForProject({ circuit: "x" }, "system"), "digital", "a circuit opened in System goes to Digital");
  eq(domainForProject({ diagram: "x" }, "digital"), "system", "a diagram alone is System");
  eq(domainForProject({ circuit: "x", diagram: "y" }, "digital"), "digital", "a mixed project follows the circuit");
  eq(domainForProject({}, "digital"), null, "empty: no change");
  eq(domainForProject(undefined, "digital"), null, "nothing: no change");
});

Deno.test("WB3.9: embed snippets for Analog and System; titles from DOMAINS names", () => {
  const page = "https://example.org/tools/workbench/";
  for (const [d, name] of [["analog", "Analog Workbench"], ["system", "System Workbench"]]) {
    const html = embedSnippet(page, d);
    assert(html.includes(`title="${name}"`), `${d} title`);
    const u = new URL(/src="([^"]+)"/.exec(html)[1].replaceAll("&amp;", "&"));
    assert(u.searchParams.get("domain") === d && u.searchParams.has("embed") && !u.searchParams.has("mode"), `${d} src`);
  }
  assert(new URL(embedUrl(page, "analog")).searchParams.get("domain") === "analog", "analog embed URL");
});
