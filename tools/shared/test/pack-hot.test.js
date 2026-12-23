// PERF3: loadPack({hot: true}) loads the hot set (approved default types, not_gate, mux types), then the rest in idle
// chunks of 8 files; drafts and superseded entries are never fetched unless drafts are asked for. Counted reader.
import { loadPack } from "../src/editor/symbols/pack.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const base = new URL("../../schematic-editor/symbol-pack/", import.meta.url);
const readFile = (p) => Deno.readTextFile(new URL(p, base));
const index = JSON.parse(await readFile("index.json"));
const isDefault = (e) => !e.variant || Object.keys(e.variant).length === 0;
const HOT_TYPES = new Set(["not_gate", "mux", "demux", "mux2"]);
const approved = (e) => e.status === "approved" && !e.superseded_by;

function counted() {
  const log = [];
  const read = async (p) => { log.push(p); return readFile(p); };
  return { read, log };
}
// the idle chunk reads real files, so wait for the next idle callback to be scheduled rather than a timer tick
const until = (f) => new Promise((r) => { const t = () => (f() ? r() : setTimeout(t, 2)); t(); });

Deno.test("PERF3: hot load fetches only the hot set (plus index and theme), no draft files", async () => {
  const { read, log } = counted();
  const idle = [];
  await loadPack(read, { hot: true, idle: (cb) => idle.push(cb) });
  const hot = index.elements.filter((e) => isDefault(e) && (approved(e) || HOT_TYPES.has(e.type)));
  const want = new Set(hot.flatMap((e) => [e.json, e.svg]));
  const got = new Set(log);
  for (const f of want) assert(got.has(f), `hot file not fetched: ${f}`);
  for (const f of got) assert(want.has(f) || f === "index.json" || f === index.theme, `fetched outside hot set: ${f}`);
  assert(hot.length < index.elements.length / 2, `hot set should be small: ${hot.length} of ${index.elements.length}`);
  assert(!log.some((f) => f.startsWith("draft") || index.elements.some((e) => (e.json === f) && e.status !== "approved")), "a draft file was fetched");
});

Deno.test("PERF3: complete() fetches the rest of the approved set, never drafts or superseded entries", async () => {
  const { read, log } = counted();
  const pack = await loadPack(read, { hot: true, idle: (cb) => setTimeout(cb, 0) });
  await pack.complete();
  const want = index.elements.filter(approved).flatMap((e) => [e.json, e.svg]);
  for (const f of want) assert(log.includes(f), `approved file not fetched: ${f}`);
  // the hot types are read even as drafts (not_gate, mux, demux, mux2 feed the buffer and mirrors)
  const drafts = index.elements.filter((e) => !approved(e) && !(isDefault(e) && HOT_TYPES.has(e.type)));
  assert(drafts.length > 0, "fixture has drafts");
  for (const e of drafts) assert(!log.includes(e.json) && !log.includes(e.svg), `draft/superseded fetched: ${e.json}`);
});

Deno.test("PERF3: a variant is absent until its idle chunk lands, and present after complete()", async () => {
  const { read } = counted();
  const pack = await loadPack(read, { hot: true, idle: (cb) => setTimeout(cb, 0) });
  const variant = index.elements.find((e) => approved(e) && !isDefault(e));
  assert(variant, "fixture has an approved variant");
  assert(pack.loaded(variant.json.replace(/\.json$/, "")) === false, "variant loaded at ready");
  assert(pack.def(variant.json.replace(/\.json$/, "")) === undefined, "defFor sees no def before its chunk");
  await pack.complete();
  assert(pack.loaded(variant.json.replace(/\.json$/, "")) === true, "variant loaded after complete");
});

Deno.test("PERF3: idle chunks are 8 files each and yield between chunks", async () => {
  const { read, log } = counted();
  const idle = [];
  const pack = await loadPack(read, { hot: true, idle: (cb) => idle.push(cb) });
  const atReady = log.length;
  assert(idle.length === 1, `one idle callback scheduled at ready: ${idle.length}`);
  idle.shift()();
  await until(() => idle.length === 1);
  assert(log.length - atReady <= 16, `chunk fetched ${log.length - atReady} files, max 8 elements = 16 reads`);
  assert(log.length > atReady, "the chunk fetched something");
  assert(idle.length === 1, "next chunk scheduled after this one lands");
  // run the rest: each chunk is scheduled only when the previous one has landed
  let finished = false;
  pack.complete().then(() => { finished = true; });
  while (!finished) { if (idle.length) idle.shift()(); await new Promise((r) => setTimeout(r, 2)); }
});

Deno.test("PERF3: the default load (no hot option) still resolves with every file, as before", async () => {
  const { read, log } = counted();
  const pack = await loadPack(read);
  assert(pack.loaded("and_gate") === true, "loaded");
  assert(log.some((f) => index.elements.some((e) => e.json === f && !approved(e))), "default load includes drafts");
  await pack.complete();
});
