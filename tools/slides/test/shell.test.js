// SHELL2.12: the page wears the shared shell (toolbar, Export window, status line); an embed is disconnected.
import { installDom } from "./dom-stub.js";
import { slidesExports } from "../src/export.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };

async function withMount(options, fn) {
  const dom = installDom();
  try {
    const { mount } = await import("../src/index.js");
    const el = dom.element(), tool = await mount(el, options);
    try { await fn(el, tool, dom); } finally { tool.destroy(); }
    assert([...dom.log.listeners].every(([n]) => n !== el), "listener left on the element");
  } finally { dom.restore(); }
}

Deno.test("mount() draws the shell: toolbar, status line, side panes, undo and the views", () => withMount({}, (el) => {
  const h = el.innerHTML;
  assert(h.includes("fe-toolbar") && h.includes("fe-statusbar") && h.includes('class="fe-help"'));
  assert(h.includes('data-cmd="exportWindow"') && h.includes('data-cmd="help"'));
  assert(!h.includes("data-html"), "data-html");
  for (const added of ["fe-resizer", 'class="slides-pane"', 'data-cmd="undo"', 'data-cmd="redo"', 'data-mode="slides"', 'data-mode="source"', 'data-slide="duplicate"', 'data-block="table"', "slides-format", "fe-export", "slides-hl", "slides-source-wrap", "slides-others"]) assert(h.includes(added), added);
  for (const kept of ["data-md", 'data-cmd="open"', "data-open-deck", "data-save-deck", "data-insert", "data-layout", "data-present", "data-print", "<textarea", "<iframe"]) assert(h.includes(kept), kept);
  assert(!/<a [^>]*href/.test(h), "a link out");
}));

Deno.test("BUG19 layout: figures, equations and circuits in the left pane; the work area is the Markdown column and the slide only", () => withMount({}, (el) => {
  const h = el.innerHTML, wi = h.indexOf("slides-work"), fi = h.indexOf("slides-figure-list");
  assert(fi > 0 && fi < wi, "figure lists come before (left of) the work area");
  const work = h.slice(wi);
  assert(!work.includes("slides-figure-list"), "no figure list in the work area");
  assert(work.indexOf("slides-source-wrap") < work.indexOf("slides-preview"), "Markdown before slide");
  assert(/class="code-entry slides-hl"/.test(work) && /<textarea class="code-entry slides-source"/.test(work), "highlighted code-entry markdown box");
  const css = Deno.readTextFileSync(new URL("../slides.css", import.meta.url));
  assert(/\.slides-work \{[^}]*grid-template-columns: minmax\(14rem, 1fr\) minmax\(0, 2fr\)/.test(css), "one third and two thirds");
}));

Deno.test("an embedded mount is disconnected: marked, and it keeps its own draft", () => withMount({ embedded: true }, (el, tool) => {
  const fe = el.querySelector(".fe");
  assert("data-embed" in fe.attrs && "data-embedded" in fe.attrs);
  const set = [];
  globalThis.localStorage.setItem = (k) => set.push(k);
  tool.app.source.value = "# x";
  return new Promise((done) => {
    for (const f of tool.app.source._ls.get("input")) f();
    setTimeout(() => { assert(set.length && set.every((k) => k.startsWith("embed/")), `keys: ${set}`); done(); }, 300);
  });
}));

Deno.test("the Export window offers HTML, Markdown and the deck; HTML is ticked at once and its file waits for the drawing", async () => {
  let drawn;
  const saved = [], drawing = new Promise((ok) => { drawn = ok; });
  const p = slidesExports({
    stem: () => "my_deck", html: () => drawing.then(() => "<html>"), markdown: () => "# md", deck: () => Promise.resolve(new Blob(["zip"])),
    save: (name) => saved.push(name),
  });
  p.begin();
  const items = p.describe().items;
  assert(items.every((i) => !i.disabled) && items.filter((i) => i.checked).map((i) => i.id).join() === "html", "HTML alone is ticked while the deck is still drawing");
  const early = p.files("data", { items: ["html"] });
  drawn();
  assert((await early).files.map((f) => `${f.path} ${f.size}`).join() === "my_deck.html 6");
  const state = { items: ["html", "markdown", "deck"] };
  assert((await p.files("data", state)).files.map((f) => f.path).join() === "my_deck.html,my_deck.md,deck.zip");
  assert(await p.run("data", state) === "Downloaded 3 files.");
  assert(saved.join() === "my_deck.html,my_deck.md,deck.zip");
});

Deno.test("the page loads the shell's styles", async () => {
  const q = await Deno.readTextFile(new URL("../index.qmd", import.meta.url));
  assert(q.includes("editor.css") && q.includes("editor-shell.css") && q.includes('class="fe-mount"'));
});
