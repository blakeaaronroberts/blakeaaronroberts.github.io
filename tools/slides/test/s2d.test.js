// SLIDES2 S2d: the Library list's deck side. Run: quarto run tools/slides/test/run.js
import { openLibrary } from "../../shared/src/library.js";
import { copyIn, filesOf, holds, isNewer, restoreFiles } from "../src/librarypane.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const deck = () => ({ attached: new Map(), waves: new Map(), images: new Map(), taken: new Map() });
const lib = () => openLibrary({ indexedDB: null });

Deno.test("copying a circuit into the deck puts its source under both names", async () => {
  const d = deck(), r = await lib().put({ name: "ha", kind: "circuit", source: "{}" });
  assert(!holds(r, d));
  copyIn(r, d);
  assert(d.attached.get("ha") === "{}" && d.attached.get("ha.json") === "{}" && holds(r, d));
});

Deno.test("newer is shown only after the library changes, and never changes the deck", async () => {
  const d = deck(), l = lib(), a = await l.put({ name: "ha", kind: "circuit", source: "1" });
  copyIn(a, d);
  assert(!isNewer(a, d));
  const b = await l.put({ name: "ha", kind: "circuit", source: "2" });
  assert(isNewer(b, d) && d.attached.get("ha") === "1", "not automatic");
  copyIn(b, d);
  assert(!isNewer(b, d) && d.attached.get("ha") === "2");
});

Deno.test("a source attached by hand is never called older", async () => {
  const d = deck(), r = await lib().put({ name: "ha", kind: "circuit", source: "2" });
  d.attached.set("ha", "1");
  assert(!isNewer(r, d));
});

Deno.test("a drawing is kept as a picture", async () => {
  const d = deck(), r = await lib().put({ name: "map", kind: "svg", svg: "<svg/>" });
  copyIn(r, d);
  assert(d.images.get("map.svg").startsWith("data:image/svg+xml;base64,"));
});

Deno.test("attached files and pictures survive a store and a read", async () => {
  const d = deck(), l = lib();
  d.attached.set("a.json", "1"); d.attached.set("a", "1"); d.waves.set("a.json", "w"); d.waves.set("a", "w"); d.images.set("p.png", "data:x"); d.taken.set("circuit:a", "h");
  await l.setState("k", filesOf(d));
  const back = deck();
  restoreFiles(await l.getState("k"), back);
  assert(back.attached.get("a.json") === "1" && back.waves.get("a") === "w" && back.images.get("p.png") === "data:x" && back.taken.get("circuit:a") === "h");
});
