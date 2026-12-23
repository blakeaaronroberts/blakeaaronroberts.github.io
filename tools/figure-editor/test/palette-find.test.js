// F21.3: the Elements pane's search box and recents row (F21.2), on the shared DOM stand-in.
import { findParts, itemKey, matchScore, paletteFind, pushRecent, readRecents, RECENT_MAX, sizeless, writeRecents } from "../src/palette-find.js";
import { lifetime } from "../../shared/src/editor/lifetime.js";
import { fakeDocument } from "../../shared/test/shell-dom.js";
import { W } from "../src/strings.js";
import { assertEquals } from "../../schematic-editor/test/helpers.js";

const assert = (c, m = "assertion failed") => { if (!c) throw new Error(m); };

// The pane as the Schematic Editor draws it (app.js renderPalette): an accordion of sections, tiles with a name span.
const tile = (attr, name, tip, extra = "") => `<li><button type="button" class="fe-part" ${attr} data-tip="${tip}"${extra}><svg></svg><span>${name}</span></button></li>`;
const CATS = `<details class="fe-cat" name="fe-cats" data-cat="gates" open><summary class="fe-cat-head label-mono">Gates</summary><nav><ul class="fe-parts">`
  + tile('data-type="and_gate"', "AND", "AND gate, 2 to 8 inputs", ' aria-haspopup="dialog"')
  + tile('data-type="nand_gate"', "NAND", "NAND gate")
  + tile('data-type="or_gate"', "OR", "OR gate")
  + `</ul></nav></details><details class="fe-cat" name="fe-cats" data-cat="mux"><summary class="fe-cat-head label-mono">Selectors</summary><nav><ul class="fe-parts">`
  + tile('data-type="mux"', "MUX", "Multiplexer, any number of select lines", ' aria-haspopup="dialog"')
  + tile('data-type="decoder"', "Decoder", "Decoder, n to 2^n")
  + `</ul></nav></details><details class="fe-cat" name="fe-cats" data-cat="blocks"><summary class="fe-cat-head label-mono">Blocks</summary><nav><ul class="fe-blocks">`
  + tile('data-preset="alu"', "ALU", "ALU: a block with these pins")
  + tile('data-module="half_adder"', "half_adder", "half_adder: a block for this module", " disabled")
  + `</ul></nav></details>`;

function setup({ store = memoryStore(), cats = CATS } = {}) {
  const doc = fakeDocument();
  const saved = { document: globalThis.document, MutationObserver: globalThis.MutationObserver };
  let observed = null;
  globalThis.document = doc;
  globalThis.MutationObserver = class { constructor(fn) { this.fn = fn; } observe(node) { observed = this; this.node = node; } disconnect() { observed = null; } };
  const element = doc.createElement("div");
  element.innerHTML = `<div class="fe"><details class="fe-palette fe-pane" open><summary class="label-mono">Elements</summary><div class="fe-cats">${cats}</div></details></div>`;
  const placed = [];   // what the Schematic Editor's own click handler on the pane would place
  element.querySelector(".fe-palette").addEventListener("click", (e) => { const b = e.target.closest("[data-type], [data-preset], [data-module]"); if (b && !b.disabled) placed.push(b.dataset.type ?? b.dataset.preset ?? b.dataset.module); });
  const life = lifetime();
  const api = paletteFind(element, { storage: "figure-editor/", store }, life);
  const $ = (s) => element.querySelector(s), $$ = (s) => element.querySelectorAll(s);
  const type = (text) => { $(".fe-find-input").value = text; $(".fe-find-input").fire("input"); };
  const key = (target, k) => target.fire("keydown", { key: k });
  const restore = () => { life.dispose(); globalThis.document = saved.document; globalThis.MutationObserver = saved.MutationObserver; };
  return { doc, element, api, $, $$, type, key, placed, store, life, observer: () => observed, restore };
}
function memoryStore(init = {}) {
  const data = { ...init };
  return { data, getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); } };
}
const refusing = { getItem() { throw new Error("SecurityError"); }, setItem() { throw new Error("QuotaExceededError"); } };
const resultTypes = (t) => t.$$(".fe-find-results [data-type], .fe-find-results [data-preset], .fe-find-results [data-module]").map((b) => itemKey(b));
const recentTypes = (t) => t.$$(".fe-recents [data-type], .fe-recents [data-preset], .fe-recents [data-module]").map((b) => itemKey(b));
// The stand-in has no click(); a keyboard click is a click with detail 0.
const withClick = (b) => Object.assign(b, { click: () => b.fire("click", { detail: 0 }) });

// ---- matching -----------------------------------------------------------------------------------------------------------

Deno.test("matchScore: name prefix beats word start beats substring beats type id beats tip; case-insensitive", () => {
  const and = { name: "AND", type: "and_gate", tip: "AND gate" }, nand = { name: "NAND", type: "nand_gate", tip: "NAND gate" };
  assertEquals(matchScore(and, "an"), 0);
  assertEquals(matchScore(nand, "AN"), 2);
  assertEquals(matchScore({ name: "Op-Amp", type: "opamp", tip: "" }, "amp"), 1);
  assertEquals(matchScore(and, "_gate"), 3);
  assertEquals(matchScore({ name: "MUX", type: "mux", tip: "Multiplexer" }, "multiplex"), 4);
  assertEquals(matchScore(and, "xor"), -1);
  assertEquals(matchScore(and, "   "), -1);
});

Deno.test("matchScore: every word must match somewhere", () => {
  const mux = { name: "MUX", type: "mux", tip: "Multiplexer, any number of select lines" };
  assert(matchScore(mux, "mux select") >= 0);
  assertEquals(matchScore(mux, "mux adder"), -1);
});

Deno.test("sized forms find their family: and3, 3-input and, 4:1 mux, decoder 3:8, 2x1", () => {
  assertEquals(sizeless("and3"), "and");
  assertEquals(sizeless("3-input and"), "and");
  assertEquals(sizeless("4:1 mux"), "mux");
  assertEquals(sizeless("decoder 3:8"), "decoder");
  assertEquals(sizeless("2x1 mux"), "mux");
  assertEquals(sizeless("3 to 8 decoder"), "decoder");
  const and = { name: "AND", type: "and_gate", tip: "AND gate" };
  assert(matchScore(and, "and3") > matchScore(and, "and"), "a sized form ranks below a plain match");
  assertEquals(matchScore(and, "8"), -1);
});

Deno.test("findParts: best first, ties keep pane order, duplicate keys once", () => {
  const items = [
    { key: "type:nand_gate", name: "NAND", type: "nand_gate" }, { key: "type:and_gate", name: "AND", type: "and_gate" },
    { key: "type:and_gate", name: "AND", type: "and_gate" }, { key: "type:or_gate", name: "OR", type: "or_gate" },
  ];
  assertEquals(findParts(items, "and").map((i) => i.key), ["type:and_gate", "type:nand_gate"]);
  assertEquals(findParts(items, ""), []);
});

// ---- recents store ------------------------------------------------------------------------------------------------------

Deno.test("pushRecent: newest first, no duplicates, capped", () => {
  let r = [];
  for (const k of ["type:a", "type:b", "type:a", "type:c", "type:d", "type:e", "type:f", "type:g"]) r = pushRecent(r, k);
  assertEquals(r, ["type:g", "type:f", "type:e", "type:d", "type:c", "type:a"]);
  assertEquals(r.length, RECENT_MAX);
  assertEquals(pushRecent(["type:a"], null), ["type:a"]);
});

Deno.test("readRecents/writeRecents: corrupt, wrong-shaped or refused storage is an empty list, never a throw", () => {
  assertEquals(readRecents(memoryStore({ k: "{not json" }), "k"), []);
  assertEquals(readRecents(memoryStore({ k: '{"a":1}' }), "k"), []);
  assertEquals(readRecents(memoryStore({ k: '["type:and_gate", 3, "bogus", "module:m"]' }), "k"), ["type:and_gate", "module:m"]);
  assertEquals(readRecents(refusing, "k"), []);
  assertEquals(readRecents(null, "k"), []);
  assertEquals(writeRecents(refusing, "k", ["type:a"]), false);
  assertEquals(writeRecents(null, "k", ["type:a"]), false);
  const s = memoryStore();
  assertEquals(writeRecents(s, "k", ["type:a"]), true);
  assertEquals(s.data.k, '["type:a"]');
});

// ---- the pane -----------------------------------------------------------------------------------------------------------

Deno.test("pane: the box sits above the sections, labelled from strings; nothing shown before typing", () => {
  const t = setup();
  try {
    const box = t.$(".fe-find");
    assert(box && box.parent === t.$(".fe-palette"), "the box is in the pane, outside .fe-cats (the editor rewrites that)");
    assertEquals(t.$(".fe-find-input").getAttribute("aria-label"), W.findLabel);
    assertEquals(t.$(".fe-find-input").getAttribute("placeholder"), W.findPlaceholder);
    assert(t.$(".fe-find-results").hidden && t.$(".fe-recents").hidden && !t.$(".fe-cats").hidden);
  } finally { t.restore(); }
});

Deno.test("pane: typing filters across every section, hides the accordion, and leaves its open state alone", () => {
  const t = setup();
  try {
    const openBefore = t.$$(".fe-cat").map((d) => d.open);
    t.type("and");
    assertEquals(resultTypes(t), ["type:and_gate", "type:nand_gate"]);
    assert(t.$(".fe-cats").hidden, "the sections hide while searching");
    assertEquals(t.$(".fe-find-status").textContent, "2 found");
    t.type("alu");
    assertEquals(resultTypes(t), ["preset:alu"]);
    t.type("4:1 mux");
    assertEquals(resultTypes(t), ["type:mux"]);
    t.type("zzz");
    assertEquals(resultTypes(t), []);
    assertEquals(t.$(".fe-find-status").textContent, "No element matches “zzz”");
    t.type("");
    assert(!t.$(".fe-cats").hidden && t.$(".fe-find-results").hidden);
    assertEquals(t.$$(".fe-cat").map((d) => d.open), openBefore, "no section was opened or closed");
  } finally { t.restore(); }
});

Deno.test("pane: a result is a copy of the tile, so the editor's handler places it; families keep their popover flag", () => {
  const t = setup();
  try {
    t.type("and");
    const hit = t.$(".fe-find-results [data-type]");
    assertEquals(hit.getAttribute("aria-haspopup"), "dialog");
    assertEquals(hit.getAttribute("data-tip"), "AND gate, 2 to 8 inputs");
    assertEquals(hit.querySelector("span").textContent, "AND");
    hit.fire("click", { detail: 1 });
    assertEquals(t.placed, ["and_gate"]);
    t.type("half");
    assert(t.$(".fe-find-results [data-module]").disabled, "a module that cannot go here stays disabled");
  } finally { t.restore(); }
});

Deno.test("keyboard: Enter places the first match; Escape clears; Down enters results; arrows move; Up from the first returns", () => {
  const t = setup();
  try {
    const input = t.$(".fe-find-input");
    t.type("and");
    withClick(t.$(".fe-find-results [data-type]"));
    const enter = t.key(input, "Enter");
    assert(enter.stopped && enter.prevented);
    assertEquals(t.placed, ["and_gate"]);
    t.key(input, "ArrowDown");
    const [first, second] = t.$$(".fe-find-results [data-type]");
    assert(t.doc.activeElement === first, "focus");
    t.key(first, "ArrowRight");
    assert(t.doc.activeElement === second, "focus");
    t.key(second, "ArrowLeft");
    assert(t.doc.activeElement === first, "focus");
    t.key(first, "ArrowUp");
    assert(t.doc.activeElement === input, "focus");
    const esc = t.key(first, "Escape");
    assert(!esc.stopped, "Escape on a tile stays the editor's (it cancels placing)");
    const clear = t.key(input, "Escape");
    assert(clear.stopped && input.value === "" && !t.$(".fe-cats").hidden);
    const single = t.key(input, "w");
    assert(single.stopped, "single-key editor commands stay quiet while typing");
  } finally { t.restore(); }
});

Deno.test("keyboard: Enter with nothing found, or on a disabled first match, places nothing", () => {
  const t = setup();
  try {
    t.type("zzz");
    t.key(t.$(".fe-find-input"), "Enter");
    t.type("half_adder");
    withClick(t.$(".fe-find-results [data-module]"));
    t.key(t.$(".fe-find-input"), "Enter");
    assertEquals(t.placed, []);
  } finally { t.restore(); }
});

Deno.test("recents: chosen tiles show newest first, persist per viewer, and survive a reload", () => {
  const store = memoryStore();
  let t = setup({ store });
  try {
    t.$('.fe-cats [data-type="or_gate"]').fire("click", { detail: 1 });
    t.$('.fe-cats [data-preset="alu"]').fire("click", { detail: 1 });
    assertEquals(recentTypes(t), ["preset:alu", "type:or_gate"]);
    assert(!t.$(".fe-recents").hidden);
    assertEquals(JSON.parse(store.data["figure-editor/palette-recents"]), ["preset:alu", "type:or_gate"]);
    t.$('.fe-recents [data-type="or_gate"]').fire("click", { detail: 1 });
    assertEquals(t.placed, ["or_gate", "alu", "or_gate"], "a recent tile places like the original");
    assertEquals(recentTypes(t), ["preset:alu", "type:or_gate"], "the row is not redrawn under the tile just pressed");
    assertEquals(t.api.recents(), ["type:or_gate", "preset:alu"]);
    t.$('.fe-cats [data-module="half_adder"]').fire("click", { detail: 1 });
    assertEquals(t.api.recents(), ["type:or_gate", "preset:alu"], "a disabled tile is not remembered");
  } finally { t.restore(); }
  t = setup({ store });
  try { assertEquals(recentTypes(t), ["type:or_gate", "preset:alu"]); } finally { t.restore(); }
});

Deno.test("recents: hidden while searching; Down from an empty box enters the row", () => {
  const t = setup({ store: memoryStore({ "figure-editor/palette-recents": '["type:mux"]' }) });
  try {
    assertEquals(recentTypes(t), ["type:mux"]);
    t.type("or");
    assert(t.$(".fe-recents").hidden);
    t.type("");
    assert(!t.$(".fe-recents").hidden);
    t.key(t.$(".fe-find-input"), "ArrowDown");
    assert(t.doc.activeElement === t.$(".fe-recents [data-type]"), "focus");
  } finally { t.restore(); }
});

Deno.test("recents: a remembered element gone from the pane is skipped, and comes back if the pane offers it again", () => {
  const t = setup({ store: memoryStore({ "figure-editor/palette-recents": '["module:gone","type:nand_gate","type:mux2"]' }) });
  try {
    assertEquals(recentTypes(t), ["type:nand_gate"]);
    // The editor redraws its tiles (renderPalette): the observer refreshes the row and any search.
    t.$(".fe-cats").innerHTML = tile('data-type="mux2"', "MUX 2:1", "superseded, in use");
    t.type("mux");
    t.observer().fn();
    assertEquals(resultTypes(t), ["type:mux2"]);
    t.type("");
    assertEquals(recentTypes(t), ["type:mux2"]);
  } finally { t.restore(); }
});

Deno.test("recents: storage that refuses still gives search and an in-session row", () => {
  const t = setup({ store: refusing });
  try {
    t.$('.fe-cats [data-type="nand_gate"]').fire("click", { detail: 1 });
    assertEquals(recentTypes(t), ["type:nand_gate"]);
    t.type("nand");
    assertEquals(resultTypes(t), ["type:nand_gate"]);
  } finally { t.restore(); }
});

Deno.test("lifetime: the observer on the tiles is given back by dispose", () => {
  const t = setup();
  assert(t.observer(), "observing the tiles");
  t.life.dispose();
  assertEquals(t.observer(), null);
  t.restore();
});

Deno.test("no pane (an embed without Elements): paletteFind does nothing", () => {
  const doc = fakeDocument(), el = doc.createElement("div");
  el.innerHTML = `<div class="fe"></div>`;
  assertEquals(paletteFind(el, { store: null }), null);
});

// The pane is drawn by the Schematic Editor; these are the hooks paletteFind relies on. If one moves, this fails.
Deno.test("app.js still draws the Elements pane as paletteFind expects", () => {
  const app = Deno.readTextFileSync(new URL("../../schematic-editor/src/app.js", import.meta.url));
  assert(/cls: "fe-palette fe-pane"[^\n]*<div class="fe-cats"><\/div>/.test(app), "pane .fe-palette holds an empty .fe-cats");
  assert(/\$\("\.fe-palette \.fe-cats"\)\.innerHTML = /.test(app), "renderPalette rewrites .fe-cats only");
  assert(/data-type="\$\{esc\(t\)\}"[^\n]*<span>\$\{esc\(partName\(t\)\)\}<\/span>/.test(app), "a tile carries data-type and its name in a span");
  assert(/root\.querySelector\("\.fe-palette"\)\.addEventListener\("click"/.test(app), "the pane's click handler places tiles");
});
