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

Deno.test("raw HTML stays at Marp's allow-list; no script, no emoji images, one theme at 1280 by 720 with a print page", () => {
  const { html, css } = deck.render('---\ntheme: gaia\n---\n\n<script>alert(1)</script> <img src="x" onerror="alert(1)"> <br> :smile: \u{1F600}\n');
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
