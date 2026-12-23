// SL2c2: the theme builder (Theme pane) takes only site tokens; live preview CSS; built themes are usable by the Marp render and export.
import { Marp } from "../src/third_party/marp/marp.js";
import { createDeck } from "../src/deck.js";
import { BUILDER_FIELDS, COLOURS, DEFAULTS, FONTS, buildTheme, cleanSpec, previewCss, readSpec } from "../src/themebuilder.js";
import { TOKENS } from "../src/essentials.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const base = () => Deno.readTextFileSync(new URL("../src/marp-theme.css", import.meta.url));
const HEX = /#[0-9a-fA-F]{3,8}\b/;

Deno.test("colour choices are the suite tokens only", () => {
  assert(COLOURS.length === TOKENS.length && COLOURS.every(([v], i) => v === TOKENS[i][1]), "choices come from TOKENS");
  for (const [v] of COLOURS) assert(/^var\(--fig-[a-z-]+\)$/.test(v), v);
  assert(!buildTheme({ accent: "#aa3300" }).ok, "hex refused");
  assert(!buildTheme({ ink: "red" }).ok, "named colour refused");
  assert(!buildTheme({ background: "var(--role-surface)" }).ok, "non-figure token refused");
  assert(buildTheme({ accent: "var(--fig-high)" }).ok, "token accepted");
});
Deno.test("font choices are the site fonts only", () => {
  assert(FONTS.length === 2 && FONTS.map(([v]) => v).join() === "var(--fig-font),var(--fig-font-mono)", JSON.stringify(FONTS));
  assert(!buildTheme({ font: "Arial" }).ok, "typed font refused");
  assert(!buildTheme({ font: "var(--fig-font-mono)", mono: "Courier" }).ok, "code font fixed to the site");
  assert(buildTheme({ font: "var(--fig-font-mono)" }).ok, "site mono accepted as body font");
});
Deno.test("built theme has no literal colour or font name", () => {
  const r = buildTheme({ name: "mine" });
  assert(r.ok && !HEX.test(r.css), "no hex in CSS");
  assert(!/font-family: [^v]/.test(r.css.replace(/\/\* builder .*\*\//, "")), "every font-family is a site token");
  assert(readSpec(r.css).font === DEFAULTS.font, "reads back");
});
Deno.test("the form lists every field the builder takes", () => {
  assert(BUILDER_FIELDS.map(([k]) => k).join() === "name,background,ink,accent,shade,font,size,h1,h2", BUILDER_FIELDS.map(([k]) => k).join());
  for (const [k, , kind] of BUILDER_FIELDS) assert(k in DEFAULTS && ["text", "colour", "font", "number"].includes(kind), k);
  assert(!BUILDER_FIELDS.some(([k]) => k === "mono"), "no code-font field");
});
Deno.test("live preview CSS: same rules, name not checked, empty when invalid", () => {
  const css = previewCss({ name: "default", accent: "var(--fig-high)" });
  assert(css.includes("color: var(--fig-high)") && css.includes("@theme default"), "preview CSS");
  assert(previewCss({ accent: "#fff" }) === "", "invalid gives nothing");
  assert(cleanSpec({ size: 5 }).ok === false, "size checked");
});
Deno.test("a built theme is used by the Marp render (the HTML export path)", () => {
  const deck = createDeck(Marp, base());
  const r = buildTheme({ name: "suitex", accent: "var(--fig-high)", size: 28 });
  assert(deck.addTheme(r.css).ok, "loader accepts");
  assert(deck.themes().includes("suitex"), "listed");
  const out = deck.render("---\ntheme: suitex\n---\n\n# Title\n\ntext\n");
  assert(out.css.includes("var(--fig-high)") && out.css.includes("28px"), "rendered with the theme");
});
Deno.test("the Add theme modal is gone; the Theme pane is the builder", () => {
  const src = Deno.readTextFileSync(new URL("../src/app.js", import.meta.url));
  assert(!/themeDialog/.test(src) && !/<h2>Add theme<\/h2>/.test(src), "no modal");
  assert(/data-build-preview/.test(src) && /previewCss\(bspec\(\)\)/.test(src), "preview wired");
});
