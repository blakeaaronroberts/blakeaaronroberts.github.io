// W1: the quick embed, the one grouped Tools menu, square corners and the control-edge role.
// Run: quarto run tools/shared/test/run.js
import { EDITOR_HEIGHT, NOT_KEPT, SIZE_MESSAGE, embedded, isEmbed, leavesPage, leaving, startEmbed, storageKey } from "../src/embed.js";
import { TOOLS } from "../src/tools.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const repo = new URL("../../../", import.meta.url);
const read = (p) => Deno.readTextFile(new URL(p, repo));
const PAGE = "https://example.org/tools/logic/kmap/?embed";

Deno.test("?embed is recognised with or without a value, beside other parameters", () => {
  for (const s of ["?embed", "?embed=1", "?expr=AB&embed"]) assert(isEmbed(s), s);
  for (const s of ["", "?open=embed.json", "?embedded"]) assert(!isEmbed(s), s);
});

Deno.test("a link to another page leaves; a download or an anchor on this page does not", () => {
  for (const h of ["../solver/?expr=A", "../../figure-editor/", "https://wavedrom.com", "/", "mailto:list"]) assert(leavesPage(h, PAGE), h);
  for (const h of ["#top", "?kind=pos", "blob:https://example.org/1234", "data:text/plain,a"]) assert(!leavesPage(h, PAGE), h);
});

/** The few parts of a window that startEmbed touches. */
function fake(search, { framed = true, logic = true } = {}) {
  const messages = [], classes = new Set(), removed = [];
  const link = (href, download = false) => ({ getAttribute: () => href, hasAttribute: () => download, removeAttribute: () => removed.push(href) });
  const observers = [];
  let bottom = 900;
  class Observer { constructor(fn) { observers.push(fn); } observe() {} }
  const doc = {
    readyState: "complete", body: {}, documentElement: { classList: { add: (c) => classes.add(c) } },
    querySelectorAll: () => [link("../solver/"), link("blob:x", true), link("#here")],
    querySelector: () => (logic ? { getBoundingClientRect: () => ({ bottom }) } : null),
  };
  const win = { location: { search, href: `https://example.org/tools/logic/kmap/${search}` }, MutationObserver: Observer, ResizeObserver: Observer, scrollY: 0 };
  win.parent = framed ? { postMessage: (m) => messages.push(m) } : win;
  return { win, doc, messages, classes, removed, grow: (h) => { bottom = h; observers.at(-1)(); } };
}

Deno.test("without ?embed nothing happens", () => {
  const f = fake("?expr=AB");
  assert(startEmbed("kmap", f) === false && f.classes.size === 0 && f.messages.length === 0 && f.removed.length === 0);
});

Deno.test("an embedded page is marked, loses links that leave, turns site search off and reports its height as it changes", () => {
  const f = fake("?embed");
  assert(startEmbed("kmap", f) === true && f.classes.has("ts-embed"));
  assert(f.removed.join() === "../solver/", `only the link to another page: ${f.removed}`);
  assert(typeof f.win.quartoOpenSearch === "function" && f.win.quartoOpenSearch() === undefined, "search shortcut does nothing");
  f.grow(900); f.grow(1200.4);
  assert(JSON.stringify(f.messages) === JSON.stringify([{ type: SIZE_MESSAGE, tool: "kmap", height: 900 }, { type: SIZE_MESSAGE, tool: "kmap", height: 1201 }]), JSON.stringify(f.messages));
});

Deno.test("an editor sends one fixed height; a page that is not in a frame sends nothing", () => {
  const editor = fake("?embed", { logic: false });
  startEmbed("figure-editor", editor);
  assert(editor.messages.length === 1 && editor.messages[0].height === EDITOR_HEIGHT);
  const alone = fake("?embed", { framed: false });
  startEmbed("kmap", alone);
  assert(alone.messages.length === 0);
});

Deno.test("leaving marks a node", () => {
  const set = [];
  const node = { setAttribute: (k) => set.push(k) };
  assert(leaving(node) === node && set.join() === "data-leaves");
});

Deno.test("every tool page starts the embed with its own id, and the early include is on every tool page", async () => {
  for (const t of TOOLS) {
    const q = await read(`tools/${t.path}index.qmd`);
    assert(q.includes(`startEmbed("${t.id}")`), `${t.id} calls startEmbed`);
  }
  assert((await read("tools/_metadata.yml")).includes("- ../_includes/embed.html"));
  assert((await read("_includes/embed.html")).includes('classList.add("ts-embed")'));
});

Deno.test("an embed hides the navbar, the footer and everything marked as leading away", async () => {
  const css = await read("tools/shared/shell.css");
  assert(/html\.ts-embed :is\(#quarto-header, footer\.footer, \.nav-footer, \.an-link, \.quarto-title-block, \[data-leaves\]\) \{ display: none !important; \}/.test(css));
  for (const app of ["analyze", "kmap", "solver", "truth-table"]) {
    const src = await read(`tools/logic/${app}/src/app.js`);
    assert(!/Open in |Send to|Copy and send|sendToFigureEditor/.test(src), `${app} has no control that sends its work to another tool`);
  }
});
Deno.test("the navbar's Tools menu is the only one: Circuits and Systems headings, and every nav tool", async () => {
  const yml = (await read("_quarto.yml")).replace(/\r/g, "");
  const menu = yml.slice(yml.indexOf("- text: Tools\n"), yml.indexOf("- text: Toys\n"));
  const at = (name) => menu.search(new RegExp(`- text: ${name}( +#.*)?\n`));
  assert(at("Circuits") >= 0 && at("Systems") > at("Circuits"), "headings");
  for (const t of TOOLS.filter((t) => t.nav !== false)) assert(at(t.name) >= 0, `${t.name} is in the Tools menu`);
  for (const p of ["tools/shared/src/shell.js", "tools/timing/src/shell.js", "tools/shared/shell.css"]) assert(!/navHtml|ts-menu/.test(await read(p)), `${p} still has a toolbar Tools menu`);
});

const CSS = ["tools/shared/shell.css", "tools/shared/svinput.css", "tools/schematic-editor/editor.css", "tools/timing/src/timing.css",
  "tools/shared/logic.css", "tools/logic/kmap/src/kmap.css", "tools/logic/truth-table/src/table.css",
  "tools/logic/solver/src/solver.css", "tools/logic/number-systems/src/numbers.css", "tools/logic/function-lab/src/lab.css"];

Deno.test("tool stylesheets use only the radius tokens (circles stay round; canvases square)", async () => {
  for (const p of CSS) {
    const bad = [...(await read(p)).matchAll(/border-radius:\s*([^;}]+)/g)].map((m) => m[1].trim()).filter((v) => !["0", "50%", "var(--ui-r-sm)", "var(--ui-r-md)", "var(--ui-r-lg)", "calc(var(--ui-r-sm) - 1px)"].includes(v));
    assert(bad.length === 0, `${p}: ${bad.join(", ")}`);
  }
});

Deno.test("--role-edge is derived from roles and reaches 3:1 on the background and the surface of both site themes", async () => {
  const scss = await read("custom.scss");
  const share = scss.match(/--role-edge: color-mix\(in srgb, var\(--role-muted\) (\d+)%, var\(--role-background\)\);/);
  assert(share, "--role-edge in custom.scss");
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const lum = (c) => c.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  for (const mode of ["light", "dark"]) {
    const theme = await read(`themes/blueprint/${mode}.scss`);
    const get = (name) => rgb(theme.match(new RegExp(`\\$${name}:\\s*(#[0-9a-fA-F]{6})`))[1]);
    const bg = get("body-bg"), surface = get("role-surface"), muted = get("role-muted");
    const edge = muted.map((v, i) => (v * share[1] + bg[i] * (100 - share[1])) / 100);
    for (const [on, c] of [["background", bg], ["surface", surface]]) assert(contrast(edge, c) >= 3, `${mode}, on ${on}: ${contrast(edge, c).toFixed(2)}`);
  }
});

Deno.test("EMB1.2: an embed keeps the site's project name and copy format under embed/", async () => {
  const page = (search, cls = false) => ({ location: { search }, document: { documentElement: { classList: { contains: () => cls } } } });
  assert(storageKey("project-name", page("?embed")) === "embed/project-name");
  assert(storageKey("fe-copy-format", page("", true)) === "embed/fe-copy-format", "a curated page is marked by its class");
  assert(storageKey("project-name", page("?expr=A")) === "project-name" && !embedded(page("")));
  assert(storageKey("x", {}) === "x", "no window: the plain key");
  for (const f of ["shell.js", "output-actions.js"]) assert((await read(`tools/shared/src/${f}`)).includes("storageKey("), f);
});

Deno.test("EMB1.2: a storage that throws shows a note; one that works shows none", () => {
  const run = (localStorage) => {
    const f = fake("?embed"), notes = [];
    f.doc.createElement = () => ({ setAttribute() {} });
    f.doc.body = { prepend: (n) => notes.push(n) };
    f.win.localStorage = localStorage;
    startEmbed("kmap", f);
    return notes;
  };
  const bad = run({ setItem() { throw new Error("blocked"); }, removeItem() {} });
  assert(bad.length === 1 && bad[0].textContent === NOT_KEPT && bad[0].className === "ts-embed-note");
  assert(run({ setItem() {}, removeItem() {} }).length === 0);
  assert(run(undefined).length === 0);
});

Deno.test("EMB1.2: embeds hide the title block, and ?theme= is read by embed.html", async () => {
  assert(/html\.ts-embed :is\([^)]*\.quarto-title-block/.test(await read("tools/shared/shell.css")));
  const h = await read("_includes/embed.html");
  assert(h.includes('get("theme")') && h.includes('"light"') && h.includes('"dark"') && h.includes("toggleColorMode"));
  assert(!h.includes("localStorage"), "the viewer's stored choice for the site is not written");
});
