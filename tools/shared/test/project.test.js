// PX1.1: the project file (src/project.js) and the safe ZIP reader (src/zip-read.js).
// Run: quarto run tools/shared/test/run.js. The archiver fixture was made once by Info-ZIP (deflated and stored entries) and is committed.
import { readZip, ZipError, crc32, ZIP_LIMITS } from "../src/zip-read.js";
import { buildProject, openProject, checkProject, versionStatus, sha256Hex, STORAGE_KEYS, NEVER_EXPORTED, FORMAT } from "../src/project.js";
import { zipStore } from "../src/zip-write.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const enc = new TextEncoder(), dec = new TextDecoder();
async function rejects(p, code) {
  try { await p; } catch (e) { assert(e instanceof ZipError, `not a ZipError: ${e}`); eq(e.code, code, "code"); return e; }
  throw new Error(`did not reject (wanted ${code})`);
}
async function deflate(bytes) {
  const s = new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

/** A raw ZIP writer for hostile cases. Each entry: { name, data, packed?, method?, flags?, csize?, usize?, crc?, disk? }. */
function rawZip(entries, { eocd = {}, cut = 0 } = {}) {
  const parts = [], central = [];
  let off = 0;
  for (const e of entries) {
    const name = enc.encode(e.name), data = e.data ?? new Uint8Array(0), packed = e.packed ?? data;
    const method = e.method ?? 0, flags = e.flags ?? 0;
    const csize = e.csize ?? packed.length, usize = e.usize ?? data.length, crc = e.crc ?? crc32(data);
    const l = new Uint8Array(30 + name.length), lv = new DataView(l.buffer);
    lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, flags, true); lv.setUint16(8, method, true);
    lv.setUint32(14, crc, true); lv.setUint32(18, csize, true); lv.setUint32(22, usize, true); lv.setUint16(26, name.length, true); l.set(name, 30);
    const c = new Uint8Array(46 + name.length), cv = new DataView(c.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, flags, true); cv.setUint16(10, method, true);
    cv.setUint32(16, crc, true); cv.setUint32(20, csize, true); cv.setUint32(24, usize, true); cv.setUint16(28, name.length, true);
    cv.setUint16(34, e.disk ?? 0, true); cv.setUint32(42, off, true); c.set(name, 46);
    parts.push(l, packed); central.push(c); off += l.length + packed.length;
  }
  const dirSize = central.reduce((n, c) => n + c.length, 0);
  const end = new Uint8Array(22), ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(4, eocd.disk ?? 0, true); ev.setUint16(8, eocd.count ?? entries.length, true);
  ev.setUint16(10, eocd.count ?? entries.length, true); ev.setUint32(12, dirSize, true); ev.setUint32(16, off, true);
  const all = [...parts, ...central, end], out = new Uint8Array(all.reduce((n, p) => n + p.length, 0));
  let at = 0; for (const p of all) { out.set(p, at); at += p.length; }
  return cut ? out.subarray(0, out.length - cut) : out;
}
const txt = (name, s) => ({ name, data: enc.encode(s) });

const CIRCUIT = JSON.stringify({ format: "circuit/0.4", id: "full-adder", parts: [] });
const TIMING = JSON.stringify({ signal: [{ name: "clk", wave: "p...." }] });
const sample = (extra = {}) => buildProject({ name: "full-adder", date: "2026-12-04", files: [
  { path: "circuit.json", role: "circuit", data: CIRCUIT }, { path: "timing.json", role: "timing", data: TIMING },
  { path: "figures/circuit.svg", role: "derived", data: "<svg/>" }, { path: "deck/deck.md", role: "deck", data: "# One\n" }], ...extra });

Deno.test("round trip: build then open gives the same files, hashes and manifest", async () => {
  const { manifest, bytes } = await sample();
  eq(manifest.format, FORMAT);
  const r = await openProject(bytes);
  assert(r.ok, JSON.stringify(r.problems));
  eq(r.manifest, manifest);
  eq(dec.decode(r.files.get("circuit.json")), CIRCUIT);
  eq(dec.decode(r.files.get("deck/deck.md")), "# One\n");
  eq(r.parts.map((p) => [p.path, p.status]), [["circuit.json", "ready"], ["timing.json", "ready"], ["figures/circuit.svg", "ignored"], ["deck/deck.md", "ready"]]);
  assert(!r.files.has("figures/circuit.svg"), "derived files are never read back");
  eq(manifest.files[0].sha256, await sha256Hex(enc.encode(CIRCUIT)));
  eq((await sample()).bytes, bytes, "building twice gives the same bytes");
});

Deno.test("build: no machine details, no author unless given, bad names and roles refused", async () => {
  const { manifest, bytes } = await sample();
  assert(!("author" in manifest), "no author unless typed");
  const { files } = await readZip(bytes);
  for (const f of files) { const t = dec.decode(f.data); assert(!/[A-Za-z]:\\|\/Users\/|\/home\/|@/.test(t), `${f.name} holds a path or address`); }
  eq((await sample({ author: "A. Student" })).manifest.author, "A. Student");
  for (const bad of [{ name: "x", author: "C:\\Users\\a" }, { name: "/Users/a/x" }]) { let t = false; try { await sample(bad); } catch { t = true; } assert(t, "local path refused"); }
  for (const files of [[{ path: "../a.json", role: "circuit", data: "" }], [{ path: "a.json", role: "nope", data: "" }], [{ path: "project.json", role: "circuit", data: "" }],
    [{ path: "a.json", role: "circuit", data: "" }, { path: "A.json", role: "timing", data: "" }]]) {
    let t = false; try { await buildProject({ name: "x", files }); } catch { t = true; } assert(t, `refused ${files[0].path}`);
  }
});

Deno.test("a hash mismatch is refused, naming the file", async () => {
  const { manifest } = await sample();
  const swapped = [txt("project.json", JSON.stringify(manifest)), txt("circuit.json", CIRCUIT.replace("full", "half")), txt("timing.json", TIMING), txt("figures/circuit.svg", "<svg/>"), txt("deck/deck.md", "# One\n")];
  const r = await openProject(rawZip(swapped));
  assert(!r.ok); eq(r.problems[0].code, "hash-mismatch"); assert(r.problems[0].message.includes("circuit.json")); eq(r.files.size, 0);
  const sameLength = [txt("project.json", JSON.stringify(manifest)), txt("circuit.json", CIRCUIT), txt("timing.json", TIMING.replace("p", "n")), txt("figures/circuit.svg", "<svg/>"), txt("deck/deck.md", "# One\n")];
  eq((await openProject(rawZip(sameLength))).problems[0].path, "timing.json", "same size, different bytes");
});

Deno.test("manifest problems: missing, unreadable, missing file, unsafe or duplicate listed names, bad entry", async () => {
  let r = await openProject(rawZip([txt("circuit.json", CIRCUIT)]));
  eq(r.problems[0].code, "no-manifest"); assert(r.problems[0].message.includes("circuit.json"), "names found are shown");
  eq((await openProject(rawZip([txt("project.json", "{nope")]))).problems[0].code, "bad-manifest");
  eq((await openProject(rawZip([txt("project.json", "[]")]))).problems[0].code, "bad-manifest");
  const h = await sha256Hex(enc.encode("x"));
  const man = (files, format = FORMAT) => txt("project.json", JSON.stringify({ format, name: "n", files }));
  const one = (path, extra = {}) => ({ path, role: "circuit", bytes: 1, sha256: h, ...extra });
  eq((await openProject(rawZip([man([one("a.json")])]))).problems[0].code, "missing-file");
  eq((await openProject(rawZip([man([one("../a.json")]), txt("a.json", "x")]))).problems[0].code, "unsafe-name");
  eq((await openProject(rawZip([man([one("a.json"), one("A.JSON")]), txt("a.json", "x")]))).problems[0].code, "duplicate");
  eq((await openProject(rawZip([man([one("a.json", { sha256: "zz" })]), txt("a.json", "x")]))).problems[0].code, "bad-manifest");
  eq((await openProject(rawZip([man([one("a.json")]), txt("a.json", "x"), txt("stray.txt", "y")]))).unlisted, ["stray.txt"]);
});

Deno.test("an unknown role skips that part and opens the rest, said in the problems", async () => {
  const h = await sha256Hex(enc.encode("x"));
  const m = { format: FORMAT, name: "n", files: [{ path: "a.json", role: "circuit", bytes: 1, sha256: h }, { path: "b.dat", role: "hologram", bytes: 1, sha256: h }] };
  const r = await openProject(rawZip([txt("project.json", JSON.stringify(m)), txt("a.json", "x"), txt("b.dat", "x")]));
  assert(r.ok); eq(r.parts.map((p) => p.status), ["ready", "skipped"]); eq(r.problems[0].level, "part"); eq([...r.files.keys()], ["a.json"]);
});

Deno.test("manifest versions: newer major refused, newer minor opens, older opens, junk refused", async () => {
  eq(versionStatus("project/0.1").status, "current"); eq(versionStatus("project/0.0").status, "older");
  eq(versionStatus("project/0.2").status, "newer-minor"); eq(versionStatus("project/1.0").status, "newer");
  for (const f of ["project/x", "", null, 3, "circuit/0.4", "project/0.1.1"]) eq(versionStatus(f).status, "unknown", String(f));
  const at = async (format) => openProject(rawZip([txt("project.json", JSON.stringify({ format, name: "n", files: [] }))]));
  eq((await at("project/1.0")).problems[0].code, "format-newer");
  assert((await at("project/1.0")).problems[0].message.includes("newer than this tool reads"));
  eq((await at("project/9.9")).ok, false);
  const minor = await at("project/0.2"); assert(minor.ok); eq(minor.version.status, "newer-minor");
  const older = await at("project/0.0"); assert(older.ok); eq(older.version.status, "older");
  eq((await at("nonsense")).problems[0].code, "format-unknown");
});

Deno.test("stored and deflated entries from a real archiver open, and the project checks out", async () => {
  const bytes = await Deno.readFile(new URL("./fixtures/archiver-project.zip", import.meta.url));
  const z = await readZip(bytes);
  const methods = Object.fromEntries(z.files.map((f) => [f.name, f.method]));
  eq(methods, { "project.json": 8, "circuit.json": 8, "timing.json": 8, "deck/deck.md": 0, "settings.json": 0 });
  const r = await openProject(bytes);
  assert(r.ok, JSON.stringify(r.problems));
  eq(r.parts.map((p) => p.status), ["ready", "ready", "ready", "ready"]);
  eq(dec.decode(r.files.get("deck/deck.md")), "# Slide one\n");
  assert(JSON.parse(dec.decode(r.files.get("circuit.json"))).parts.length === 61);
});

Deno.test("deflated entries written by this runtime read back; a stored empty file is fine", async () => {
  const data = enc.encode("abc".repeat(500));
  const z = await readZip(rawZip([{ name: "a.txt", data, packed: await deflate(data), method: 8 }, txt("empty.txt", "")]));
  eq(dec.decode(z.files[0].data), "abc".repeat(500)); eq(z.files[1].data.length, 0);
});

Deno.test("zip-slip and other unsafe names are refused", async () => {
  for (const name of ["../evil.txt", "a/../../evil.txt", "/abs.txt", "C:/win.txt", "c:evil.txt", "a\\b.txt", "a\0b.txt", "a//b.txt", "./a.txt", "dir/.."]) {
    const e = await rejects(readZip(rawZip([txt(name, "x")])), "unsafe-name"); assert(e.entry !== undefined);
  }
  const bad = rawZip([txt("abcd", "x")]); bad[bad.lastIndexOf(0x61)] = 0xff;   // the directory name is no longer valid UTF-8
  await rejects(readZip(bad), "unsafe-name");
});

Deno.test("duplicate names are refused, including by case", async () => {
  await rejects(readZip(rawZip([txt("a.txt", "1"), txt("a.txt", "2")])), "duplicate");
  await rejects(readZip(rawZip([txt("a.txt", "1"), txt("A.TXT", "2")])), "duplicate");
});

Deno.test("encrypted entries are refused (flag bit 0 and strong encryption bit 6)", async () => {
  await rejects(readZip(rawZip([{ ...txt("a.txt", "x"), flags: 1 }])), "encrypted");
  await rejects(readZip(rawZip([{ ...txt("a.txt", "x"), flags: 0x40 }])), "encrypted");
});

Deno.test("multi-disk, ZIP64, odd methods, and nested archives are refused", async () => {
  await rejects(readZip(rawZip([txt("a.txt", "x")], { eocd: { disk: 1 } })), "multi-disk");
  await rejects(readZip(rawZip([{ ...txt("a.txt", "x"), disk: 1 }])), "multi-disk");
  await rejects(readZip(rawZip([txt("a.txt", "x")], { eocd: { count: 0xffff } })), "unsupported");
  await rejects(readZip(rawZip([{ ...txt("a.txt", "x"), method: 12 }])), "unsupported");
  await rejects(readZip(rawZip([txt("inner.zip", "x")])), "nested");
  await rejects(readZip(rawZip([txt("looks-like-text.txt", "x")].map((e) => ({ ...e, data: rawZip([txt("a", "b")]) })))), "nested");
});

Deno.test("zip bombs: ratio, a lying header, per-entry, total and entry-count limits", async () => {
  const zeros = new Uint8Array(5 * 1024 * 1024), packed = await deflate(zeros);
  assert(packed.length < zeros.length / 100, "fixture is a real bomb");
  await rejects(readZip(rawZip([{ name: "z.bin", data: zeros, packed, method: 8 }])), "ratio");
  // header claims 100 bytes (inside the ratio) but the stream expands to 5 MB: the declared size is the cap
  await rejects(readZip(rawZip([{ name: "z.bin", data: zeros, packed, method: 8, usize: 100, csize: packed.length, crc: 0 }])), "ratio");
  const ok = Uint8Array.from({ length: 4000 }, (_, i) => (i * 2654435761 >>> 13) & 255), okp = await deflate(ok);
  await rejects(readZip(rawZip([{ name: "a.txt", data: ok, packed: okp, method: 8 }]), { entry: 1000 }), "too-large");
  await rejects(readZip(rawZip([{ name: "a.txt", data: ok, packed: okp, method: 8 }, { name: "b.txt", data: ok, packed: okp, method: 8 }]), { total: 5000 }), "too-large");
  await rejects(readZip(rawZip([txt("a", "1"), txt("b", "2"), txt("c", "3")]), { entries: 2 }), "too-many");
  await rejects(readZip(rawZip([txt("a", "1")]), { file: 10 }), "too-large");
  const big = rawZip(Array.from({ length: ZIP_LIMITS.entries + 1 }, (_, i) => txt(`f${i}`, "x")));
  await rejects(readZip(big), "too-many");
  eq((await readZip(rawZip([txt("a", "1")]), { entry: 10 ** 12 })).files.length, 1, "limits cannot be loosened");
  await rejects(readZip(rawZip([{ name: "a", data: new Uint8Array(1), usize: 30 * 1024 * 1024 }])), "too-large");
});

Deno.test("truncated, empty and non-ZIP files are refused", async () => {
  const good = rawZip([txt("a.txt", "hello"), txt("b.txt", "world")]);
  await rejects(readZip(new Uint8Array(0)), "not-zip");
  await rejects(readZip(enc.encode("just some text, not a zip file at all")), "not-zip");
  await rejects(readZip(good.subarray(0, 10)), "truncated");
  for (const cut of [1, 5, 22, 40]) await rejects(readZip(rawZip([txt("a.txt", "hello"), txt("b.txt", "world")], { cut })), "truncated");
  const half = await Deno.readFile(new URL("./fixtures/archiver-project.zip", import.meta.url));
  await rejects(readZip(half.subarray(0, half.length >> 1)), "truncated");
  // data cut short with a valid directory: the directory points past the entry's bytes
  const lie = rawZip([{ name: "a.txt", data: enc.encode("hello"), csize: 5000 }]); await rejects(readZip(lie), "truncated");
  await rejects(readZip(rawZip([{ name: "a.txt", data: enc.encode("hello"), crc: 1 }])), "corrupt");
  await rejects(readZip(rawZip([{ name: "a.txt", data: enc.encode("hello"), usize: 4, csize: 5 }])), "corrupt");
  const damaged = rawZip([{ name: "a.txt", data: enc.encode("hello world, hello world"), packed: new Uint8Array([0xff, 0xff, 0xff, 0xff]), method: 8 }]);
  await rejects(readZip(damaged), "corrupt");
});

Deno.test("openProject turns every bad file into problems and never throws", async () => {
  const cases = { empty: new Uint8Array(0), text: enc.encode("hello"), enc: rawZip([{ ...txt("a", "x"), flags: 1 }]), slip: rawZip([txt("../a", "x")]) };
  const want = { empty: "zip-not-zip", text: "zip-not-zip", enc: "zip-encrypted", slip: "zip-unsafe-name" };
  for (const [k, b] of Object.entries(cases)) { const r = await openProject(b); assert(!r.ok); eq(r.problems[0].code, want[k], k); eq(r.problems[0].level, "fatal"); assert(r.problems[0].message.length > 5); }
  assert((await openProject(rawZip([txt("../a.txt", "x")]))).problems[0].message.includes("Unsafe file name: ../a.txt."));
});

Deno.test("files picked together are checked like a ZIP's entries", async () => {
  const { bytes } = await sample();
  const { files } = await readZip(bytes);
  assert((await checkProject(files)).ok);
});

Deno.test("storage keys: a named list, simulator and truth keys found, nothing swept", () => {
  const keys = STORAGE_KEYS.map((k) => k.key);
  assert(keys.includes("figure-editor/simulator/scenario/{id}"), "simulator key listed");
  assert(keys.includes("timing-diagram/source") && keys.includes("figure-editor/autosave"));
  assert(STORAGE_KEYS.every((k) => k.file && !k.file.startsWith("/") && !k.key.includes("embed/")));
  assert(NEVER_EXPORTED.every((k) => !keys.includes(k)), "never-exported keys are not in the list");
  eq(new Set(STORAGE_KEYS.map((k) => k.file)).size, STORAGE_KEYS.length, "one file each");
});

Deno.test("BUG18c: requirements and docgen roles build and open; unknown role still skipped", async () => {
  const { bytes } = await buildProject({ name: "p", files: [{ path: "requirements.json", role: "requirements", data: "{}" }, { path: "document.json", role: "docgen", data: "{}" }] });
  const r = await openProject(bytes);
  assert(r.ok && r.parts.every((p) => p.status === "ready") && r.parts.length === 2);
  assert(STORAGE_KEYS.some((k) => k.role === "requirements") && STORAGE_KEYS.some((k) => k.role === "docgen"));
});

Deno.test("the writer and the reader agree on stored entries with many files", async () => {
  const files = Array.from({ length: 50 }, (_, i) => ({ name: `d/f${i}.txt`, data: enc.encode(`file ${i}`) }));
  const z = await readZip(await zipStore(files));
  eq(z.files.map((f) => f.name), files.map((f) => f.name));
});

// PX1.3: a Blob (what the page makes for a PNG) was turned into empty bytes; buildProject now reads it.
Deno.test("buildProject: a Blob, an ArrayBuffer and a typed-array view keep their bytes", async () => {
  const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 7, 8, 9]);
  const view = new Uint8Array([0, 0, ...png, 0]).subarray(2, 2 + png.length);
  const { bytes, manifest } = await buildProject({ name: "p", files: [
    { path: "a.png", role: "derived", data: new Blob([png], { type: "image/png" }) },
    { path: "b.png", role: "derived", data: png.buffer.slice(0) },
    { path: "c.png", role: "derived", data: view },
  ] });
  const z = new Map((await readZip(bytes)).files.map((f) => [f.name, f.data]));
  for (const n of ["a.png", "b.png", "c.png"]) eq(Array.from(z.get(n)), Array.from(png), n);
  for (const f of manifest.files) { eq(f.bytes, png.length, f.path); eq(f.sha256, await sha256Hex(png), f.path); }
  assert((await openProject(bytes)).ok, "opens");
  let threw = false;
  try { await buildProject({ name: "p", files: [{ path: "x", role: "derived", data: 5 }] }); } catch (e) { threw = e instanceof TypeError; }
  assert(threw, "a number is refused");
});
