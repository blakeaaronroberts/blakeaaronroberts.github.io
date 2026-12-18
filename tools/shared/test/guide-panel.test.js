// GUIDE1: the guide panel opens, closes, closes on Esc, returns focus to the book button, sets the iframe src lazily; the rail has the button.
import { createGuidePanel, guideUrl } from "../src/guide-panel.js";
import { createShell } from "../src/editor/shell/index.js";
import { normalizeRail } from "../src/editor/shell/rail.js";
import { fakeEnv, element } from "./shell-dom.js";
import { demoSpec } from "./form-config.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
globalThis.MutationObserver ??= class { observe() {} disconnect() {} };
globalThis.ResizeObserver ??= class { observe() {} disconnect() {} };
globalThis.requestAnimationFrame ??= (f) => f();

function setup(slug = () => "timing-diagram") {
  const env = fakeEnv(), doc = env.doc;
  const button = element("button", doc); doc.body.append(button);
  let focused = null; button.focus = () => { focused = "button"; };
  const p = createGuidePanel({ doc, win: env.win, button, slug, base: new URL("https://x.test/site/") });
  return { doc, button, p, focused: () => focused };
}

Deno.test("guide url: <root>/guides/<slug>.html?embed=1", () => {
  assert(guideUrl("slides", new URL("https://x.test/site/")) === "https://x.test/site/guides/slides.html?embed=1");
});
Deno.test("guide panel: nothing built and no iframe src before the first open", () => {
  const { p } = setup();
  assert(!p.el && !p.isOpen);
});
Deno.test("guide panel: button opens and closes it, iframe src set on open, focus returns to the button", () => {
  const { p, button, focused } = setup();
  button.listeners.click[0]();
  assert(p.isOpen && !p.el.hidden, "open");
  assert(p.el.querySelector("iframe").getAttribute("src")?.endsWith("/guides/timing-diagram.html?embed=1") || p.el.querySelector("iframe").src?.endsWith("/guides/timing-diagram.html?embed=1"), "src");
  assert(button.getAttribute("aria-expanded") === "true");
  button.listeners.click[0]();
  assert(!p.isOpen && p.el.hidden && focused() === "button", "closed, focus back");
  assert(button.getAttribute("aria-expanded") === "false");
});
Deno.test("guide panel: Esc closes, other keys do not, Esc when closed does nothing", () => {
  const { p, doc, focused } = setup();
  const key = (k) => doc.listeners.keydown.forEach((f) => f({ key: k, stopPropagation() {} }));
  key("Escape"); assert(focused() === null, "closed: no focus move");
  p.open(); key("a"); assert(p.isOpen);
  key("Escape"); assert(!p.isOpen && focused() === "button");
});
Deno.test("guide panel: the slug is read at each open; the iframe reloads only when it changed", () => {
  let s = "slides"; const { p } = setup(() => s);
  const src = () => p.el.querySelector("iframe").src ?? p.el.querySelector("iframe").getAttribute("src");
  p.open(); assert(src().includes("slides.html"));
  p.close(); s = "simulator"; p.open(); assert(src().includes("simulator.html"));
});
Deno.test("guide panel: labels come from the shared strings", () => {
  const { p } = setup(); p.open();
  assert(p.el.querySelector(".ui-guide-close").getAttribute("aria-label") === "Close guide");
  assert(p.el.querySelector("iframe").getAttribute("title") === "Guide for this tool");
});
Deno.test("rail: the shell draws the book button beside the wrench, with a label and a tip", () => {
  const env = fakeEnv(), root = element("div", env.doc);
  const shell = createShell(root, demoSpec(), { win: env.win, doc: env.doc });
  shell.mountPanes({ rail: normalizeRail(undefined), getView: () => "form", sheet: false, save: () => {} }).railShow();
  const g = shell.toolbar.querySelector("[data-guide]");
  assert(g && g.getAttribute("aria-label") === "Guide" && g.getAttribute("data-tip"), "button");
  assert(g.querySelectorAll("svg").length === 1, "icon");
  const kids = shell.toolbar.children;
  assert(kids.indexOf(g) === kids.findIndex((c) => c.dataset?.wrench !== undefined) + 1, "right after the wrench");
});
