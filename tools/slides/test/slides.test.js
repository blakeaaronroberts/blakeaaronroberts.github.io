// MARP M0: the vendored bundle matches its MANIFEST, and the deck renders maths and circuit blocks with Marp's default
// HTML allow-list. Run: quarto run tools/slides/test/run.js

import { Marp } from "../src/third_party/marp/marp.js";
import { createDeck, EXAMPLES, mathKey } from "../src/deck.js";
import { verifyManifest } from "../../shared/src/manifest.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const here = new URL(".", import.meta.url);
const theme = await Deno.readTextFile(new URL("../src/marp-theme.css", here));
const deck = createDeck(Marp, theme);

Deno.test("the vendored marp-core bundle matches its MANIFEST", async () => {
  const dir = new URL("../src/third_party/marp/", here);
  const manifest = JSON.parse(await Deno.readTextFile(new URL("MANIFEST.json", dir)));
  assert(manifest.version === "4.4.0" && manifest.files.length === 2, "pin");
  const problems = await verifyManifest(manifest, (n) => Deno.readFile(new URL(n, dir)));
  assert(!problems.length, JSON.stringify(problems));
});

Deno.test("maths and circuit blocks are listed, then shown as drawn", () => {
  const md = "# T\n\n$a_1 \\oplus b$ and $5 and $6\n\n$$\nS = A\n$$\n\n---\n\n```circuit\nfull-adder\n```\n";
  const first = deck.render(md);
  const keys = [mathKey("a_1 \\oplus b", false), mathKey("S = A", true), "C:full-adder"];
  assert(JSON.stringify([...first.needs].sort()) === JSON.stringify([...keys].sort()), JSON.stringify(first.needs));
  assert((first.html.match(/data-marpit-svg/g) ?? []).length === 2, "two slides");
  const drawn = new Map(keys.map((k, i) => [k, { html: `<b data-k="${i}"></b>` }]));
  const second = deck.render(md, drawn);
  assert(!second.needs.length && [0, 1, 2].every((i) => second.html.includes(`data-k="${i}"`)), second.html);
});

Deno.test("raw HTML stays at Marp's allow-list; no script, no emoji images, our theme (unknown name falls back) at 1280 by 720 with a print page", () => {
  const { html, css } = deck.render('---\ntheme: nope\n---\n\n<script>alert(1)</script> <img src="x" onerror="alert(1)"> <br> :smile: \u{1F600}\n');
  assert(!/<script|<[^>]+onerror/i.test(html), html);
  assert(!/jsdelivr|twemoji/.test(html), html);
  assert(/@page\s*\{\s*size:\s*1280px 720px/.test(css), "page size");
  assert(css.includes("var(--fig-background)"), "the suite theme");
});

Deno.test("every example a circuit block may name exists", async () => {
  for (const name of EXAMPLES) await Deno.stat(new URL(`../../schematic-editor/examples/${name}.json`, here));
});

Deno.test("the theme and the page style set no colour or font by value", async () => {
  const page = await Deno.readTextFile(new URL("../slides.css", here));
  for (const css of [theme, page]) {
    assert(!/#[0-9a-f]{3,8}\b|rgb\(|hsl\(/i.test(css), "a colour by value");
    for (const m of css.matchAll(/font-family:\s*([^;]+);/g)) assert(m[1].startsWith("var("), m[1]);
  }
});

// MARP M1: pictures by name, a long deck, and the downloaded file.
import { exportHtml, imageType, VIEW_CSS } from "../src/deck.js";

const PNG = "data:image/png;base64,iVBORw0KGgo=";

Deno.test("an attached picture is used by its file name, as an image and as a background", () => {
  const images = new Map([["logo.png", PNG]]);
  const { html, css } = deck.render("# T\n\n![w:200](logo.png)\n\n---\n\n![bg right](logo.png)\n\n![](missing.png)\n", new Map(), images);
  assert(html.includes(PNG) || css.includes(PNG), "the data URL is used");
  assert(/missing\.png/.test(html), "an unknown name is left as written");
  assert(imageType("a.PNG") === "image/png" && imageType("a.svg") === "image/svg+xml" && imageType("a.exe") === null, "types");
});

Deno.test("a deck of fourteen slides with every kind of content renders, one section each", () => {
  const slides = [];
  for (let n = 1; n <= 14; n++) {
    slides.push([
      `# Slide ${n}`, "", `- point *${n}*`, "- `code`", "",
      n % 3 === 0 ? "| a | b |\n|---|---|\n| 1 | 2 |\n" : "",
      n % 4 === 0 ? `$$x_{${n}}=\frac{1}{2}$$\n` : `Inline $y_${n}$ maths.\n`,
      n % 5 === 0 ? "```circuit\nfull-adder\n```\n" : "",
      n % 7 === 0 ? "<!-- _class: lead -->\n\n> a quotation\n" : "",
    ].join("\n"));
  }
  const md = `---\nmarp: true\npaginate: true\nheader: head\nfooter: foot\n---\n\n${slides.join("\n---\n\n")}`;
  const r = deck.render(md);
  assert((r.html.match(/<svg data-marpit-svg/g) ?? []).length === 14, "fourteen slides");
  assert(r.needs.includes("C:full-adder") && r.needs.some((k) => k.startsWith("D:")) && r.needs.some((k) => k.startsWith("I:")), r.needs.join());
  // Editing must not break it: every prefix of the source renders without throwing.
  for (let at = 0; at < md.length; at += 37) deck.render(md.slice(0, at));
  deck.render("---\n---\n---\n");
  deck.render("");
});

Deno.test("the downloaded HTML is one file with the deck, its theme, navigation, and a locked-down policy", () => {
  const { html, css } = deck.render("# A\n\n---\n\n# B\n");
  const out = exportHtml({ title: 'A "title" <x>', html, css, roles: "--fig-ink:currentcolor", fonts: ["https://fonts.googleapis.com/css2?family=X", "https://evil.example/x.css"] });
  assert(out.startsWith("<!doctype html>") && out.includes("Content-Security-Policy"), "doctype and policy");
  assert(out.includes("&lt;x&gt;") && !out.includes("<x>"), "title escaped");
  assert(out.includes("fonts.googleapis.com/css2?family=X") && !out.includes("evil.example"), "only the font service");
  assert(out.includes("<script>(function installNav(") && out.includes("addEventListener(\"keydown\""), "navigation is inlined");
  assert((out.match(/<script/g) ?? []).length === 1 && out.includes(VIEW_CSS), "one script, the view CSS");
  assert(!/<script[^>]*\bsrc=/i.test(out) && !/\bhttps?:\/\/(?!fonts\.)/.test(out.replace(/xmlns="[^"]*"/g, "")), "no other host");
});
