// SEC1: the Slides-side findings of the PX1.6 review. Run: quarto run tools/slides/test/run.js

import { Marp } from "../src/third_party/marp/marp.js";
import { createDeck, exportHtml, mathKey, PREVIEW_CSP } from "../src/deck.js";
import { stripJpegMetadata } from "../src/jpeg.js";
import { assert, assertEquals } from "../../schematic-editor/test/helpers.js";

const theme = await Deno.readTextFile(new URL("../src/marp-theme.css", import.meta.url));
const deck = createDeck(Marp, theme);
const REMOTE = /https?:\/\/t\.example/;

Deno.test("finding 1: a remote picture is never loaded, in the preview HTML or the downloaded file", () => {
  const md = '---\nbackgroundImage: url(https://t.example/bg.png)\n---\n\n![](https://t.example/p.gif)\n\n![bg](https://t.example/b.png)\n\n'
    + '<img src="https://t.example/raw.png" srcset="https://t.example/2x.png 2x">\n\n![ok](pic.png)\n';
  const mine = "data:image/png;base64,iVBORw0KGgo=";
  const r = deck.render(md, new Map(), new Map([["pic.png", mine]]));
  assert(!REMOTE.test(r.html) && !REMOTE.test(r.css), "no remote address is left in the markup:\n" + r.html);
  assert(r.html.includes(mine), "an attached picture still shows");
  assert(r.blocked >= 4, `blocked is counted (${r.blocked})`);
  const out = exportHtml({ html: r.html, css: r.css });
  assert(!REMOTE.test(out), "nor in the downloaded file");
  const csp = out.match(/Content-Security-Policy" content="([^"]*)"/)[1];
  assert(/img-src data:(;|$)/.test(csp), csp);
  assert(/img-src data:(;|$)/.test(PREVIEW_CSP) && !/script-src/.test(PREVIEW_CSP) && PREVIEW_CSP.includes("default-src 'none'") && !/googleapis|gstatic|https?:/.test(PREVIEW_CSP), PREVIEW_CSP);
});

Deno.test("finding 1: remote addresses in the deck's CSS are dropped too", () => {
  const r = deck.render("# A\n\n![bg](https://t.example/b.png)\n");
  assert(!REMOTE.test(r.css + r.html));
  const plain = deck.render("# A\n");
  assertEquals(plain.blocked, 0);
});

const HOSTILE_MATH = ["\\href{javascript:alert(1)}{x}", "\\url{javascript:alert(1)}", "\\class{x}{y}", "\\style{color:red}{y}", "\\require{html}", "\\cssId{a}{b}"];

Deno.test("finding 2: href-style maths macros are refused before they are typeset", () => {
  for (const tex of HOSTILE_MATH) {
    const r = deck.render(`$${tex}$\n\n$$\n${tex}\n$$\n`);
    assertEquals(r.needs, [], `${tex} is not asked for`);
    assert(/slide-error/.test(r.html), "an error is shown");
  }
});

Deno.test("finding 2: even if typeset output carried a link or handler, the downloaded HTML cannot run it", () => {
  const evil = '<svg><a xlink:href="javascript:alert(1)" href="javascript:alert(1)" onclick="alert(1)"><text onload="alert(2)">x</text></a><script>alert(3)</script></svg>';
  const md = "$a$ and\n\n$$\nb\n$$\n";
  const drawn = new Map([[mathKey("a", false), { html: evil }], [mathKey("b", true), { html: evil }]]);
  const r = deck.render(md, drawn);
  const out = exportHtml({ html: r.html, css: r.css });
  const body = out.slice(out.indexOf('<body class="single">'), out.indexOf("<script>(function installNav"));
  assert(!/javascript:/i.test(body) && !/\son\w+\s*=/i.test(body) && !/<script/i.test(body) && !/<a[\s>]/i.test(body), body);
});

// A JPEG with the parts a camera writes: JFIF, an EXIF block with a GPS entry and an orientation, XMP and a comment.
const u16 = (n) => [n >> 8, n & 255];
const seg = (marker, payload) => [0xff, marker, ...u16(payload.length + 2), ...payload];
const ascii = (s) => [...s].map((c) => c.charCodeAt(0));
function exifWith({ orientation, gps }) {
  // Big-endian TIFF: IFD0 holds Orientation (0x0112) and, if asked, a pointer to a GPS IFD (0x8825).
  const entries = [];
  if (orientation) entries.push([0x0112, 3, 1, [...u16(orientation), 0, 0]]);
  if (gps) entries.push([0x8825, 4, 1, [0, 0, 0, 8 + 2 + 12 * (entries.length + 1) + 4]]);
  const ifd = [...u16(entries.length), ...entries.flatMap(([tag, type, n, v]) => [...u16(tag), ...u16(type), 0, 0, ...u16(n), ...v]), 0, 0, 0, 0];
  const gpsIfd = gps ? [...u16(1), ...u16(2), ...u16(2), 0, 0, 0, 2, ...ascii("N\0"), 0, 0, 0, 0, 0, 0, 0] : [];
  return [...ascii("Exif\0\0"), ...ascii("MM"), ...u16(42), 0, 0, 0, 8, ...ifd, ...gpsIfd];
}
const scan = [0xff, 0xc0, 0, 11, 8, 0, 1, 0, 1, 1, 1, 0x11, 0, 0xff, 0xda, 0, 8, 1, 1, 0, 0, 63, 0, 0x12, 0x34, 0xff, 0xd9];
const jpeg = (opts) => new Uint8Array([0xff, 0xd8, ...seg(0xe0, [...ascii("JFIF\0"), 1, 1, 0, 0, 1, 0, 1, 0, 0]),
  ...seg(0xe1, exifWith(opts)), ...seg(0xe1, ascii("http://ns.adobe.com/xap/1.0/\0<x:xmpmeta GPSLatitude/>")),
  ...seg(0xed, ascii("Photoshop 3.0\0author")), ...seg(0xfe, ascii("shot at home")), ...scan]);
const has = (bytes, s) => new TextDecoder("latin1").decode(bytes).includes(s);

Deno.test("finding 3: GPS, XMP, IPTC and comments are removed from an added JPEG; the picture data is untouched", () => {
  const src = jpeg({ gps: true });
  assert(has(src, "Exif") && has(src, "GPSLatitude") && has(src, "shot at home"), "the fixture carries them");
  const out = stripJpegMetadata(src);
  assert(out.removed === true, "reported");
  for (const s of ["Exif", "GPS", "xmpmeta", "Photoshop", "shot at home", "MM"]) assert(!has(out.bytes, s), `${s} is gone`);
  assert(has(out.bytes, "JFIF"), "JFIF kept");
  assertEquals([...out.bytes.slice(-scan.length)], scan, "from the frame header on, the bytes are the same");
  assertEquals([...out.bytes.slice(0, 2)], [0xff, 0xd8]);
});

Deno.test("finding 3: a rotated photo keeps its orientation and nothing else of its EXIF", () => {
  const out = stripJpegMetadata(jpeg({ orientation: 6, gps: true }));
  assert(has(out.bytes, "Exif"), "a minimal EXIF block stays");
  assert(!has(out.bytes, "GPS") && !has(out.bytes, "N\0"), "without the GPS entry");
  // The kept block is the orientation tag and no pointer to another IFD.
  const i = [...out.bytes].findIndex((b, k) => b === 0xff && out.bytes[k + 1] === 0xe1);
  const block = out.bytes.slice(i + 4, i + 2 + (out.bytes[i + 2] << 8 | out.bytes[i + 3]));
  assert(!block.some((b, k) => b === 0x88 && block[k + 1] === 0x25), "no GPS pointer");
  assert(block.some((b, k) => b === 0x01 && block[k + 1] === 0x12), "orientation tag");
  assert(out.bytes.length < src_len(), "smaller");
  function src_len() { return jpeg({ orientation: 6, gps: true }).length; }
});

Deno.test("finding 3: a JPEG with no metadata, PNG and SVG bytes come back as they were", () => {
  const clean = new Uint8Array([0xff, 0xd8, ...seg(0xe0, [...ascii("JFIF\0"), 1, 1, 0, 0, 1, 0, 1, 0, 0]), ...scan]);
  const r = stripJpegMetadata(clean);
  assertEquals(r.removed, false); assertEquals([...r.bytes], [...clean]);
  const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 1, 2]);
  assertEquals([...stripJpegMetadata(png).bytes], [...png]);
  const svg = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'><metadata>GPS</metadata></svg>");
  assertEquals([...stripJpegMetadata(svg).bytes], [...svg]);
});

Deno.test("finding 3: a damaged JPEG is refused, not passed on with its metadata", () => {
  const bad = jpeg({ gps: true }).slice(0, 40);
  let message = "";
  try { stripJpegMetadata(bad); } catch (e) { message = e.message; }
  assert(message !== "", "throws");
});
