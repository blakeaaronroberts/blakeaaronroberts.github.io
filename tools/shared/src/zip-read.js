// PX1.1: read a ZIP safely, with no side effects and no DOM. Entries are stored (method 0) or deflated (method 8, through
// DecompressionStream "deflate-raw"). Nothing is written, executed or inserted anywhere; the caller gets names and bytes.
//
//   const { files } = await readZip(bytes);          // files: [{ name, data: Uint8Array }]
//   try { ... } catch (e) { e instanceof ZipError && e.code }   // codes below
//
// Codes: not-zip, truncated, multi-disk, encrypted, unsupported, unsafe-name, duplicate, nested, too-large, too-many, ratio, corrupt.

/** Limits on a ZIP a user opens, checked before anything is expanded. */
export const ZIP_LIMITS = Object.freeze({
  file: 50 * 1024 * 1024,        // the whole archive
  entries: 500,
  entry: 20 * 1024 * 1024,       // one entry expanded
  total: 100 * 1024 * 1024,      // all entries expanded
  ratio: 100,                    // expanded size at most this many times the packed size, per entry
});

/** A refused ZIP; `code` says which rule it broke. */
export class ZipError extends Error {
  constructor(code, message, name) { super(message); this.name = "ZipError"; this.code = code; if (name !== undefined) this.entry = name; }
}

const CRC = new Uint32Array(256);
for (let i = 0; i < 256; i++) { let v = i; for (let b = 0; b < 8; b++) v = v & 1 ? 0xedb88320 ^ (v >>> 1) : v >>> 1; CRC[i] = v >>> 0; }
export function crc32(bytes) { let v = 0xffffffff; for (let i = 0; i < bytes.length; i++) v = CRC[(v ^ bytes[i]) & 0xff] ^ (v >>> 8); return (v ^ 0xffffffff) >>> 0; }

/**
 * The one rule for comparing file names: equal when they match after Unicode NFC normalisation and lower-casing. Used for
 * duplicate checks (zip-read, buildProject) and for matching a manifest's listed path to a ZIP entry (checkProject).
 */
export const nameKey = (name) => String(name).normalize("NFC").toLowerCase();

const RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;
// C0 and C1 controls and DEL; bidi marks, embeddings, overrides and isolates (spoofing, as in "gnp.exe" shown reversed).
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/, BIDI = /[؜‎‏‪-‮⁦-⁩]/;

/** Why a name is unsafe, or "" if it is fine. Directory names (trailing slash) are judged without the slash. */
export function unsafeNameReason(name) {
  if (!name) return "empty";
  if (name.includes("\0")) return "NUL";
  if (name.includes("\\")) return "backslash";
  if (name.startsWith("/")) return "absolute";
  if (/^[A-Za-z]:/.test(name)) return "drive letter";
  if (CONTROL.test(name)) return "control character";
  if (BIDI.test(name)) return "direction control character";
  const parts = name.replace(/\/$/, "").split("/");
  if (parts.some((p) => p === ".." || p === "." || p === "")) return "dot segment or empty segment";
  if (parts.some((p) => p.endsWith(".") || p.endsWith(" "))) return "trailing dot or space";
  if (parts.some((p) => RESERVED.test(p.split(".")[0].trimEnd()))) return "reserved Windows name";
  return "";
}

const isZipMagic = (b) => b.length >= 4 && b[0] === 0x50 && b[1] === 0x4b && (b[2] === 0x03 || b[2] === 0x05) && (b[3] === 0x04 || b[3] === 0x06);

/** Inflate raw deflate data, stopping as soon as the output passes `cap` bytes. Returns null when the cap was passed. */
async function inflateRaw(packed, cap) {
  const stream = new Blob([packed]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  const reader = stream.getReader(), chunks = [];
  let n = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      n += value.length;
      if (n > cap) { await reader.cancel().catch(() => {}); return null; }
      chunks.push(value);
    }
  } catch { throw new ZipError("corrupt", "A compressed entry is damaged."); }
  const out = new Uint8Array(n);
  let at = 0;
  for (const c of chunks) { out.set(c, at); at += c.length; }
  return out;
}

/**
 * Read every file entry of a ZIP. Refuses, with a ZipError, anything unsafe (see the codes above). Limits can be tightened by
 * passing `limits`; they can not be loosened past ZIP_LIMITS.
 * @param {Uint8Array|ArrayBuffer|Blob} input  a File or Blob over the file limit is refused from its size, unread
 * @returns {Promise<{ files: { name: string, data: Uint8Array, method: number, packed: number }[] }>}
 */
export async function readZip(input, limits = {}) {
  // A limit counts only if it is a finite number of at least 0; anything else (NaN, negative, text, null) is the default.
  const lim = limits && typeof limits === "object" ? limits : {};
  const L = {};
  for (const k of Object.keys(ZIP_LIMITS)) { const v = lim[k]; L[k] = typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.min(v, ZIP_LIMITS[k]) : ZIP_LIMITS[k]; }
  // A File or Blob is measured before it is read.
  if (typeof input?.size === "number" && typeof input.arrayBuffer === "function") {
    if (input.size > L.file) throw new ZipError("too-large", `The file is larger than ${L.file} bytes.`);
    input = await input.arrayBuffer();
  }
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (bytes.length > L.file) throw new ZipError("too-large", `The file is larger than ${L.file} bytes.`);
  if (bytes.length < 22) throw new ZipError(isZipMagic(bytes) ? "truncated" : "not-zip", bytes.length ? "Not a ZIP file." : "The file is empty.");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u16 = (o) => view.getUint16(o, true), u32 = (o) => view.getUint32(o, true);

  // end of central directory: search back over a possible comment
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 0xffff); i--) {
    if (u32(i) === 0x06054b50 && i + 22 + u16(i + 20) <= bytes.length) { eocd = i; break; }
  }
  if (eocd < 0) throw new ZipError(isZipMagic(bytes) ? "truncated" : "not-zip", isZipMagic(bytes) ? "The ZIP file is cut short (no end record)." : "Not a ZIP file.");
  if (u16(eocd + 4) !== 0 || u16(eocd + 6) !== 0 || u16(eocd + 8) !== u16(eocd + 10)) throw new ZipError("multi-disk", "Multi-disk ZIP files are not read.");
  const count = u16(eocd + 10), dirSize = u32(eocd + 12), dirAt = u32(eocd + 16);
  if (count === 0xffff || dirSize === 0xffffffff || dirAt === 0xffffffff) throw new ZipError("unsupported", "ZIP64 archives are not read.");
  if (count > L.entries) throw new ZipError("too-many", `The ZIP holds ${count} entries; the limit is ${L.entries}.`);
  if (dirAt + dirSize > eocd) throw new ZipError("truncated", "The ZIP directory is cut short.");

  const dec = new TextDecoder("utf-8", { fatal: true });
  const entries = [], seen = new Set();
  let p = dirAt;
  for (let i = 0; i < count; i++) {
    if (p + 46 > eocd || u32(p) !== 0x02014b50) throw new ZipError("truncated", "The ZIP directory is damaged.");
    const flags = u16(p + 8), method = u16(p + 10), crc = u32(p + 16), csize = u32(p + 20), usize = u32(p + 24);
    const nlen = u16(p + 28), xlen = u16(p + 30), clen = u16(p + 32), disk = u16(p + 34), local = u32(p + 42);
    if (p + 46 + nlen + xlen + clen > eocd) throw new ZipError("truncated", "The ZIP directory is damaged.");
    let name;
    try { name = dec.decode(bytes.subarray(p + 46, p + 46 + nlen)); } catch { throw new ZipError("unsafe-name", "A file name is not valid text.", ""); }
    p += 46 + nlen + xlen + clen;
    const bad = unsafeNameReason(name);
    if (bad) throw new ZipError("unsafe-name", `Unsafe file name (${bad}).`, name);
    if (disk !== 0) throw new ZipError("multi-disk", "Multi-disk ZIP files are not read.", name);
    const key = nameKey(name);
    if (seen.has(key)) throw new ZipError("duplicate", "Two entries have the same name.", name);
    seen.add(key);
    if (name.endsWith("/")) continue;                       // a folder entry carries no data
    if (flags & 0x41) throw new ZipError("encrypted", "The ZIP is encrypted.", name);
    if (method !== 0 && method !== 8) throw new ZipError("unsupported", `Compression method ${method} is not read.`, name);
    if (csize === 0xffffffff || usize === 0xffffffff || local === 0xffffffff) throw new ZipError("unsupported", "ZIP64 archives are not read.", name);
    if (/\.(zip|jar|7z|rar|gz)$/i.test(name)) throw new ZipError("nested", "An archive inside a project is not opened.", name);
    entries.push({ name, flags, method, crc, csize, usize, local });
  }

  const files = [];
  let total = 0;
  for (const e of entries) {
    if (e.usize > L.entry) throw new ZipError("too-large", `Entry is larger than ${L.entry} bytes.`, e.name);
    if (e.usize > L.ratio * Math.max(e.csize, 1) && e.usize > 1024) throw new ZipError("ratio", "Entry expands more than allowed (possible zip bomb).", e.name);
    total += e.usize;
    if (total > L.total) throw new ZipError("too-large", `The ZIP expands past ${L.total} bytes.`, e.name);
    if (e.local + 30 > dirAt || u32(e.local) !== 0x04034b50) throw new ZipError("truncated", "An entry's header is missing.", e.name);
    if (u16(e.local + 6) & 0x41) throw new ZipError("encrypted", "The ZIP is encrypted.", e.name);
    const start = e.local + 30 + u16(e.local + 26) + u16(e.local + 28);
    if (start + e.csize > dirAt) throw new ZipError("truncated", "An entry's data is cut short.", e.name);
    const packed = bytes.subarray(start, start + e.csize);
    let data;
    if (e.method === 0) {
      if (e.csize !== e.usize) throw new ZipError("corrupt", "A stored entry's sizes disagree.", e.name);
      data = packed.slice();
    } else {
      data = await inflateRaw(packed, e.usize);             // the declared size is the cap: a lying header is a bomb
      if (data === null) throw new ZipError("ratio", "Entry expands past its declared size (possible zip bomb).", e.name);
    }
    if (data.length !== e.usize) throw new ZipError("corrupt", "An entry's size does not match the directory.", e.name);
    if (crc32(data) !== e.crc) throw new ZipError("corrupt", "An entry's checksum does not match.", e.name);
    if (isZipMagic(data)) throw new ZipError("nested", "An archive inside a project is not opened.", e.name);
    files.push({ name: e.name, data, method: e.method, packed: e.csize });
  }
  return { files };
}
