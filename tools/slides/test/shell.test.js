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
  for (const kept of ["data-open", "data-save-deck", "data-insert", "data-layout", "data-present", "data-print", "<textarea", "<iframe"]) assert(h.includes(kept), kept);
  assert(!/<a [^>]*href/.test(h), "a link out");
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

Deno.test("the Export window offers HTML, Markdown and the deck; HTML waits for the drawing", async () => {
  let ready = false;
  const saved = [];
  const p = slidesExports({
    stem: () => "my_deck", html: () => "<html>", markdown: () => "# md", deck: () => Promise.resolve(new Blob(["zip"])),
    ready: () => ready, save: (name) => saved.push(name),
  });
  p.begin();
  assert(p.describe().items.find((i) => i.id === "html").disabled);
  ready = true; p.begin();
  assert(p.describe().items.every((i) => !i.disabled));
  const state = { items: ["html", "markdown", "deck"] };
  assert((await p.files("data", state)).files.map((f) => f.path).join() === "my_deck.html,my_deck.md,deck.zip");
  assert(await p.run("data", state) === "Downloaded 3 files.");
  assert(saved.join() === "my_deck.html,my_deck.md,deck.zip");
});

Deno.test("the page loads the shell's styles", async () => {
  const q = await Deno.readTextFile(new URL("../index.qmd", import.meta.url));
  assert(q.includes("editor.css") && q.includes("editor-shell.css") && q.includes('class="fe-mount"'));
});
