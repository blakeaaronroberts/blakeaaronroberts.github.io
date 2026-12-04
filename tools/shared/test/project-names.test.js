// SEC2: name rules, case/normalisation rule, manifest metadata, and `limits` validation for src/project.js and src/zip-read.js.
// Rule: file names are compared case-insensitively after NFC normalisation (nameKey). Run: quarto run tools/shared/test/run.js
import { readZip, ZipError, ZIP_LIMITS, unsafeNameReason, nameKey } from "../src/zip-read.js";
import { buildProject, checkProject, openProject, sha256Hex } from "../src/project.js";
import { zipStore } from "../src/zip-write.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const enc = new TextEncoder();
async function rejects(p, code) {
  try { await p; } catch (e) { assert(e instanceof ZipError, `not a ZipError: ${e}`); eq(e.code, code, "code"); return e; }
  throw new Error(`did not reject (wanted ${code})`);
}
async function manifestFor(files, extra = {}) {
  const listed = [];
  for (const f of files) listed.push({ path: f.path, role: f.role ?? "image", bytes: f.data.length, sha256: await sha256Hex(f.data) });
  return { format: "project/0.1", tool: "workbench", name: "p", files: listed, ...extra };
}
const asEntries = (m, files) => [{ name: "project.json", data: enc.encode(JSON.stringify(m)) }, ...files.map((f) => ({ name: f.name ?? f.path, data: f.data }))];

Deno.test("checkProject: a listed file matches its entry whatever the case, and is not reported unlisted", async () => {
  const data = enc.encode("x");
  const m = await manifestFor([{ path: "deck/images/Fig1.png", data }]);
  let r = await checkProject(asEntries(m, [{ name: "deck/images/Fig1.png", data }]));
  assert(r.ok); eq(r.unlisted, [], "exact case");
  r = await checkProject(asEntries(m, [{ name: "deck/images/fig1.png", data }]));
  assert(r.ok, "other case still found"); eq(r.unlisted, [], "other case");
  eq([...r.files.keys()], ["deck/images/Fig1.png"], "keyed by the listed name");
  r = await checkProject(asEntries(m, [{ name: "deck/images/Fig1.png", data }, { name: "Other.png", data }]));
  eq(r.unlisted, ["Other.png"]);
});

Deno.test("checkProject: NFC and NFD spellings are the same name", async () => {
  const data = enc.encode("x"), nfc = "caf\u00e9.png", nfd = "cafe\u0301.png";
  eq(nameKey(nfc), nameKey(nfd));
  const m = await manifestFor([{ path: nfc, data }]);
  const r = await checkProject(asEntries(m, [{ name: nfd, data }]));
  assert(r.ok); eq(r.unlisted, []);
  const dup = await manifestFor([{ path: nfc, data }, { path: nfd, data }]);
  eq((await checkProject(asEntries(dup, [{ name: nfc, data }]))).problems[0].code, "duplicate");
  eq((await checkProject([{ name: "project.json", data: enc.encode(JSON.stringify(m)) }, { name: nfc, data }, { name: nfd, data }])).problems[0].code, "duplicate", "two picked files");
});

Deno.test("readZip and buildProject refuse NFC/NFD and case collisions", async () => {
  const d = enc.encode("x");
  await rejects(readZip(await zipStore([{ name: "caf\u00e9", data: d }, { name: "cafe\u0301", data: d }])), "duplicate");
  await rejects(readZip(await zipStore([{ name: "A.txt", data: d }, { name: "a.txt", data: d }])), "duplicate");
  let threw = false;
  try { await buildProject({ name: "p", files: [{ path: "caf\u00e9", role: "image", data: d }, { path: "cafe\u0301", role: "image", data: d }] }); } catch { threw = true; }
  assert(threw, "buildProject");
});

Deno.test("unsafeNameReason: Windows reserved names, trailing dot or space, control and bidi characters", () => {
  for (const n of ["CON", "con.txt", "a/PRN.png", "Aux", "nul.tar", "COM1", "lpt9.x", "a/com3.txt", "name.", "dir /f", "a./b", "x ", "a\u0001b", "a\u007fb", "a\u0085b", "a\u202eb.png", "a\u2066b", "\u200fx", "a\u061cb"]) {
    assert(unsafeNameReason(n), `should refuse ${JSON.stringify(n)}`);
  }
  for (const n of ["console.txt", "a/com.txt", "COM10", "com0", "lpt.x", "Fig1.png", "a.b/c", "dir/", "caf\u00e9.png", ".hidden"]) {
    eq(unsafeNameReason(n), "", n);
  }
  assert(unsafeNameReason("dir./"), "trailing-dot directory");
});

Deno.test("checkProject: an imported manifest with a bad name, tool or metadata is refused on open", async () => {
  const data = enc.encode("x"), files = [{ path: "a.txt", data }];
  for (const extra of [{ name: 5 }, { name: "C:\\x" }, { tool: { a: 1 } }, { tool: "/home/bob/x" }, { author: 7 }, { date: "/Users/x" }, { name: null }]) {
    const m = { ...(await manifestFor(files)), ...extra };
    const r = await checkProject(asEntries(m, files.map((f) => ({ name: f.path, data }))));
    assert(!r.ok, JSON.stringify(extra)); eq(r.problems[0].code, "bad-manifest", JSON.stringify(extra));
  }
  const ok = await checkProject(asEntries(await manifestFor(files), files.map((f) => ({ name: f.path, data }))));
  assert(ok.ok);
});

Deno.test("readZip: limits that are NaN, negative, text or otherwise not numbers fall back to the defaults", async () => {
  const big = new Uint8Array(ZIP_LIMITS.file + 1);
  const small = await zipStore([{ name: "a.txt", data: enc.encode("hello") }]);
  for (const v of [NaN, -1, "5", "abc", null, undefined, {}, [], Infinity, true]) {
    for (const k of Object.keys(ZIP_LIMITS)) {
      const z = await readZip(small, { [k]: v });
      eq(z.files.length, 1, `${k}=${String(v)}`);
    }
    // a non-number must not switch the size limit off
    await rejects(readZip(big, { file: v }), "too-large");
  }
  for (const bad of [null, "x", 5, [], NaN]) eq((await readZip(small, bad)).files.length, 1, `limits=${String(bad)}`);
  await rejects(readZip(small, { file: 10 }), "too-large");           // a valid smaller value still tightens
  await rejects(readZip(small, { file: 0 }), "too-large");            // zero is a valid (strictest) value
  await rejects(readZip(big, { file: ZIP_LIMITS.file * 2 }), "too-large"); // never loosened
});

Deno.test("readZip: a Blob over the file limit is refused from its size, without being read", async () => {
  let read = false;
  const blob = { size: ZIP_LIMITS.file + 1, arrayBuffer() { read = true; return Promise.resolve(new ArrayBuffer(0)); } };
  await rejects(readZip(blob), "too-large");
  assert(!read, "arrayBuffer was called");
  await rejects(openProject(blob).then((r) => { throw Object.assign(new ZipError(r.problems[0].code.replace("zip-", ""), "x")); }), "too-large");
  const ok = new Blob([await zipStore([{ name: "a.txt", data: enc.encode("hi") }])]);
  eq((await readZip(ok)).files.map((f) => f.name), ["a.txt"]);
  eq((await openProject(new Blob([await zipStore([{ name: "a", data: enc.encode("hi") }])]))).problems[0].code, "no-manifest");
});
