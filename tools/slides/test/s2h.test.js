// SLIDES2 S2h: data-loss fixes. Run: quarto run tools/slides/test/run.js
import { openLibrary } from "../../shared/src/library.js";
import { updateReferences } from "../src/cite.js";
import { installLibrary } from "../src/librarypane.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const BIB = "@article{alpha, author={A. Able}, title={T}, journal={J}, year={2001}}\n";

/** Just enough DOM for the Library list: each row remembers its buttons' listeners. */
function pane(library, deck, { ask = () => true, key = "k" } = {}) {
  const el = () => { const kids = new Map(); return { listeners: {}, addEventListener(t, f) { this.listeners[t] = f; }, querySelector(s) { if (!kids.has(s)) kids.set(s, el()); return kids.get(s); } }; };
  globalThis.document = { createElement: el };
  let rows = [];
  const list = { replaceChildren: (...r) => { rows = r; } };
  const box = { querySelector: (s) => (s === "ul" ? list : {}) };
  const made = [], said = [];
  const lib = installLibrary({ box, library, key, deck, ask, say: (m) => said.push(m), insert: (t) => made.push(t), figure: (n, v) => made.push(`${v}:${n}`), changed: () => {} });
  const press = async (i, sel) => { await lib.refresh(); await rows[i].querySelector(sel).listeners.click(); await new Promise((r) => setTimeout(r, 10)); };
  return { lib, press, made, said };
}
const deck = () => ({ attached: new Map(), waves: new Map(), images: new Map(), taken: new Map() });
const lib = () => openLibrary({ indexedDB: null });

Deno.test("Update asks before it overwrites a copy edited in the deck", async () => {
  const l = lib(), d = deck();
  let answer = false, asked = 0;
  const p = pane(l, d, { ask: () => (asked++, answer) });
  await l.put({ name: "ha", kind: "circuit", source: "1" });
  await p.press(0, "[data-lib-insert]");
  await l.put({ name: "ha", kind: "circuit", source: "2" });
  d.attached.set("ha", "mine"); d.attached.set("ha.json", "mine");
  await p.press(0, "[data-lib-update]");
  assert(asked === 1 && d.attached.get("ha") === "mine", "overwritten");
  answer = true;
  await p.press(0, "[data-lib-update]");
  assert(d.attached.get("ha") === "2");
  await l.put({ name: "ha", kind: "circuit", source: "3" });
  await p.press(0, "[data-lib-update]");
  assert(asked === 2 && d.attached.get("ha") === "3", "an unedited copy needs no question");
});

Deno.test("Update references keeps the user's own #number link lines", () => {
  const r = updateReferences("# A\n\n[intro]: #2\n\nSee [go][intro] [@alpha].\n", BIB);
  assert(r.deck.includes("[intro]: #2"), r.deck);
  const again = updateReferences(r.deck, BIB);
  assert(again.deck.match(/\[alpha\]: #/g).length === 1 && again.deck.includes("[intro]: #2"), again.deck);
});

Deno.test("Insert keeps a different same-named file and renames the new one", async () => {
  const l = lib(), d = deck(), p = pane(l, d);
  await l.put({ name: "ha", kind: "circuit", source: "lib" });
  d.attached.set("ha", "mine"); d.attached.set("ha.json", "mine");
  await p.press(0, "[data-lib-insert]");
  assert(d.attached.get("ha") === "mine" && d.attached.get("ha_2") === "lib" && p.made.at(-1) === "circuit:ha_2", p.made.join());
  await p.press(0, "[data-lib-insert]");
  assert(p.made.at(-1) === "circuit:ha_2" && !d.attached.has("ha_3"), "the same copy is used again");
});

Deno.test("a code fence that shows the references class keeps its slide", () => {
  const r = updateReferences("# A\n\n[@alpha]\n\n---\n\n# How\n\n```md\n<!-- _class: references -->\n```\n", BIB);
  assert(r.deck.includes("# How") && r.deck.includes("```md"), r.deck);
});

Deno.test("two tabs keep each other's files", async () => {
  const l = lib(), a = deck(), b = deck(), pa = pane(l, a), pb = pane(l, b);
  await pa.lib.restore(); await pb.lib.restore();
  a.images.set("a.png", "data:a"); await pa.lib.keep();
  b.images.set("b.png", "data:b"); await pb.lib.keep();
  let names = (await l.getState("k")).images.map((x) => x[0]).sort().join();
  assert(names === "a.png,b.png", names);
  a.images.delete("a.png"); await pa.lib.keep();
  names = (await l.getState("k")).images.map((x) => x[0]).join();
  assert(names === "b.png", "a removal is kept: " + names);
});
