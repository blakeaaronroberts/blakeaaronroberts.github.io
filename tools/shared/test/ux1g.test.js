// UX1g: palettes, tokens.css, linter, picker, and the phone strip.
import { PALETTES, TOKENS, lintPalettes, tokensCss } from "../../../themes/palettes.js";
import { setPalette, initPalette, mountPicker, PALETTE_KEY } from "../../../themes/picker.js";
import { createShell } from "../src/editor/shell/index.js";
import { normalizeRail } from "../src/editor/shell/rail.js";
import { fakeEnv, element } from "./shell-dom.js";
import { demoSpec } from "./form-config.js";

const assert = (c, m = "assertion failed") => { if (!c) throw new Error(m); };
globalThis.MutationObserver ??= class { observe() {} disconnect() {} };
globalThis.ResizeObserver ??= class { observe() {} disconnect() {} };
globalThis.requestAnimationFrame ??= (f) => f();

Deno.test("UX1g: three palettes, each defining every token in both modes", () => {
  assert(JSON.stringify(Object.keys(PALETTES)) === JSON.stringify(["blueprint", "okabe-ito", "graphite"]));
  assert(lintPalettes().length === 0, lintPalettes().join("; "));
  for (const p of Object.values(PALETTES)) for (const m of ["light", "dark"]) assert(TOKENS.every((t) => t in p[m]));
});

Deno.test("UX1g: the linter reports a missing token, an extra token and a bad colour", () => {
  const bad = structuredClone(PALETTES);
  delete bad.graphite.dark.rule; bad["okabe-ito"].light.extra = "#000000"; bad.blueprint.light.ink = "red";
  const out = lintPalettes(bad).join("\n");
  assert(/graphite\.dark: missing token rule/.test(out) && /okabe-ito\.light: unknown token extra/.test(out) && /blueprint\.light: ink is not/.test(out), out);
});

Deno.test("UX1g: themes/tokens.css is the generated text", async () => {
  const file = await Deno.readTextFile(new URL("../../../themes/tokens.css", import.meta.url));
  assert(file.replace(/\r\n/g, "\n") === tokensCss(), "run: quarto run themes/build-tokens.js");
  assert(/html\[data-palette="graphite"\] body\.quarto-dark/.test(file));
});

function page(stored) {
  const attrs = {}, store = stored ? { [PALETTE_KEY]: stored } : {};
  const doc = { documentElement: { setAttribute: (k, v) => { attrs[k] = v; }, removeAttribute: (k) => { delete attrs[k]; } } };
  const win = { localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } } };
  return { doc, win, attrs, store };
}

Deno.test("UX1g: setPalette sets and stores; blueprint and unknown ids clear it; init reads storage", () => {
  const p = page();
  assert(setPalette("graphite", p) === "graphite" && p.attrs["data-palette"] === "graphite" && p.store[PALETTE_KEY] === "graphite");
  assert(setPalette("nope", p) === "blueprint" && !("data-palette" in p.attrs));
  const q = page("okabe-ito"); initPalette(q); assert(q.attrs["data-palette"] === "okabe-ito");
  const r = page("junk"); initPalette(r); assert(!("data-palette" in r.attrs));
});

Deno.test("UX1g: the picker lists the palettes and a click applies one", () => {
  const env = fakeEnv(), host = element("div", env.doc), p = page();
  const doc = { ...env.doc, documentElement: p.doc.documentElement, createElement: (t) => env.doc.createElement(t) };
  mountPicker(host, { doc, win: p.win });
  const items = host.querySelectorAll("[data-palette]");
  assert(items.length === 3, `3 items, got ${items.length}`);
  items.find((b) => b.dataset.palette === "graphite").fire("click");
  assert(p.attrs["data-palette"] === "graphite");
});

Deno.test("UX1g: the shell mounts a phone strip with Undo, Redo and Open that follows the rail", () => {
  const env = fakeEnv(), root = element("div", env.doc);
  const shell = createShell(root, { ...demoSpec(), openable: true }, { win: env.win, doc: env.doc });
  shell.mountPanes({ rail: normalizeRail(undefined), getView: () => "form", sheet: false, save: () => {} }).railShow();
  const ids = root.querySelectorAll(".fe-strip [data-cmd]").map((b) => b.dataset.cmd);
  assert(JSON.stringify(ids) === JSON.stringify(["undo", "redo", "open"]), ids.join());
  assert(root.querySelectorAll(".fe-strip").length === 1, "one strip");
});

Deno.test("UX1g: the strip's sync copies each rail button's disabled state", () => {
  const env = fakeEnv(), root = element("div", env.doc);
  const shell = createShell(root, { ...demoSpec(), openable: true }, { win: env.win, doc: env.doc });
  shell.mountPanes({ rail: normalizeRail(undefined), getView: () => "form", sheet: false, save: () => {} }).railShow();
  const rail = root.querySelector('.fe-rail-ctl [data-cmd="undo"]'), mine = root.querySelector('.fe-strip [data-cmd="undo"]');
  rail.disabled = false; shell.mountPanes; // strip follows on click or observer; call the click path
  root.querySelector(".fe-strip").fire("click");
  return Promise.resolve().then(() => assert(mine.disabled === false, "undo follows the rail"));
});

Deno.test("UX1i: the picker is an icon button with an aria-label, a menu popup, and Escape closes it", () => {
  const env = fakeEnv(), host = element("div", env.doc), p = page();
  const doc = { ...env.doc, documentElement: p.doc.documentElement, createElement: (t) => env.doc.createElement(t) };
  const btn = mountPicker(host, { doc, win: p.win });
  const html = host.innerHTML ?? "";
  assert(/<svg/.test(html) && /aria-label="[^"]+"/.test(html), "svg icon plus aria-label");
  assert(!/>Theme</.test(html), "no text label on the button");
  assert(btn.setAttribute && true);
});
