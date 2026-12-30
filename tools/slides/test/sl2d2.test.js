// SL2d2: free-position boxes and the theme builder.
import { Marp } from "../src/third_party/marp/marp.js";
import { createDeck } from "../src/deck.js";
import { boxHtml, findBoxes, addBox, setBox, deleteBox, dragBox } from "../src/boxes.js";
import { buildTheme, readSpec, cleanSpec } from "../src/themebuilder.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };

Deno.test("box round trip in Markdown", () => {
  const t = "# A\n\ntext\n\n---\n\n# B\n";
  const a = addBox(t, 5, { x: 40, y: 60, w: 300, h: 120, text: "a < b & c" });
  assert(a.text.slice(a.from, a.to) === boxHtml({ x: 40, y: 60, w: 300, h: 120, text: "a < b & c" }), "span");
  const b = findBoxes(a.text);
  assert(b.length === 1 && b[0].x === 40 && b[0].w === 300 && b[0].text === "a < b & c", JSON.stringify(b));
  const m = setBox(a.text, 0, a.text.length, 0, { x: 50, w: 10 });
  const mb = findBoxes(m)[0];
  assert(mb.x === 50 && mb.y === 60 && mb.w === 20 && mb.h === 120, JSON.stringify(mb));
  assert(deleteBox(m, 0, m.length, 0) === t, JSON.stringify(deleteBox(m, 0, m.length, 0)));
  assert(setBox(t, 0, t.length, 0, { x: 1 }) === t, "no box");
});
Deno.test("drag moves and resizes", () => {
  const b = { x: 100, y: 100, w: 200, h: 100 };
  const mv = dragBox(b, "move", 10, -5);
  assert(mv.x === 110 && mv.y === 95, "move");
  const se = dragBox(b, "se", 50, 20);
  assert(se.w === 250 && se.h === 120 && se.x === 100, "se");
  const nw = dragBox(b, "nw", -50, -20);
  assert(nw.w === 250 && nw.x === 50 && nw.y === 80, JSON.stringify(nw));
  assert(dragBox(b, "se", -999, -999).w === 20, "min");
});
Deno.test("box renders with its position and survives the sanitiser", () => {
  const css = Deno.readTextFileSync(new URL("../src/marp-theme.css", import.meta.url));
  const md = addBox("# A\n", 0, { x: 40, y: 60, w: 300, h: 120, text: "hi <script>x</script>" }).text;
  const html = createDeck(Marp, css).render(md).html;
  assert(/left:40px/.test(html) && /width:300px/.test(html) && /class="sbox"/.test(html), "div kept");
  assert(!/<script/i.test(html), "no script");
});
Deno.test("theme builder makes a valid theme and reads it back", () => {
  const r = buildTheme({ name: "mine", size: 28, accent: "var(--fig-high)" });
  assert(r.ok && r.css.includes("@theme mine") && r.css.includes("var(--fig-high)"), r.errors.join());
  const s = readSpec(r.css);
  assert(s.name === "mine" && s.size === 28 && s.ink === "var(--fig-ink)", JSON.stringify(s));
  assert(readSpec("/* @theme x */ section{}") === null, "foreign");
  const deck = createDeck(Marp, Deno.readTextFileSync(new URL("../src/marp-theme.css", import.meta.url)));
  assert(deck.addTheme(r.css).ok, "loader accepts");
});
Deno.test("theme builder refuses bad input", () => {
  assert(!buildTheme({ name: "default" }).ok, "built-in name");
  assert(!buildTheme({ name: "a b" }).ok, "name");
  assert(!buildTheme({ accent: "url(http://x)" }).ok, "colour");
  assert(!buildTheme({ accent: "#aa3300" }).ok, "literal colour");
  assert(!buildTheme({ font: "x;} @import 'http://x" }).ok, "font");
  assert(!cleanSpec({ size: 5 }).ok, "size");
  assert(!buildTheme({ name: "mine" }, ["mine"]).ok, "taken");
});
Deno.test("SLIDESBUG: Add box with the caret in the front matter or a fenced block goes just after it", () => {
  const box = { x: 1, y: 2, w: 30, h: 40, text: "t" }, head = "---\nmarp: true\n---\n", code = "```figure\nsource: a\n```\n";
  assert(addBox(`${head}# A\n`, 0, box).text === `${head}${boxHtml(box)}\n# A\n`, addBox(`${head}# A\n`, 0, box).text);
  assert(addBox(`# A\n${code}end\n`, 8, box).text === `# A\n${code}${boxHtml(box)}\nend\n`, "fenced block");
});
