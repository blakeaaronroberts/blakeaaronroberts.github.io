// MARP M2.6: the Edit drawer through interface 1. A change redraws only the blocks that name the source; Replace source checks
// the file; the drawer's storage keys are its own.
// Run: quarto run tools/slides/test/run.js

import { Marp } from "../src/third_party/marp/marp.js";
import { createDeck, figureKey } from "../src/deck.js";
import { connectEdit, EDIT_STORAGE, invalidate, replaceSource } from "../src/edit.js";
import { changeEvent, emitter } from "../../shared/src/tool.js";
import { parseFigure } from "../../shared/src/figure-ref.js";
import { assert, assertEquals } from "../../schematic-editor/test/helpers.js";

const here = new URL(".", import.meta.url);
const circuit = await Deno.readTextFile(new URL("../../schematic-editor/examples/full-adder.json", here));
const theme = await Deno.readTextFile(new URL("../src/marp-theme.css", here));
const ref = (t) => parseFigure(t).ref;
const wave = JSON.stringify({ signal: [{ name: "A", wave: "01" }] });

Deno.test("a change to one source redraws only the blocks that name it", () => {
  const deck = createDeck(Marp, theme);
  const md = "```figure\nsource: adder\nshow: kmap S\n```\n\n---\n\n```figure\nsource: adder\nshow: truth\n```\n\n---\n\n```figure\nsource: other\nshow: truth\n```\n\n---\n\n```circuit\nadder\n```\n\n---\n\n```circuit\nother\n```\n\n$x^2$\n";
  const first = deck.render(md);
  const drawn = new Map(first.needs.map((k) => [k, { html: "<img>", svg: "<svg/>" }]));
  assertEquals(deck.render(md, drawn).needs, [], "all drawn");
  const gone = invalidate(drawn, "adder");
  assertEquals(gone.length, 3, gone.join(" | "));   // two figure blocks and the circuit block
  const need = deck.render(md, drawn).needs;
  assertEquals(need.length, 3);
  assert(need.includes(figureKey(ref("source: adder\nshow: kmap S"))) && need.includes("C:adder"), need.join(" | "));
  assert(!need.includes(figureKey(ref("source: other\nshow: truth"))) && !need.includes("C:other") && !need.some((k) => k.startsWith("I:")), "others and maths stay drawn");
  assertEquals(invalidate(drawn, "adder.json"), [], "nothing left to remove; a name with .json is the same source");
});

/** A stand-in for the Workbench's interface 1: change events, save, load. Nothing else is touched. */
function fakeTool({ circuit: c = "c0", wavedrom = "w0" } = {}) {
  const bus = emitter({ origin: "figure-editor" }), state = { circuit: c, wavedrom };
  const calls = [];
  return {
    calls, state, bus,
    load: (f, t) => { calls.push(["load", f]); state[f] = t; return { shown: true }; },   // a load never echoes
    save: (f) => { calls.push(["save", f]); return state[f]; },
    on: bus.on, off: bus.off,
    edit: (t) => { state.circuit = t; bus.emit("change", changeEvent("circuit", t)); },
  };
}

Deno.test("the drawer passes each circuit change to the deck, once, and nothing else", () => {
  const tool = fakeTool(), got = [];
  const link = connectEdit(tool, { wavedrom: false, onSource: (kind, text) => got.push([kind, text]) });
  tool.edit("c1"); tool.edit("c1"); tool.edit("c2");
  tool.bus.emit("change", changeEvent("wavedrom", "x"));   // a format the deck reads through flush, not events
  assertEquals(got, [["circuit", "c1"], ["circuit", "c2"]]);
  link.stop();
  tool.edit("c3");
  assertEquals(got.length, 2, "stopped");
  assert(tool.calls.every(([verb]) => verb === "save" || verb === "load"), "only interface 1 calls");
});

Deno.test("flush reads the timing source (it emits no event) when one was attached, and only then", () => {
  const withWave = fakeTool({ wavedrom: wave }), got = [];
  const a = connectEdit(withWave, { wavedrom: true, onSource: (k, t) => got.push([k, t]) });
  a.flush(); assertEquals(got, [], "unchanged");
  const changed = JSON.stringify({ signal: [{ name: "A", wave: "0110" }] });
  withWave.state.wavedrom = changed;
  a.flush(); a.flush();
  assertEquals(got, [["wavedrom", changed]], "once");
  withWave.state.wavedrom = "not json";
  a.flush();
  assertEquals(got.length, 1, "a text that is not a timing diagram is not taken");
  // none attached: whatever the drawer's own timing pane holds is not written into the deck
  const none = fakeTool({ wavedrom: wave }), got2 = [];
  connectEdit(none, { wavedrom: false, onSource: (k, t) => got2.push([k, t]) }).flush();
  assertEquals(got2, []);
  // flush also catches a circuit change whose event was missed
  const miss = fakeTool(), got3 = [];
  const m = connectEdit(miss, { wavedrom: false, onSource: (k, t) => got3.push([k, t]) });
  miss.state.circuit = "c9"; m.flush();
  assertEquals(got3, [["circuit", "c9"]]);
});

Deno.test("Replace source: a circuit or a timing diagram is taken, anything else is refused with a reason", () => {
  assertEquals(replaceSource(circuit).kind, "circuit");
  assertEquals(replaceSource(wave).kind, "wavedrom");
  for (const bad of ["{", "[]", JSON.stringify({ schema: "other/1" }), ""]) assert(replaceSource(bad).error, `refused: ${bad}`);
  assertEquals(replaceSource(circuit).text, circuit, "kept as given, not reformatted");
});

Deno.test("the drawer's browser storage is its own: no key of it begins with, or is begun by, another tool's", async () => {
  const mine = [EDIT_STORAGE.storage, EDIT_STORAGE.timingStorage, "slides-draft-v1"];
  assert(mine.every((p) => /^slides[-/]/.test(p)), mine.join(" "));
  assert(EDIT_STORAGE.storage !== EDIT_STORAGE.timingStorage, "two prefixes");
  const others = new Set(["figure-editor/", "timing-diagram/", "schematic-editor/", "embed/figure-editor/", "embed/timing-diagram/"]);
  const root = new URL("../../", here);
  async function walk(dir) {
    for await (const e of Deno.readDir(dir)) {
      const u = new URL(e.name + (e.isDirectory ? "/" : ""), dir);
      if (e.isDirectory) { if (!/^(slides|node_modules|third_party|model|test)$/.test(e.name)) await walk(u); }
      else if (/\.(js|qmd)$/.test(e.name)) for (const m of (await Deno.readTextFile(u)).matchAll(/(?:storage|timingStorage|PREFIX|prefix)\s*[:=]\s*["'`]([a-z][^"'`$]*\/)["'`]/gi)) others.add(m[1]);
    }
  }
  await walk(root);
  for (const m of mine) for (const o of others) assert(!m.startsWith(o) && !o.startsWith(m), `${m} clashes with ${o}`);
  assert(others.size >= 5, "the scan found the other tools' prefixes");
});
