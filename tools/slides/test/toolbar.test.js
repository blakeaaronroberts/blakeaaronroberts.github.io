// SLIDESFIX: the toolbar is icons with a name and a tooltip; the file commands share one group with Export (browser checks 12, 13 and 15).
import { installDom } from "./dom-stub.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };

async function toolbar() {
  const dom = installDom();
  try {
    const { mount } = await import("../src/index.js");
    const el = dom.element(), tool = await mount(el, {}), h = el.innerHTML;
    tool.destroy();
    return h.slice(h.indexOf('class="fe-toolbar"'), h.indexOf('class="fe-rail"'));
  } finally { dom.restore(); }
}
const buttons = (h) => [...h.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].map(([, attrs, inner]) => ({ attrs, text: inner.replace(/<svg[\s\S]*?<\/svg>/g, "").trim() }));

Deno.test("SLIDESFIX: every toolbar button but Export shows an icon, no words, and has a name and a tooltip", async () => {
  const all = buttons(await toolbar());
  assert(all.length >= 12, `${all.length} buttons`);
  for (const b of all) {
    if (b.attrs.includes("fe-export")) { assert(b.text === "Export"); continue; }
    assert(!/[A-Za-z]{2,}/.test(b.text), `words: ${b.text}`);
    assert(/aria-label="[^"]+"/.test(b.attrs), `no name: ${b.attrs}`);
    assert(/data-tip="[^"]+"/.test(b.attrs), `no tooltip: ${b.attrs}`);
  }
});

Deno.test("SLIDESFIX: Print and Present are left of the file commands; one Open for Markdown (the rail's)", async () => {
  const h = await toolbar(), at = (s) => { const i = h.indexOf(s); assert(i >= 0, s); return i; };
  assert(!/data-open[ >]/.test(h), "a second Open");
  const file = at('aria-label="File"');
  for (const s of ["data-present", "data-print", 'data-cmd="help"']) assert(at(s) < file, s);
  for (const s of ["data-open-deck", "data-open-folder", "data-save aria", "data-save-deck", "data-save-folder", "exportWindow"]) assert(at(s) > file, s);
});

Deno.test("SLIDESFIX: slides.css leaves the bar's height and button width to the shell, but wraps on a phone", async () => {
  const css = await Deno.readTextFile(new URL("../slides.css", import.meta.url));
  const [wide] = css.split("@media");
  assert(!/fe-toolbar[^{]*\{[^}]*(flex-wrap: wrap|width: auto)/.test(wide));
});

Deno.test("SLIDESFIX: on a real tree the right group reads Undo, Redo, Open, the deck's commands, Export last; no File group is left", async () => {
  const { fakeEnv, element } = await import("../../shared/test/shell-dom.js");
  const { createShell } = await import("../../shared/src/editor/shell/index.js");
  const { normalizeRail } = await import("../../shared/src/editor/shell/rail.js");
  const { TOOLBAR, placeFileCommands } = await import("../src/toolbar.js");
  for (const k of ["MutationObserver", "ResizeObserver"]) globalThis[k] ??= class { observe() {} disconnect() {} };   // the stub DOM above takes its own away
  globalThis.requestAnimationFrame ??= (f) => f();
  const env = fakeEnv(), root = element("div", env.doc);
  const shell = createShell(root, { label: "Slides", openable: true, panes: [], sections: [{ name: "slides", html: "" }], status: {}, groups: TOOLBAR }, { win: env.win, doc: env.doc });
  shell.mountPanes({ rail: normalizeRail(undefined), getView: () => "slide", sheet: false, save: () => {} });
  placeFileCommands(root);
  const ctl = shell.toolbar.querySelector(".fe-rail-ctl");
  const names = ctl.querySelectorAll("button").map((b) => b.attrs["aria-label"] ?? b.textContent.trim());
  const want = ["Undo", "Redo", "Open .md", "Open deck", "Open deck folder", "Save .md", "Save deck", "Save deck folder", "Export"];
  assert(JSON.stringify(names) === JSON.stringify(want), names.join());
  const groups = shell.toolbar.children.filter((c) => c.className.includes("fe-group")).map((c) => c.attrs["aria-label"]);
  assert(groups.join() === "View,Help,Open, save and export", groups.join());
});

Deno.test("SLIDESFIX: mount places the file commands, and Open asks for a Markdown file", async () => {
  const dom = installDom();
  try {
    const { mount } = await import("../src/index.js");
    const el = dom.element(), tool = await mount(el, {});
    const open = el.querySelector('.fe-rail-ctl [data-cmd="open"]');
    assert(open.getAttribute("aria-label") === "Open .md", "mount did not place the file commands");
    let asked = 0; el.querySelector("[data-md]").click = () => { asked++; };
    const button = { disabled: false, getAttribute: () => "open" };
    for (const f of el.querySelector(".fe")._ls.get("click")) f({ target: { closest: (s) => (s === "[data-cmd]" ? button : null) } });
    assert(asked === 1, `${asked} file requests`);
    tool.destroy();
  } finally { dom.restore(); }
});
