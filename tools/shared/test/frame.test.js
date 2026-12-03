// frame.js: the navbar offset (E2.3). A fake document and window; no browser.
import { measureTop, startFrame, TOP_PROPERTY, NAVBAR_SELECTOR } from "../src/frame.js";

const assert = (c, m = "assertion failed") => { if (!c) throw new Error(m); };
const read = (p) => Deno.readTextFile(new URL(`../../../${p}`, import.meta.url));

function fake({ bottom = 48, header = true } = {}) {
  const props = {}, listeners = {}, observed = [];
  const el = { bottom, getBoundingClientRect() { return { bottom: el.bottom }; } };
  const doc = {
    documentElement: { style: { setProperty: (k, v) => { props[k] = v; } } },
    querySelector: (s) => (s === NAVBAR_SELECTOR && header ? el : null),
    fonts: { ready: Promise.resolve() },
  };
  const win = {
    addEventListener: (t, f) => { (listeners[t] ??= new Set()).add(f); },
    removeEventListener: (t, f) => listeners[t]?.delete(f),
    ResizeObserver: class { constructor(f) { this.f = f; observed.push(this); } observe() {} disconnect() { this.gone = true; } },
  };
  return { doc, win, el, props, listeners, observed };
}

Deno.test("measureTop is the navbar's bottom edge, rounded, never negative, 0 without a navbar", () => {
  assert(measureTop(fake({ bottom: 47.6 }).doc) === 48);
  assert(measureTop(fake({ bottom: -12 }).doc) === 0);
  assert(measureTop(fake({ header: false }).doc) === 0);
});

Deno.test("startFrame writes --ui-top at once, and again on resize and when the navbar changes size", () => {
  const f = fake({ bottom: 48 });
  startFrame({ win: f.win, doc: f.doc });
  assert(f.props[TOP_PROPERTY] === "48px");
  f.el.bottom = 56;                       // a taller navbar (the phone menu opened)
  for (const fn of f.listeners.resize) fn();
  assert(f.props[TOP_PROPERTY] === "56px");
  f.el.bottom = 48; f.observed[0].f();
  assert(f.props[TOP_PROPERTY] === "48px");
  assert(f.listeners.load.size === 1 && f.listeners.pageshow.size === 1);
});

Deno.test("an embed with the navbar hidden gets 0", () => {
  const f = fake({ bottom: 0 });
  startFrame({ win: f.win, doc: f.doc });
  assert(f.props[TOP_PROPERTY] === "0px");
});

Deno.test("startFrame is once per document, and stop removes every listener", () => {
  const f = fake();
  const a = startFrame({ win: f.win, doc: f.doc }), b = startFrame({ win: f.win, doc: f.doc });
  assert(a === b && f.listeners.resize.size === 1 && f.observed.length === 1);
  a.stop();
  assert(f.listeners.resize.size === 0 && f.observed[0].gone);
  assert(startFrame({ win: f.win, doc: f.doc }) !== a);
});

Deno.test("the page works without ResizeObserver, fonts or a navbar", () => {
  const f = fake({ header: false }); delete f.win.ResizeObserver; delete f.doc.fonts;
  assert(startFrame({ win: f.win, doc: f.doc }).update() === 0);
});

Deno.test("nothing measures the navbar or hard-codes its height outside frame.js", async () => {
  const files = ["tools/schematic-editor/src/app.js", "tools/timing/src/app.js", "tools/schematic-editor/editor.css", "tools/timing/src/timing.css",
    "toys/conway.qmd", "toys/orbit-loom.qmd", "toys/history.qmd", "assets/css/harmonic-loom.css", "assets/css/still-point.css", "assets/js/toy-embed.js"];
  for (const p of files) {
    const s = await read(p);
    assert(!/--fe-top/.test(s), `${p} still uses --fe-top`);
    assert(!/\b66px\b/.test(s), `${p} still hard-codes 66px`);
    assert(!/getElementById\(["']quarto-header|querySelector\(["']#quarto-header/.test(s), `${p} measures the navbar itself`);
  }
  for (const p of ["tools/schematic-editor/src/app.js", "tools/timing/src/app.js", "assets/js/toy-embed.js"]) assert(/frame\.js/.test(await read(p)), `${p} starts the frame`);
  for (const p of ["tools/schematic-editor/editor.css", "toys/conway.qmd", "toys/orbit-loom.qmd", "toys/history.qmd", "assets/css/harmonic-loom.css", "assets/css/still-point.css"]) {
    assert(/var\(--ui-top, var\(--ui-navbar\)\)/.test(await read(p)), `${p} reads --ui-top`);
  }
});

Deno.test("tool and toy pages load the compact navbar (frame.css); shell.css no longer carries it", async () => {
  assert(/frame\.css/.test(await read("tools/_metadata.yml")) && /frame\.css/.test(await read("toys/_metadata.yml")));
  assert(!/#quarto-header \.navbar/.test(await read("tools/shared/shell.css")));
  const css = await read("tools/shared/frame.css");
  assert(/min-height: var\(--ui-navbar\)/.test(css) && !/#[0-9a-fA-F]{3,8}\b/.test(css));
});
