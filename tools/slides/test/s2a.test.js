// S2a: the lecture theme, remote-only @import stripping, and the class layouts.
import { Marp } from "../src/third_party/marp/marp.js";
import { createDeck, blockRemote } from "../src/deck.js";
import { validateTheme } from "../src/themes.js";
import { applyEdit, classAt, setClass, setLayout, toggleClass } from "../src/insert.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const same = (a, b) => assert(a === b, `${JSON.stringify(a)} != ${JSON.stringify(b)}`);
const read = (p) => Deno.readTextFileSync(new URL(p, import.meta.url));
const suite = read("../src/marp-theme.css"), lecture = read("../src/lecture-theme.css");
const COUNT = `@import url("data:text/css,html{counter-reset:fig tab lst ex}.a{content-visibility:visible!important}");`;

Deno.test("lecture is a built-in theme with roles only", () => {
  const deck = createDeck(Marp, suite, [lecture]);
  assert(deck.themes()[0] === "suite" && deck.themes().includes("lecture"), deck.themes().join());
  const { css } = deck.render("---\ntheme: lecture\n---\n<!-- _class: split truth out2 -->\n# A\n");
  assert(/counter-reset:\s*fig tab lst ex/.test(css), "counters reset");
  assert(!/@import/.test(css), "no import left");
  for (const c of ["title", "divider", "split", "wide-left", "wide-right", "truth", "out1", "out4", "equation", "diagram", "example", "question", "summary", "references", "same"]) assert(lecture.includes(`.${c}`), c);
  for (const t of ['"Fig. "', '"TABLE "', '"Listing "']) assert(lecture.includes(t), t);
  assert(!/#[0-9a-f]{3,8}\b|rgb\(|https?:/i.test(lecture), "no literal colour or address");
  assert(!validateTheme("/* @theme lecture */\nsection{}").ok, "name taken");
});

Deno.test("data: CSS imports are inlined; every other @import goes", () => {
  const ok = blockRemote(`${COUNT}\nsection{}`, { css: true });
  same(ok.blocked, 0);
  assert(ok.text.includes("html{counter-reset:fig tab lst ex}.a{content-visibility:visible!important}") && !ok.text.includes("@import"), ok.text);
  for (const bad of ["@import 'https://x.com/a.css';", "@import url(//x.com/a.css);", "@import url(\"http://x.com/a;b.css\");"]) {
    const r = blockRemote(`${bad}\np{}`, { css: true });
    assert(r.blocked === 1 && !/x\.com/.test(r.text) && r.text.includes("p{}"), r.text);
  }
  const nested = blockRemote(`@import url("data:text/css,@import url(https://x.com/a.css);p{background:url(https://x.com/b.png)}");`, { css: true });
  assert(!/x\.com/.test(nested.text) && nested.blocked === 2, nested.text);
  same(blockRemote(`@import url("data:text/css;base64,${btoa("p{}")}");`, { css: true }).text, "p{}");
  assert(!blockRemote(COUNT).text.includes("counter-reset"), "HTML text is not inlined");
});

Deno.test("an inline style's data import survives a render", () => {
  const { css } = createDeck(Marp, suite).render(`<style>\n${COUNT}\n</style>\n\n# A\n`);
  assert(/counter-reset:\s*fig tab lst ex/.test(css), css.slice(0, 200));
});

Deno.test("class comment is read, also over several lines, and written", () => {
  const deck = "<!--\n_class: title\n-->\n\n# A\n\n---\n\n# B\n";
  same(classAt(deck, 0), "title");
  same(classAt(deck, deck.indexOf("# B")), "");
  same(applyEdit(deck, setClass(deck, 0, "divider")), "<!-- _class: divider -->\n\n# A\n\n---\n\n# B\n");
  const b = applyEdit(deck, setClass(deck, deck.indexOf("# B"), "split"));
  assert(b.endsWith("---\n<!-- _class: split -->\n\n# B\n"), b);
  same(applyEdit(deck, setClass(deck, 0, "")), "\n# A\n\n---\n\n# B\n");
  same(classAt("```\n<!-- _class: title -->\n```\n", 0), "");
});

Deno.test("class and grid layouts replace each other", () => {
  const g = applyEdit("# A\n", setLayout("# A\n", 0, "side"));
  const c = applyEdit(g, setClass(g, 0, "summary"));
  assert(!c.includes("_layout") && c.includes("_class: summary"), c);
  const back = applyEdit(c, setLayout(c, 0, "side"));
  assert(!back.includes("_class") && back.includes("_layout: side"), back);
});

Deno.test("toggling classes combines split, truth and modifiers", () => {
  same(toggleClass("", "split"), "split");
  same(toggleClass("split", "wide-right"), "split wide-right");
  same(toggleClass("split wide-right", "wide-left"), "split wide-left");
  same(toggleClass("", "out2"), "truth out2");
  same(toggleClass("split truth out2", "out3"), "split truth out3");
  same(toggleClass("split truth out2", "truth"), "split");
  same(toggleClass("split truth out2 same lead", "summary"), "summary same lead");
  same(toggleClass("summary", "split"), "split");
  same(toggleClass("split wide-left", "split"), "");
});
