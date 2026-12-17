// PX1.1: the project file. A ZIP holding `project.json` (the manifest) and the files it lists. DOM-free; no storage access.
// Build: buildProject({ name, files }) -> { manifest, bytes }.  Read and check: openProject(bytes) -> a result with problems.
// Nothing here loads a part into a tool: each part keeps its own format and its own loader (PX1.3).
import { readZip, ZipError, ZIP_LIMITS, unsafeNameReason, nameKey } from "./zip-read.js";
import { zipStore } from "./zip-write.js";

export const FORMAT = "project/0.1";
export const FORMAT_MAJOR = 0;
export const FORMAT_MINOR = 1;
export const MANIFEST = "project.json";
/** Roles a listed file can have. `derived` files (figures, report, code, data) are written for reading and never read back. */
export const ROLES = Object.freeze(["circuit", "timing", "truth", "simulator", "settings", "history", "deck", "source", "image", "diagram", "fsm", "requirements", "docgen", "derived"]);

/**
 * Where each part lives in browser storage, for the Workbench host (storage prefix `figure-editor/`; timing has its own prefix).
 * Only these keys are ever read for a project: never a sweep of storage. `{id}` is the circuit's `id`. Embed keys (`embed/`),
 * the tour flag, the private theme and `report-author` are never exported by default.
 * Inventory of 2026-12-04 from tools/schematic-editor/src/app.js and tools/simulator/src/pane.js:
 *  - the Simulator keeps one key, `scenario/<circuit id>` under its prefix `<host prefix>simulator/` (pane.js `keyOf`);
 *  - the truth table is stored per circuit as `truth-table:<encoded id>` (app.js `storageKey`), not the bare `truth-table` the plan table shows.
 */
export const STORAGE_KEYS = Object.freeze([
  { part: "circuit", role: "circuit", file: "circuit.json", key: "figure-editor/autosave", optional: false },
  { part: "timing", role: "timing", file: "timing.json", key: "timing-diagram/source", optional: true },
  { part: "truth", role: "truth", file: "truth-table.json", key: "figure-editor/truth-table:{id}", optional: true },
  { part: "simulator", role: "simulator", file: "simulator.json", key: "figure-editor/simulator/scenario/{id}", optional: true },
  { part: "settings", role: "settings", file: "settings.json", key: "figure-editor/options", optional: true },
  { part: "history", role: "history", file: "history/saves.json", key: "figure-editor/saves", optional: true, default: false },
  { part: "diagram", role: "diagram", file: "diagram.json", key: "figure-editor/block-diagram/source", optional: true, default: true },
  { part: "fsm", role: "fsm", file: "fsm.json", key: "figure-editor/fsm-editor/fsm", optional: true, default: true },   // SHELL1.11: the FSM module's machine (fsm/0.1 text in the ZIP, the editor's own file in storage)
  { part: "requirements", role: "requirements", file: "requirements.json", key: "figure-editor/requirements/requirements", optional: true, default: true },   // BUG18c: the Requirements tab's v2 document
  { part: "layout", role: "settings", file: "layout.json", key: "figure-editor/pane-layout", optional: true, default: true },   // RAIL1b: the floating-pane layout (positions, sizes, docks, locks)
  { part: "docgen", role: "docgen", file: "document.json", key: "figure-editor/doc-generator/document", optional: true, default: true },   // BUG18c: the Documentation Generator's saved document
]);
/** Keys that a project never carries. */
export const NEVER_EXPORTED = Object.freeze(["timing-diagram/send", "figure-editor/tour-seen", "figure-editor/private-theme", "figure-editor/report-author"]);

const HEX = /^[0-9a-f]{64}$/;
const LOCAL_PATH = /[A-Za-z]:\\|\/Users\/|\/home\/[a-z]/;
const enc = new TextEncoder(), dec = new TextDecoder("utf-8", { fatal: true });

export async function sha256Hex(bytes) {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(d, (b) => b.toString(16).padStart(2, "0")).join("");
}
/** Text, bytes, an ArrayBuffer, a typed-array view or a Blob (what the page makes for a PNG) as a Uint8Array. */
async function toBytes(d) {
  if (typeof d === "string") return enc.encode(d);
  if (d instanceof Uint8Array) return d;
  if (d instanceof ArrayBuffer) return new Uint8Array(d);
  if (ArrayBuffer.isView(d)) return new Uint8Array(d.buffer, d.byteOffset, d.byteLength);
  if (typeof d?.arrayBuffer === "function") return new Uint8Array(await d.arrayBuffer());
  throw new TypeError("Project file data must be text, bytes, or a Blob.");
}

/**
 * Build a project ZIP. `files`: [{ path, role, data }] with data text or bytes. `name` is required; `author` and `date` only if given
 * (typed by the person). The tool name and version go in `tool`. No clock, machine name or path is ever written.
 * @returns {Promise<{ manifest: object, bytes: Uint8Array }>}
 */
export async function buildProject({ name, files, author, date, tool = "workbench" }) {
  if (typeof name !== "string" || !name.trim()) throw new TypeError("A project needs a name.");
  const meta = { name, tool, ...(author !== undefined ? { author } : {}), ...(date !== undefined ? { date } : {}) };
  for (const [k, v] of Object.entries(meta)) {
    if (typeof v !== "string") throw new TypeError(`Project ${k} must be text.`);
    if (LOCAL_PATH.test(v)) throw new Error(`Project ${k} looks like a local path.`);
  }
  if (!Array.isArray(files)) throw new TypeError("files must be a list.");
  const listed = [], entries = [], seen = new Set();
  for (const f of files) {
    const bad = unsafeNameReason(f.path ?? "");
    if (bad || f.path.endsWith("/")) throw new Error(`Unsafe file name: ${f.path}.`);
    if (f.path === MANIFEST) throw new Error(`${MANIFEST} is written by the builder.`);
    if (!ROLES.includes(f.role)) throw new Error(`Unknown role "${f.role}" for ${f.path}.`);
    if (seen.has(nameKey(f.path))) throw new Error(`Duplicate file name: ${f.path}.`);
    seen.add(nameKey(f.path));
    const data = await toBytes(f.data);
    listed.push({ path: f.path, role: f.role, bytes: data.length, sha256: await sha256Hex(data) });
    entries.push({ name: f.path, data });
  }
  const manifest = { format: FORMAT, tool: meta.tool, name, files: listed, ...(author !== undefined ? { author } : {}), ...(date !== undefined ? { date } : {}) };
  const bytes = await zipStore([{ name: MANIFEST, data: JSON.stringify(manifest, null, 2) + "\n" }, ...entries]);
  return { manifest, bytes };
}

const fatal = (code, message, path) => ({ level: "fatal", code, message, ...(path !== undefined ? { path } : {}) });

/** Plain messages for the refusal path (the strings are unapproved, PX1 plan section 7). */
function zipProblem(e) {
  const M = {
    "not-zip": "Not a ZIP file.", truncated: "The ZIP file is cut short.", "multi-disk": "Multi-disk ZIP files are not read.", encrypted: "The ZIP is encrypted.",
    unsupported: e.message, "unsafe-name": `Unsafe file name: ${e.entry ?? ""}.`, duplicate: `Two files have the same name: ${e.entry}.`, nested: "An archive inside a project is not opened.",
    "too-large": "Over the size limits.", "too-many": "Over the size limits.", ratio: "Over the size limits.", corrupt: `File ${e.entry ?? ""} is damaged.`,
  };
  return fatal(`zip-${e.code}`, M[e.code] ?? e.message, e.entry);
}

/** The manifest's version against this reader: { status: "current" | "older" | "newer-minor" | "newer" | "unknown" }. */
export function versionStatus(format) {
  const m = /^project\/(\d+)\.(\d+)$/.exec(typeof format === "string" ? format : "");
  if (!m) return { status: "unknown" };
  const major = +m[1], minor = +m[2];
  const status = major > FORMAT_MAJOR ? "newer" : major < FORMAT_MAJOR ? "unknown" : minor > FORMAT_MINOR ? "newer-minor" : minor < FORMAT_MINOR ? "older" : "current";
  return { major, minor, status };
}

/**
 * Check the entries of an opened ZIP (or of files picked together). Reads nothing outside `files`.
 * @param {{ name: string, data: Uint8Array }[]} files
 * @returns {Promise<{ ok: boolean, manifest: object|null, version: object|null, parts: object[], files: Map<string, Uint8Array>, unlisted: string[], problems: object[] }>}
 *   `problems` entries: { level: "fatal" | "part", code, message, path? }. `ok` is true when no problem is fatal. Part-level problems
 *   mark a part `skipped` (never silently); the rest still opens. Bytes in `files` are only those listed, size- and hash-checked.
 */
export async function checkProject(files) {
  const out = { ok: false, manifest: null, version: null, parts: [], files: new Map(), unlisted: [], problems: [] };
  // Names are compared by nameKey (NFC, lower case), here and in readZip. `project.json` itself must match exactly.
  const byName = new Map();
  for (const f of files) {
    const k = nameKey(f.name);
    if (byName.has(k)) return { ...out, problems: [fatal("duplicate", `Two files have the same name: ${f.name}.`, f.name)] };
    byName.set(k, f.data);
  }
  const fail = (...p) => { out.problems.push(fatal(...p)); return out; };
  const raw = files.find((f) => f.name === MANIFEST)?.data;
  if (!raw) return fail("no-manifest", `Not a project: no ${MANIFEST} (found: ${files.slice(0, 8).map((f) => f.name).join(", ") || "nothing"}).`);
  let m;
  try { m = JSON.parse(dec.decode(raw)); } catch { return fail("bad-manifest", `${MANIFEST} is not readable.`); }
  if (!m || typeof m !== "object" || Array.isArray(m)) return fail("bad-manifest", `${MANIFEST} is not readable.`);
  const v = out.version = versionStatus(m.format);
  if (v.status === "unknown") return fail("format-unknown", `Format ${JSON.stringify(m.format ?? null)} is not one this tool reads.`);
  if (v.status === "newer") return fail("format-newer", `Format ${m.format} is newer than this tool reads.`);
  if (!Array.isArray(m.files)) return fail("bad-manifest", `${MANIFEST} lists no files.`);
  if (m.files.length > ZIP_LIMITS.entries) return fail("bad-manifest", "Over the size limits.");
  // These text fields are copied into a later Save, so they must pass what buildProject checks, or the project could not be saved.
  for (const k of ["name", "tool", "author", "date"]) {
    if (!(k in m)) continue;
    if (typeof m[k] !== "string" || LOCAL_PATH.test(m[k])) return fail("bad-manifest", `The project ${k} is not usable (it must be plain text, not a file path).`);
  }
  out.manifest = m;

  const listed = new Set();
  for (const f of m.files) {
    const path = f?.path;
    if (typeof path !== "string") return fail("bad-manifest", "A listed file has no name.");
    const bad = unsafeNameReason(path);
    if (bad || path.endsWith("/")) return fail("unsafe-name", `Unsafe file name: ${path}.`, path);
    if (path === MANIFEST) return fail("bad-manifest", `${MANIFEST} lists itself.`, path);
    if (listed.has(nameKey(path))) return fail("duplicate", `Two files have the same name: ${path}.`, path);
    listed.add(nameKey(path));
    if (!Number.isInteger(f.bytes) || f.bytes < 0 || typeof f.sha256 !== "string" || !HEX.test(f.sha256)) return fail("bad-manifest", `The entry for ${path} is not readable.`, path);
    const data = byName.get(nameKey(path));
    if (!data) return fail("missing-file", `File ${path} is listed but missing.`, path);
    if (data.length !== f.bytes) return fail("hash-mismatch", `File ${path} changed since it was written.`, path);
    if (await sha256Hex(data) !== f.sha256) return fail("hash-mismatch", `File ${path} changed since it was written.`, path);
    if (!ROLES.includes(f.role)) { out.parts.push({ path, role: f.role ?? null, status: "skipped", reason: "unknown role" }); out.problems.push({ level: "part", code: "unknown-role", message: `Skipped: ${path} (unknown role).`, path }); continue; }
    if (f.role === "derived") { out.parts.push({ path, role: f.role, status: "ignored", reason: "written for reading, not read back" }); continue; }
    out.parts.push({ path, role: f.role, status: "ready", bytes: data.length });
    out.files.set(path, data);
  }
  out.unlisted = files.map((f) => f.name).filter((n) => n !== MANIFEST && !listed.has(nameKey(n)));
  out.ok = true;
  return out;
}

/** Read a project ZIP and check it. Never throws for a bad file: the result's `problems` say why. */
export async function openProject(bytes, limits) {
  let zip;
  try { zip = await readZip(bytes, limits); }
  catch (e) {
    if (!(e instanceof ZipError)) throw e;
    return { ok: false, manifest: null, version: null, parts: [], files: new Map(), unlisted: [], problems: [zipProblem(e)] };
  }
  return checkProject(zip.files);
}
