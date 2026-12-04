// PX1.5: Open deck and Save deck read and write the `deck/` part of a project ZIP with the shared reader.
// Run: quarto run tools/slides/test/run.js
import { buildDeckZip, deckFiles, imageDataUrl, openDeckFiles, openDeckZip } from "../src/bundle.js";
import { buildProject, openProject } from "../../shared/src/project.js";
import { crc32, readZip, ZipError } from "../../shared/src/zip-read.js";
import { zipStore } from "../../shared/src/zip-write.js";
import { assert, assertEquals } from "../../schematic-editor/test/helpers.js";

const here = new URL(".", import.meta.url);
const circuit = await Deno.readTextFile(new URL("../../schematic-editor/examples/full-adder.json", here));
const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 255, 128, 7]);
const deck = (extra = {}) => ({
  markdown: "# Title\r\n\r\n```figure\nsource: adder\n```\n", circuits: new Map([["adder", circuit]]),
  waves: new Map(), images: new Map([["pic.png", imageDataUrl(png, "image/png")]]), ...extra,
});
const others = [
  { path: "circuit.json", role: "circuit", data: circuit },
  { path: "figures/adder.svg", role: "derived", data: "<svg xmlns='http://www.w3.org/2000/svg'/>" },
  { path: "simulator.json", role: "simulator", data: '{"a":1}\n' },
];
const asFiles = (d) => deckFiles(d).map((f) => ({ path: f.path, role: f.role, data: f.data }));
const entries = async (bytes) => new Map((await readZip(bytes)).files.map((f) => [f.name, f.data]));
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const refused = async (bytes, test) => { try { await openDeckZip(bytes); } catch (e) { test(e); return; } throw new Error("opened"); };

Deno.test("a deck inside a project opens and saves back byte for byte", async () => {
  const { bytes } = await buildProject({ name: "adder", tool: "workbench", author: "A. Student", files: [others[0], ...asFiles(deck()), others[1], others[2]] });
  const opened = await openDeckZip(bytes);
  assertEquals(opened.problems, []);
  assertEquals(opened.markdown, deck().markdown);
  assertEquals([...opened.circuits.keys()], ["adder"]);
  assert(same(await buildDeckZip(opened), bytes), "saved project differs");
});

Deno.test("saving a changed deck into an opened project keeps every other file untouched, in its place", async () => {
  const { bytes } = await buildProject({ name: "adder", files: [others[0], ...asFiles(deck()), others[1], others[2]] });
  const opened = await openDeckZip(bytes);
  opened.markdown += "\n---\n\nSecond\n";
  opened.images.set("new.png", imageDataUrl(png, "image/png"));
  const out = await buildDeckZip(opened), before = await entries(bytes), after = await entries(out);
  for (const o of others) assert(same(after.get(o.path), before.get(o.path)), `${o.path} changed`);
  assert(new TextDecoder().decode(after.get("deck/deck.md")).endsWith("Second\n"));
  assert(after.has("deck/images/new.png"));
  const re = await openProject(out);
  assert(re.ok && re.problems.length === 0, JSON.stringify(re.problems));
  assertEquals(re.manifest.files.map((f) => f.path), ["circuit.json", "deck/deck.md", "deck/sources/adder.json", "deck/images/new.png", "deck/images/pic.png", "figures/adder.svg", "simulator.json"]);
  assertEquals([re.manifest.name, re.manifest.tool], ["adder", "workbench"]);
  // opening the saved project again gives the same deck
  assertEquals((await openDeckZip(out)).markdown, opened.markdown);
});

Deno.test("a project's author and date stay; a deck file Slides does not read is kept", async () => {
  const { bytes } = await buildProject({ name: "p", author: "A. Student", date: "2026-01-02", files: [...asFiles(deck()), { path: "deck/notes.txt", role: "deck", data: "keep me" }] });
  const opened = await openDeckZip(bytes);
  assert(opened.problems.some((p) => p.includes("notes.txt")), opened.problems.join("|"));
  const out = await openProject(await buildDeckZip(opened));
  assertEquals([out.manifest.author, out.manifest.date], ["A. Student", "2026-01-02"]);
  assert(out.manifest.files.some((f) => f.path === "deck/notes.txt"));
});

Deno.test("Save deck writes a project: a deck ZIP opens as a project, and a deck ZIP from M2.6 still opens as a deck", async () => {
  const bytes = await buildDeckZip(deck()), p = await openProject(bytes);
  assert(p.ok && p.problems.length === 0, JSON.stringify(p.problems));
  assertEquals(p.manifest.files.map((f) => f.role), ["deck", "source", "image"]);
  assertEquals(p.manifest.tool, "slides");
  const old = await zipStore(deckFiles(deck()).map((f) => ({ name: f.path, data: f.data })));   // what M2.6 wrote: no project.json
  const back = await openDeckZip(old);
  assertEquals([back.markdown, [...back.circuits.keys()], [...back.images.keys()], back.problems, back.project], [deck().markdown, ["adder"], ["pic.png"], [], null]);
  assertEquals((await openProject(old)).problems[0].code, "no-manifest");   // the project reader says why
  assertEquals((await openDeckZip(await buildDeckZip(back))).markdown, deck().markdown);
});

Deno.test("refusals: shared ZipError codes for a bad ZIP, the project reader's codes for a bad project", async () => {
  await refused(new TextEncoder().encode("not a zip at all, not at all, no"), (e) => assert(e instanceof ZipError && e.code === "not-zip", String(e.code)));
  const good = await buildDeckZip(deck());
  await refused(good.slice(0, good.length - 30), (e) => assert(e instanceof ZipError && ["truncated", "not-zip"].includes(e.code), String(e.code)));
  await refused(await zipStore([{ name: "deck/inner.zip", data: good }]), (e) => assert(e.code === "nested", e.code));
  // a listed file changed after it was written
  const { bytes } = await buildProject({ name: "p", files: asFiles(deck()) });
  const raw = [...(await readZip(bytes)).files].map((f) => ({ name: f.name, data: f.name === "deck/deck.md" ? new TextEncoder().encode("# Changed\r\n\r\n```figure\nsource: adder\n```\n") : f.data }));
  await refused(await zipStore(raw), (e) => assert(e.code === "hash-mismatch" && /deck\/deck\.md/.test(e.message), e.code));
  // a project with no deck
  const { bytes: nodeck } = await buildProject({ name: "p", files: [others[0]] });
  await refused(nodeck, (e) => assert(e.code === "no-deck" && /deck\.md/.test(e.message), e.code));
  // a ZIP that is neither
  await refused(await zipStore([{ name: "readme.txt", data: "x" }]), (e) => assert(/deck\.md/.test(e.message), e.message));
  // a manifest that names a file outside the project
  const m = JSON.parse(new TextDecoder().decode((await readZip(bytes)).files.find((f) => f.name === "project.json").data));
  m.files[0].path = "../deck.md";
  await refused(await zipStore([{ name: "project.json", data: JSON.stringify(m) }]), (e) => assert(e.code === "unsafe-name", e.code));
});

Deno.test("limits are the shared ones: a bomb and too many entries are refused by their ZipError codes", async () => {
  const zeros = new Uint8Array(5 * 1024 * 1024);
  const packed = new Uint8Array(await new Response(new Blob([zeros]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer());
  const name = new TextEncoder().encode("deck/images/z.png");
  const l = new Uint8Array(30 + name.length), c = new Uint8Array(46 + name.length), e = new Uint8Array(22);
  const lv = new DataView(l.buffer), cv = new DataView(c.buffer), ev = new DataView(e.buffer), crc = crc32(zeros);
  lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(8, 8, true); lv.setUint32(14, crc, true); lv.setUint32(18, packed.length, true); lv.setUint32(22, zeros.length, true); lv.setUint16(26, name.length, true); l.set(name, 30);
  cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(10, 8, true); cv.setUint32(16, crc, true); cv.setUint32(20, packed.length, true); cv.setUint32(24, zeros.length, true); cv.setUint16(28, name.length, true); c.set(name, 46);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, 1, true); ev.setUint16(10, 1, true); ev.setUint32(12, c.length, true); ev.setUint32(16, l.length + packed.length, true);
  await refused(Uint8Array.from([...l, ...packed, ...c, ...e]), (x) => assert(x instanceof ZipError && x.code === "ratio", String(x.code)));
  const many = await zipStore(Array.from({ length: 501 }, (_, i) => ({ name: `deck/images/p${i}.png`, data: "x" })));
  await refused(many, (x) => assert(x.code === "too-many", String(x.code)));
});

Deno.test("a folder opens with no project, so a later save is a plain deck", async () => {
  const back = await openDeckFiles(deckFiles(deck()).map((f) => ({ name: f.path.replace(/^deck\//, ""), data: f.data })));
  assert(!("project" in back));
  const out = await openProject(await buildDeckZip(back));
  assertEquals(out.manifest.name, "deck");
});

Deno.test("an oversize File is refused from its size, before arrayBuffer is called", async () => {
  let read = 0;
  const big = { size: 10 ** 12, arrayBuffer: () => { read++; return Promise.resolve(new ArrayBuffer(0)); } };
  try { await openDeckZip(big); assert(false, "should refuse"); }
  catch (e) { assert(e instanceof ZipError); assertEquals(e.code, "too-large"); }
  assertEquals(read, 0);
});

Deno.test("a File opens as a deck the same as its bytes", async () => {
  const bytes = await buildDeckZip(deck());
  const d = await openDeckZip(new File([bytes], "d.zip"));
  assertEquals(d.markdown, (await openDeckZip(bytes)).markdown);
});
