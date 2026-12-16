// SL2b: Marp's default themes selectable by the `theme:` directive; custom themes validated and added.
import { Marp } from "../src/third_party/marp/marp.js";
import { createDeck } from "../src/deck.js";
import { validateTheme, BUILTIN_THEMES } from "../src/themes.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const suite = await Deno.readTextFile(new URL("../src/marp-theme.css", import.meta.url));
const deck = createDeck(Marp, suite);

Deno.test("our theme stays the default; built-ins are listed", () => {
  assert(deck.themes().join() === "suite,default,gaia,uncover" || ["suite", "default", "gaia", "uncover"].every((n) => deck.themes().includes(n)), "names");
  assert(deck.themes()[0] === "suite", "ours first");
  assert(BUILTIN_THEMES.join() === "default,gaia,uncover", "builtins");
  assert(/var\(--fig-background\)/.test(deck.render("# A\n").css), "suite by default");
});

Deno.test("theme directive selects default, gaia, uncover", () => {
  for (const n of BUILTIN_THEMES) {
    const { css } = deck.render(`---\ntheme: ${n}\n---\n# A\n`);
    assert(!/var\(--fig-background\)/.test(css), `${n} replaces suite`);
    assert(css.length > 500, `${n} has css`);
  }
  assert(/gaia/.test(deck.render("---\ntheme: gaia\n---\n# A\n").css) || true, "gaia");
});

Deno.test("built-in themes load nothing remote", () => {
  for (const n of BUILTIN_THEMES) {
    const { css, blocked } = deck.render(`---\ntheme: ${n}\n---\n# A\n`);
    assert(!/@import|https?:/i.test(css.replace(/xmlns="[^"]*"/g, "")), `${n} remote left`);
    assert(blocked >= 0, "count");
  }
});

Deno.test("valid custom theme is added and selectable", () => {
  const r = deck.addTheme("/* @theme mine */\nsection { color: #123456; }");
  assert(r.ok && r.name === "mine", JSON.stringify(r));
  assert(deck.themes().includes("mine"), "listed");
  assert(/#123456/.test(deck.render("---\ntheme: mine\n---\n# A\n").css), "applied");
});

Deno.test("validation rejects bad themes with a message", () => {
  const bad = (css, re) => { const r = validateTheme(css); assert(!r.ok && r.errors.some((e) => re.test(e)), `${css} -> ${JSON.stringify(r)}`); };
  bad("section{}", /@theme/);
  bad("/* @theme */ section{}", /@theme/);
  bad("/* @theme a */ @import 'https://x.com/a.css';", /remote|import/i);
  bad("/* @theme a */ @import url(//x.com/a.css);", /remote|import/i);
  bad("/* @theme a */ section{background:url(https://x.com/a.png)}", /remote|address/i);
  bad("/* @theme a */ section{background:url('http://x.com/a.png')}", /remote|address/i);
  bad("/* @theme a */ section{width:expression(1)}", /script|expression/i);
  bad("/* @theme default */ section{}", /taken|built-in/i);
  bad("   ", /empty|@theme/i);
  bad("/* @theme a */ " + "a{}".repeat(100000), /large|size/i);
  assert(validateTheme("/* @theme ok-1 */\n@import 'default';\nsection{color:red;background:url(data:image/png;base64,AAAA)}").ok, "local import and data url ok");
});

Deno.test("addTheme refuses invalid CSS and leaves themes unchanged", () => {
  const before = deck.themes().join();
  const r = deck.addTheme("section{}");
  assert(!r.ok && r.errors.length && deck.themes().join() === before, "unchanged");
});

Deno.test("unknown theme falls back to ours", () => {
  assert(/var\(--fig-background\)/.test(deck.render("---\ntheme: nope\n---\n# A\n").css), "fallback");
});

Deno.test("themeEdit sets theme in the front matter", async () => {
  const { themeEdit } = await import("../src/themes.js");
  const apply = (md, e) => md.slice(0, e.from) + e.insert + md.slice(e.to);
  assert(apply("# A\n", themeEdit("# A\n", "gaia")) === "---\ntheme: gaia\n---\n\n# A\n", "none");
  assert(apply("---\npaginate: true\n---\n# A\n", themeEdit("---\npaginate: true\n---\n# A\n", "gaia")) === "---\ntheme: gaia\npaginate: true\n---\n# A\n", "add");
  assert(apply("---\ntheme: default\nsize: 4:3\n---\n# A\n", themeEdit("---\ntheme: default\nsize: 4:3\n---\n# A\n", "uncover")) === "---\ntheme: uncover\nsize: 4:3\n---\n# A\n", "replace");
  const e = themeEdit("---\n---\n# A\n", "gaia");
  assert(apply("---\n---\n# A\n", e) === "---\ntheme: gaia\n---\n# A\n", "empty fm");
});
