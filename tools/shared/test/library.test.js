// SLIDES2 S2d: the figure library. Run: quarto run tools/shared/test/run.js
import { cleanName, LIBRARY_DB, openLibrary } from "../src/library.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const plain = { location: { search: "" }, document: { documentElement: { classList: { contains: () => false } } } };
const embed = { location: { search: "?embed" } };

Deno.test("put, get, list and remove; a record has a hash and a time", async () => {
  const lib = openLibrary({ win: plain, indexedDB: null });
  const a = await lib.put({ name: "Half Adder.json", kind: "circuit", source: "{}", svg: "<svg/>" });
  assert(a.name === "Half_Adder" && a.hash.length === 64 && a.updated > 0, JSON.stringify(a));
  await lib.put({ name: "Half Adder", kind: "wavedrom", source: "{\"signal\":[]}" });
  assert((await lib.list()).length === 2, "same name, two kinds");
  const b = await lib.put({ name: "Half_Adder", kind: "circuit", source: "{\"a\":1}", svg: "<svg/>" });
  assert(b.hash !== a.hash && (await lib.get("circuit", "Half Adder")).source === "{\"a\":1}", "replaced");
  await lib.remove("circuit", "Half_Adder");
  assert((await lib.list()).length === 1 && (await lib.get("circuit", "Half_Adder")) === null, "removed");
});

Deno.test("state is kept by key; an unnamed record is refused", async () => {
  const lib = openLibrary({ win: plain, indexedDB: null });
  assert((await lib.getState("k")) === null);
  await lib.setState("k", { a: [1] });
  assert((await lib.getState("k")).a[0] === 1);
  let refused = false;
  try { await lib.put({ name: "", kind: "circuit", source: "x" }); } catch { refused = true; }
  assert(refused);
  assert(cleanName("a b/c.JSON") === "a_b_c");
});

Deno.test("an embed uses its own database", () => {
  assert(openLibrary({ win: plain, indexedDB: null }).database === LIBRARY_DB);
  assert(openLibrary({ win: embed, indexedDB: null }).database === `embed/${LIBRARY_DB}`);
  assert(openLibrary({ win: plain, indexedDB: null, own: true }).database === `embed/${LIBRARY_DB}`);
});
