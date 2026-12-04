// Removes the metadata a camera or phone writes into a JPEG (EXIF with its GPS position, XMP, IPTC, comments) when a picture
// is added to a deck, so a saved project or downloaded deck does not carry where or by what it was taken. No DOM.
// Kept: the picture's own segments, JFIF, the colour profile and Adobe colour flag (without them colours change), and one
// minimal EXIF block holding only the orientation when it is not "normal" (without it a rotated photo is shown sideways).
// Anything that is not a JPEG (PNG, SVG, GIF, WebP) is returned unchanged. A JPEG that cannot be read to its scan is refused.

const ORIENTATION = 0x0112;

/** The EXIF orientation (1 to 8) in an APP1 payload, or 1. */
function orientationOf(p) {
  const s = (i, n) => String.fromCharCode(...p.subarray(i, i + n));
  if (s(0, 6) !== "Exif\0\0") return 1;
  const le = s(6, 2) === "II";
  if (!le && s(6, 2) !== "MM") return 1;
  const v = new DataView(p.buffer, p.byteOffset, p.byteLength), u16 = (i) => v.getUint16(i, le), u32 = (i) => v.getUint32(i, le);
  try {
    const ifd = 6 + u32(10), n = u16(ifd);
    for (let k = 0; k < n; k++) if (u16(ifd + 2 + 12 * k) === ORIENTATION) { const o = u16(ifd + 2 + 12 * k + 8); return o >= 1 && o <= 8 ? o : 1; }
  } catch { /* a damaged EXIF block has no usable orientation */ }
  return 1;
}

const minimalExif = (o) => new Uint8Array([0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, o, 0, 0, 0, 0, 0, 0]);

/** { bytes, removed }: `bytes` without metadata, `removed` true if anything was taken out. Throws if a JPEG is damaged. */
export function stripJpegMetadata(input) {
  const b = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return { bytes: b, removed: false };
  const keep = [b.subarray(0, 2)];
  let orientation = 1, removed = false, i = 2, firstApp = null;
  for (;;) {
    if (i + 4 > b.length || b[i] !== 0xff) throw new Error("This JPEG is damaged, so its metadata could not be removed.");
    const m = b[i + 1];
    if (m === 0xff) { i++; continue; }                                  // fill byte
    const len = (b[i + 2] << 8) | b[i + 3], end = i + 2 + len;
    if (m === 0xda) { keep.push(b.subarray(i)); break; }               // the scan and everything after it is picture data
    if (len < 2 || end > b.length) throw new Error("This JPEG is damaged, so its metadata could not be removed.");
    const payload = b.subarray(i + 4, end);
    const isMeta = (m === 0xe1 || (m >= 0xe3 && m <= 0xed) || m === 0xef || m === 0xfe)
      || (m === 0xe2 && String.fromCharCode(...payload.subarray(0, 11)) !== "ICC_PROFILE");
    if (isMeta) {
      removed = true;
      if (m === 0xe1) orientation = Math.max(orientation === 1 ? 1 : orientation, orientationOf(payload));
    } else keep.push(b.subarray(i, end));
    if (firstApp === null && m === 0xe0) firstApp = keep.length;       // a new EXIF block goes after JFIF
    i = end;
  }
  if (orientation !== 1) {
    const x = minimalExif(orientation), seg = new Uint8Array([0xff, 0xe1, 0, x.length + 2, ...x]);
    keep.splice(firstApp ?? 1, 0, seg);
  }
  const out = new Uint8Array(keep.reduce((n, s) => n + s.length, 0));
  let at = 0;
  for (const s of keep) { out.set(s, at); at += s.length; }
  return { bytes: out, removed };
}
