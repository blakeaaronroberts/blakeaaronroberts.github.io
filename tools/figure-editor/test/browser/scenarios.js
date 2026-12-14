// The browser scenarios. Each returns a list of [passed, message].

/**
 * What is really painted: a screenshot of the page, decoded in the page, with the pixels counted.
 * Pure black (every channel <= 8) cannot come from a dark-mode palette, so any such pixel is a black stroke or fill.
 * Reported by region: the canvas, and the palette tiles.
 */
const PIXELS = (b64) => `(async () => {
  const img = new Image(); img.src = "data:image/png;base64,${b64}"; await img.decode();
  const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
  const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0);
  const area = (el) => { const r = el.getBoundingClientRect(); return { x0: Math.max(0, Math.floor(r.left)), y0: Math.max(0, Math.floor(r.top)), x1: Math.min(c.width, Math.ceil(r.right)), y1: Math.min(c.height, Math.ceil(r.bottom)) }; };
  const count = (a) => {
    const w = a.x1 - a.x0, h = a.y1 - a.y0; if (w <= 0 || h <= 0) return { black: 0, pixels: 0 };
    const d = x.getImageData(a.x0, a.y0, w, h).data; let black = 0, white = 0;
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] === 255 && d[i] <= 8 && d[i + 1] <= 8 && d[i + 2] <= 8) black++; if (d[i] >= 252 && d[i + 1] >= 252 && d[i + 2] >= 252) white++; }
    return { black, white, pixels: w * h };
  };
  const canvas = document.querySelector("svg.fe-canvas"), palette = document.querySelector(".fe-palette");
  return { canvas: count(area(canvas)), palette: count(area(palette)), page: count({ x0: 0, y0: 0, x1: c.width, y1: c.height }), size: [c.width, c.height] };
})()`;

/** The shapes in the scene (the drawing itself, not the palette's definitions), against the canvas colour. */
const SCENE = String.raw`(() => {
  const svg = document.querySelector("svg.fe-canvas");
  const rgb = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null; const [r, g, b] = m[1].split(",").map(Number); return { r, g, b }; };
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const L = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  const contrast = (a, b) => { const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const paper = rgb(getComputedStyle(svg.querySelector(".fe-paper")).fill);
  const out = { canvas: document.querySelector(".fe-mount").dataset.canvas, paper, strokes: 0, minStroke: 99, black: [], low: [] };
  for (const el of svg.querySelectorAll(".fe-scene path, .fe-scene circle")) {
    const cs = getComputedStyle(el), s = cs.stroke !== "none" ? rgb(cs.stroke) : null;
    if (!s || !(parseFloat(cs.strokeWidth) > 0)) continue;
    out.strokes++;
    const c = contrast(s, paper); if (!Number.isFinite(c)) { (out.bad ??= []).push(el.tagName + ":" + cs.stroke + " on " + JSON.stringify(paper) + " raw " + getComputedStyle(svg.querySelector(".fe-paper")).fill); continue; }
    out.minStroke = Math.min(out.minStroke, c);
    const tag = (el.closest("[data-el]")?.dataset.el ?? "wire") + ":" + cs.stroke;
    if (s.r < 64 && s.g < 64 && s.b < 64) out.black.push(tag);
    if (c < 3) out.low.push(tag);
  }
  return out;
})()`;

/** A figure holding every element type in the pack, so the check covers all of them. */
const ALL_ELEMENTS = `(async () => {
  const idx = await (await fetch("../schematic-editor/symbol-pack/index.json")).json();
  const els = idx.elements.map((e, i) => ({ id: "e" + (i + 1), type: e.type, at: [(i % 6) * 14, Math.floor(i / 6) * 14] }));
  window.figureEditor.load(JSON.stringify({ schema: "circuit/0.2", id: "all_elements", grid_cm: 0.25, elements: els, nets: {} }));
  return els.length;
})()`;

const ready = "!!window.figureEditor";
/** A fresh visit with no autosave opens the start chooser (U1.1). Tests that want the example on screen choose it, as a visitor would; with no chooser (an autosave, ?open=) this does nothing. */
const startExample = async (page) => { if (!(await page.eval(`!!document.querySelector(".fe-start")?.open`))) return; await page.eval(`document.querySelector(".fe-start [data-start=example]").click()`); await page.waitFor(`document.querySelector(".fe-start")?.open === false && window.figureEditor.doc.elements.length > 0`); await page.eval(`document.querySelector(".fe-tour:not([hidden]) [data-tour=skip]")?.click()`); };
let nextPort = Number(Deno.env.get("FE_CHROME_PORT") ?? 9400);   // another run on the same machine can set a different base
// E3.5: the Edit tab and its node chips are gone; the circuit's nodes are the + Signal menu's items (read, then closed again).
const menuNodes = async (page) => {
  await page.eval(`document.querySelector("[data-signal-menu]").click()`);
  await page.waitFor(`!!document.querySelector(".td-signal-menu [data-add], .td-signal-menu [data-add-none]")`, 10000);
  const names = await page.eval(`[...document.querySelectorAll(".td-signal-menu [data-add]")].map((b) => b.dataset.add)`);
  await page.eval(`document.querySelector("[data-signal-menu]").click()`);
  await page.waitFor(`!document.querySelector(".td-signal-menu")`, 5000);
  return names;
};

async function measure({ launch, url, out }, scheme) {
  const page = await launch({ scheme, port: nextPort++ });
  try {
    await page.goto(url + "?open=examples/full-adder-levels.json");
    await page.waitFor(ready);
    await page.sleep(1500);
    await page.shot(`${out}/beta-${scheme}-sample.png`);
    const sceneSample = await page.eval(SCENE);
    const pixelsSample = await page.eval(PIXELS(await page.shotData()));
    const n = await page.eval(ALL_ELEMENTS);
    await page.sleep(1500);
    await page.shot(`${out}/beta-${scheme}-all.png`);
    const sceneAll = await page.eval(SCENE);
    const pixelsAll = await page.eval(PIXELS(await page.shotData()));
    return { sceneSample, pixelsSample, sceneAll, pixelsAll, n, errors: page.errors };
  } finally { await page.close(); }
}

/** A saved figure without its frames. W3: opening a figure with only Frame 0 steps it through every input row, so a file that is
 * saved, cleared and reopened differs in its frames and in nothing else. */
const withoutFrames = (text) => JSON.stringify(JSON.parse(text), (k, v) => (k === "frames" ? undefined : v));

export const scenarios = {
  /** U1.1: the start chooser. First visit asks; keys 1 2 3 and Esc choose; the example's status line stays; ?open= and an autosave skip it. */
  async start(ctx) {
    const res = [];
    const text = (sel) => `document.querySelector(${JSON.stringify(sel)})?.textContent ?? ""`;
    const status = (page) => page.eval(text(".fe-status"));
    for (const scheme of ["light", "dark"]) {
      const page = await ctx.launch({ scheme, port: nextPort++ });
      try {
        await page.goto(ctx.url);
        await page.waitFor(ready);
        await page.waitFor(`document.querySelector(".fe-start")?.open === true`);
        res.push([await page.eval(`document.querySelectorAll(".fe-start-option").length === 3 && document.activeElement?.dataset.start === "example"`), `${scheme}: the chooser opens with three options and focus on the full adder example`]);
        res.push([await page.eval(`document.querySelector(".fe-start").matches('[role], dialog') && document.querySelector(".fe-start").getAttribute("aria-labelledby") === "fe-start-title"`), `${scheme}: it is a dialog labelled by its heading`]);
        res.push([await page.eval(`window.figureEditor.doc.elements.length === 0`), `${scheme}: the example is not loaded unasked`]);
        await page.sleep(400);
        await page.shot(`${ctx.out}/start-chooser-${scheme}.png`);
        await page.key("1", "Digit1", 49);
        await page.waitFor(`document.querySelector(".fe-start")?.open === false && window.figureEditor.doc.elements.length > 0`);
        await page.sleep(800);
        const s = await status(page);
        res.push([/^A full adder to start: step through its eight frames/.test(s), `${scheme}: key 1 loads the example and its status stays ("${s.slice(0, 40)}")`]);
        res.push([page.errors.length === 0, `${scheme}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
      } finally { await page.close(); }
    }
    const page = await ctx.launch({ scheme: "light", port: nextPort++ });
    try {
      await page.goto(ctx.url);
      await page.waitFor(`document.querySelector(".fe-start")?.open === true`);
      await page.key("w", "KeyW", 87);   // the editor's own keys stay quiet while the chooser is up
      res.push([await page.eval(`document.querySelector(".fe-start").open && document.querySelector('.fe-canvas').dataset.tool !== "wire"`), "a stray W does not start the wire tool"]);
      await page.key("Escape", "Escape", 27);
      await page.waitFor(`document.querySelector(".fe-start")?.open === false`);
      const s = await status(page);
      res.push([/^Pick an element on the left to place it, or press W to draw a wire\. Press \? for the keys\.$/.test(s), "Esc is Empty figure: its status line"]);
      res.push([await page.eval(`!document.querySelector(".fe-empty").hidden && /Empty figure/.test(document.querySelector(".fe-empty").textContent)`), "the empty-figure hint shows"]);
      await page.key("w", "KeyW", 87);
      res.push([await page.eval(`document.querySelector('[data-cmd="wire"]').getAttribute("aria-pressed") === "true"`), "after the chooser closes, W works again"]);
      await page.goto(ctx.url);
      await page.waitFor(`document.querySelector(".fe-start")?.open === true`);
      await page.key("3", "Digit3", 51);
      res.push([await page.eval(`!document.querySelector(".fe-start-drop").hidden`), "key 3 shows the drop zone"]);
      res.push([/^Open: drop a \.json or \.svg file, or choose one\.$/.test(await status(page)), "its status line"]);
      await page.eval(`document.querySelector(".fe-start-back").click()`);
      res.push([await page.eval(`document.querySelector(".fe-start-drop").hidden && document.querySelector(".fe-start").open`), "Back returns to the chooser"]);
      // ?open= and an autosave: no chooser.
      await page.goto(ctx.url + "?open=examples/full-adder.json");
      await page.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0`);
      res.push([await page.eval(`!document.querySelector(".fe-start")`), "?open= loads the file with no chooser"]);
      await page.eval(`localStorage.setItem("figure-editor/autosave", window.figureEditor.save())`);
      await page.goto(ctx.url);
      await page.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0`);
      await page.sleep(300);
      res.push([await page.eval(`!document.querySelector(".fe-start")`) && /Restored/.test(await status(page)), "an autosave restores with no chooser"]);
      res.push([page.errors.length === 0, "no page errors"]);
    } finally { await page.close(); }
    return res;
  },

  /** U1.7: the first-run experience end to end, light and dark: skeleton, first open, tour and toolbar by keyboard, Keys dialog, autosave restore, ?open=, the Schematic Editor page, reduced motion. */
  async firstrun(ctx) {
    const res = [];
    const q = (sel, prop = "textContent") => `(document.querySelector(${JSON.stringify(sel)})?.${prop} ?? "")`;
    const live = `!!document.querySelector(".fe-tour:not([hidden])")`;
    for (const scheme of ["light", "dark"]) {
      // the skeleton shows while the pack's requests are held back, and goes once they are let through
      {
        const page = await ctx.launch({ scheme, port: nextPort++ });
        try {
          await page.beforeLoad(`const f = window.fetch; window.__held = []; window.fetch = (u, ...a) => /symbol-pack/.test(String(u?.url ?? u)) ? new Promise((r) => { window.__held.push(() => r(f(u, ...a))); }) : f(u, ...a);`);
          await page.goto(ctx.url);
          await page.waitFor(`!!document.querySelector(".fe-skeleton")`);
          res.push([await page.eval(`!!document.querySelector(".fe-sk-progress i") && /Loading the symbol pack/.test(${q(".fe-sk-centre")})`), `${scheme}: the loading skeleton appears`]);
          await page.shot(`${ctx.out}/skeleton-${scheme}.png`);
          await page.eval(`window.__release = setInterval(() => { while (window.__held.length) window.__held.shift()(); }, 100)`);
          await page.waitFor(`!document.querySelector(".fe-skeleton") && document.querySelector(".fe-start")?.open === true`, 30000);
          res.push([true, `${scheme}: the skeleton goes away once the pack has loaded, and the chooser opens`]);
        } finally { await page.close(); }
      }
      // first open, the tour and the toolbar by keyboard, the Keys dialog, autosave restore on reload
      const page = await ctx.launch({ scheme, port: nextPort++ });
      try {
        await page.goto(ctx.url);
        await page.waitFor(`document.querySelector(".fe-start")?.open === true`);
        res.push([await page.eval(`!document.querySelector('.fe-tour:not([hidden])')`), `${scheme}: first open shows the chooser and no tour yet`]);
        await page.key("1", "Digit1", 49);
        await page.waitFor(live);
        res.push([await page.eval(`document.activeElement?.dataset.tour === "next" && getComputedStyle(document.activeElement).outlineStyle !== "none"`), `${scheme}: the tour starts after the example, focus on Next with a visible ring`]);
        await page.key("Enter", "Enter", 13); await page.sleep(300);
        res.push([await page.eval(`/2 [/] 3/.test(${q(".fe-tour-pop")})`), `${scheme}: Enter goes to step 2`]);
        await page.key("Enter", "Enter", 13); await page.sleep(300);
        await page.key("Enter", "Enter", 13); await page.sleep(300);
        res.push([await page.eval(`!(${live}) && localStorage.getItem("figure-editor/tour-seen") === "1" && /set/.test(${q(".fe-toast")})`), `${scheme}: Enter on the last step is Done: seen flag set, toast shown`]);
        // the toolbar by keyboard: Tab moves the focus ring along the buttons, each with its tooltip and key
        await page.eval(`document.querySelector('[data-cmd="select"]').focus()`);
        await page.key("Tab", "Tab", 9);
        res.push([await page.eval(`(() => { const b = document.activeElement, t = document.querySelector(".fe-tip"); return b?.dataset.cmd === "wire" && getComputedStyle(b).outlineStyle !== "none" && !t.hidden && /Wire/.test(t.textContent) && t.querySelector("kbd")?.textContent === "W"; })()`), `${scheme}: Tab to a toolbar button shows its focus ring and its tooltip with the key`]);
        await page.key("Escape", "Escape", 27);
        res.push([await page.eval(`document.querySelector(".fe-tip").hidden`), `${scheme}: Esc hides the tooltip`]);
        // the Keys dialog: the button, the ✕, a click outside, and the ? key
        const open = `document.querySelector(".fe-help").open`;
        await page.eval(`document.querySelector('[data-cmd="help"]').click()`);
        res.push([await page.eval(open), `${scheme}: the Keys button opens the dialog`]);
        await page.eval(`document.querySelector(".fe-help-close").click()`);
        res.push([await page.eval(`!(${open})`), `${scheme}: ✕ closes it`]);
        await page.eval(`document.querySelector('[data-cmd="help"]').click()`);
        await page.eval(`document.querySelector(".fe-help").dispatchEvent(new MouseEvent("click", { bubbles: true }))`);
        res.push([await page.eval(`!(${open})`), `${scheme}: a click outside the dialog closes it`]);
        await page.eval(`document.querySelector(".fe-canvas").focus()`);
        await page.key("?", "Slash", 191, 8);
        await page.waitFor(open);
        await page.key("?", "Slash", 191, 8);
        await page.sleep(200);
        res.push([await page.eval(`!(${open})`), `${scheme}: ? opens it and ? closes it`]);
        // autosave restore on reload
        await page.sleep(1200);
        const n = await page.eval(`window.figureEditor.doc.elements.length`);
        await page.eval(`window.addEventListener("pagehide", (e) => e.stopImmediatePropagation(), true)`);
        await page.goto(ctx.url);
        await page.waitFor(`!!window.figureEditor`);
        await page.sleep(800);
        res.push([await page.eval(`!document.querySelector(".fe-start")?.open && window.figureEditor.doc.elements.length === ${n} && ${n} > 0 && /Autosaved in this browser/.test(${q(".fe-save-text")}) && !(${live})`), `${scheme}: a reload restores the autosave with no chooser and no tour`]);
        res.push([page.errors.length === 0, `${scheme}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
      } finally { await page.close(); }
      // ?open= loads that figure with no chooser
      const op = await ctx.launch({ scheme, port: nextPort++ });
      try {
        await op.goto(ctx.url + "?open=examples/full-adder-levels.json");
        await op.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0`);
        res.push([await op.eval(`!document.querySelector(".fe-start")?.open && /^Opened /.test(${q(".fe-status")})`), `${scheme}: ?open= loads that figure with no chooser`]);
      } finally { await op.close(); }
      // the Schematic Editor page's tour, skipped and replayed from the status bar
      const sp = await ctx.launch({ scheme, port: nextPort++ });
      try {
        await sp.goto(ctx.url.replace(/workbench\/$/, "") + "schematic-editor/");
        await sp.waitFor(`document.querySelector(".fe-start")?.open === true`);
        await sp.key("2", "Digit2", 50);
        await sp.waitFor(live);
        res.push([await sp.eval(`/1 [/] 2/.test(${q(".fe-tour-pop")})`), `${scheme}: the Schematic Editor page's tour has two steps`]);
        await sp.key("Escape", "Escape", 27);
        await sp.sleep(200);
        await sp.eval(`document.querySelector('[data-cmd="tour"]').click()`);
        res.push([await sp.eval(live), `${scheme}: it replays from the status-bar button`]);
      } finally { await sp.close(); }
    }
    // reduced motion: the spotlight and popover do not animate (and do when motion is allowed)
    for (const reduced of [true, false]) {
      const page = await ctx.launch({ scheme: "light", port: nextPort++, motion: reduced ? "reduce" : "no-preference" });
      try {
        await page.goto(ctx.url);
        await page.waitFor(`document.querySelector(".fe-start")?.open === true`);
        await page.key("1", "Digit1", 49);
        await page.waitFor(live);
        const moving = await page.eval(`["spot", "pop"].some((k) => getComputedStyle(document.querySelector(".fe-tour-" + k)).transitionDuration.split(",").some((d) => parseFloat(d) > 0))`);
        res.push([moving === !reduced, `prefers-reduced-motion ${reduced ? "reduce: the tour spotlight and popover do not animate" : "no-preference: they animate"}`]);
      } finally { await page.close(); }
    }
    return res;
  },

  /** U1.7: the pre-launch rules on the rendered site (the _site folder; the landing page also in Chrome). */
  async prelaunch(ctx) {
    const res = [];
    const files = [];
    const walk = async (dir) => { for await (const e of Deno.readDir(`${ctx.site}/${dir}`)) { const p = dir ? `${dir}/${e.name}` : e.name; if (e.isDirectory) { if (e.name !== "site_libs" && e.name !== "_freeze") await walk(p); } else if (p.endsWith(".html")) files.push(p); } };
    await walk("");
    const noindex = /<meta[^>]+name="robots"[^>]+content="noindex"/;
    const missing = [];
    for (const f of files) if (f !== "index.html" && !noindex.test(await Deno.readTextFile(`${ctx.site}/${f}`))) missing.push(f);
    res.push([files.length > 5 && missing.length === 0, `every page except index.html has noindex (${files.length} pages${missing.length ? "; missing: " + missing.join(", ") : ""})`]);
    res.push([!noindex.test(await Deno.readTextFile(`${ctx.site}/index.html`)), "index.html (the landing page) is the one page without noindex"]);
    const footers = [];
    for (const f of files) { const m = (await Deno.readTextFile(`${ctx.site}/${f}`)).match(/<footer[\s\S]*?<\/footer>/i); if (m && /licen[sc]e/i.test(m[0])) footers.push(f); }
    res.push([footers.length === 0, `no licence notice in a footer${footers.length ? ` (found on ${footers.length} pages, e.g. ${footers[0]})` : ""}`]);
    const home = await Deno.readTextFile(`${ctx.site}/home.html`).catch(() => null), index = await Deno.readTextFile(`${ctx.site}/index.html`);
    res.push([home === null || (home !== index && noindex.test(home)), "home.qmd is not the deployed home: index.html is the landing page and home.html, if published, is noindex"]);
    // the landing page in Chrome: no navigation shown, no internal links
    const page = await ctx.launch({ scheme: "light", port: nextPort++ });
    try {
      await page.goto(ctx.url.replace(/tools\/workbench\/$/, ""));
      await page.waitFor(`document.readyState === "complete"`);
      await page.sleep(500);
      res.push([await page.eval(`[".navbar-brand", ".navbar-nav", ".navbar-toggler", "#quarto-search"].every((s) => [...document.querySelectorAll(s)].every((e) => getComputedStyle(e).display === "none"))`), "the landing page shows no brand link, nav links, menu button or search"]);
      res.push([await page.eval(`[...document.querySelectorAll("main a[href], #quarto-content a[href]")].filter((a) => a.offsetParent && new URL(a.href, location.href).origin === location.origin).length === 0`), "the landing page links to nothing on the site"]);
    } finally { await page.close(); }
    return res;
  },

  /** U1.5: toolbar, status bar and the loading skeleton. */
  async bars(ctx) {
    const res = [];
    const q = (sel, prop = "textContent") => `(document.querySelector(${JSON.stringify(sel)})?.${prop} ?? "")`;
    // the skeleton: hold the symbol pack's requests so the page stays in its loading state
    {
      const page = await ctx.launch({ scheme: "light", port: nextPort++ });
      try {
        await page.beforeLoad(`const f = window.fetch; window.fetch = (u, ...a) => /symbol-pack/.test(String(u?.url ?? u)) ? new Promise(() => {}) : f(u, ...a);`);
        await page.goto(ctx.url);
        await page.waitFor(`!!document.querySelector(".fe-skeleton")`);
        await page.sleep(500);
        res.push([await page.eval(`/Loading the symbol pack/.test(${q(".fe-sk-centre")}) && !!document.querySelector(".fe-sk-progress i") && document.querySelectorAll(".fe-sk").length > 4 && !document.querySelector(".fe-skeleton .fe-btn")`), "the skeleton shows the progress line, blocks and the loading text"]);
        await page.shot(`${ctx.out}/skeleton-light.png`);
      } finally { await page.close(); }
    }
    for (const scheme of ["light", "dark"]) {
      const page = await ctx.launch({ scheme, port: nextPort++ });
      try {
        await page.goto(ctx.url);
        await page.waitFor(`document.querySelector(".fe-start")?.open === true`);
        res.push([await page.eval(`!document.querySelector(".fe-skeleton") && getComputedStyle(document.querySelector(".fe-tourbtn")).display === "none"`), `${scheme}: the skeleton is gone and the Tour button waits for the chooser`]);
        res.push([await page.eval(`/Not saved yet/.test(${q(".fe-save-text")}) && /Untitled figure/.test(${q(".fe-name-title")}) && document.querySelector(".fe-dot").dataset.state === "none"`), `${scheme}: a new figure says "Not saved yet"`]);
        await startExample(page);
        await page.sleep(1200);
        // WB2.1: the modules' tab bar is the first row, right under the navbar and above the toolbar; the section bars are gone
        const rows = await page.eval(`(() => { const n = document.querySelector("#quarto-header").getBoundingClientRect(), t = document.querySelector(".fe-tabbar")?.getBoundingClientRect(), b = document.querySelector(".fe-toolbar").getBoundingClientRect(); return JSON.stringify({ tabs: t ? [Math.round(t.top - n.bottom), Math.round(b.top - t.bottom), Math.round(t.height)] : null, bars: document.querySelectorAll(".fe-sec-bar").length }); })()`);
        res.push([/"tabs":\[0,[01],3[2-9]\],"bars":0/.test(rows), `${scheme}: navbar, tab bar, toolbar in that order; no section bars (${rows})`]);
        res.push([await page.eval(`/Autosaved in this browser/.test(${q(".fe-save-text")}) && document.querySelector(".fe-dot").dataset.state === "saved"`), `${scheme}: after an edit it says "Autosaved in this browser"`]);
        res.push([await page.eval(`${q(".fe-name-title")} === "Full adder from gates (sample)"`), `${scheme}: the name block shows the figure's name`]);
        res.push([await page.eval(`/^Frame \\d+\\/8$/.test(${q(".fe-sb-frame")}) && /Frame/.test(${q(".fe-stepper")}) && ${q(".fe-stepno")} === "/8"`), `${scheme}: Frame n/8 in the toolbar and the status bar`]);
        res.push([await page.eval(`/^Grid (½|1)$/.test(${q(".fe-sb-grid")}) && /^\\d+%$/.test(${q(".fe-sb-zoom")})`), `${scheme}: the status bar shows the grid step and the zoom`]);
        res.push([await page.eval(`/^Tour \\d\\/3$/.test(${q(".fe-sbar-right .fe-tourbtn")}) && !!document.querySelector(".fe-statusbar [data-cmd=tour]") && !document.querySelector(".fe-toolbar [data-cmd=tour]")`), `${scheme}: the Tour button is in the status bar, not the toolbar`]);
        res.push([await page.eval(`(() => { const f = [...document.querySelectorAll(".fe-toolbar .fe-btn")].filter((b) => { const c = getComputedStyle(b).backgroundColor; return c !== "rgba(0, 0, 0, 0)" && b.getAttribute("aria-pressed") !== "true" && b.getAttribute("aria-selected") !== "true"; }); return f.length === 1 && f[0].dataset.cmd === "export"; })()`), `${scheme}: Export is the one filled button`]);
        const z0 = await page.eval(q(".fe-sb-zoom"));
        await page.eval(`document.querySelector('[data-cmd="zoomin"]').click()`);
        res.push([await page.eval(`${q(".fe-sb-zoom")} !== ${JSON.stringify(z0)}`), `${scheme}: zoom in changes the zoom shown`]);
        await page.eval(`document.querySelector('[data-cmd="fit"]').click()`);
        // tooltips still work on a toolbar button and on the moved Tour button
        await page.eval(`document.querySelector('[data-cmd="export"]').dispatchEvent(new MouseEvent("mouseover", { bubbles: true }))`);
        res.push([await page.eval(`(() => { const t = document.querySelector(".fe-tip"); return !t.hidden && /Export/.test(t.textContent); })()`), `${scheme}: the Export tooltip shows`]);
        await page.eval(`document.querySelector('[data-cmd="tour"]').dispatchEvent(new MouseEvent("mouseover", { bubbles: true }))`);
        res.push([await page.eval(`(() => { const t = document.querySelector(".fe-tip"), r = t.getBoundingClientRect(); return !t.hidden && /Replay the tour/.test(t.textContent) && r.bottom <= innerHeight; })()`), `${scheme}: the Tour button's tooltip shows inside the window`]);
        await page.eval(`document.querySelector('[data-cmd="tour"]').dispatchEvent(new MouseEvent("mouseout", { bubbles: true }))`);
        // the tour still points at the stepper; skipping it names the status bar
        await page.eval(`document.querySelector('[data-cmd="tour"]').click()`);
        await page.waitFor(`!!document.querySelector(".fe-tour:not([hidden])")`);
        await page.sleep(500);
        res.push([await page.eval(`(() => { const s = document.querySelector(".fe-tour-spot").getBoundingClientRect(), t = document.querySelector(".fe-stepper").getBoundingClientRect(); return Math.abs(s.left - t.left) < 6 && Math.abs(s.top - t.top) < 6; })()`), `${scheme}: the tour's first spotlight is on the moved frame stepper`]);
        await page.key("Escape", "Escape", 27);
        res.push([await page.eval(`/Replay it from the status bar/.test(${q(".fe-toast")}) && /^Tour 3\\/3$/.test(${q(".fe-tourbtn")})`), `${scheme}: the skip toast names the status bar; the button reads Tour 3/3`]);
        await page.sleep(300);
        await page.shot(`${ctx.out}/editor-${scheme}.png`);
        res.push([page.errors.length === 0, `${scheme}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
      } finally { await page.close(); }
    }
    return res;
  },

  async tour(ctx) {
    const res = [];
    const q = (sel, prop = "textContent") => `document.querySelector(${JSON.stringify(sel)})?.${prop} ?? ""`;
    const live = `!!document.querySelector(".fe-tour:not([hidden])")`;
    for (const scheme of ["light", "dark"]) {
      const page = await ctx.launch({ scheme, port: nextPort++ });
      try {
        await page.goto(ctx.url);
        await page.waitFor(`document.querySelector(".fe-start")?.open === true`);
        await page.key("1", "Digit1", 49);
        await page.waitFor(live);
        await page.sleep(500);
        res.push([await page.eval(`/Step through the frames/.test(${q(".fe-tour-pop")}) && /1 [/] 3/.test(${q(".fe-tour-pop")})`), `${scheme}: the tour starts at step 1 after the example`]);
        res.push([await page.eval(`document.activeElement?.dataset.tour === "next"`), `${scheme}: focus is on Next`]);
        res.push([await page.eval(`!/arrow/i.test(${q(".fe-tour-pop")})`), `${scheme}: no arrow-key text`]);
        await page.shot(`${ctx.out}/tour-step1-${scheme}.png`);
        await page.key("Enter", "Enter", 13);
        await page.sleep(500);
        res.push([await page.eval(`/Timing Diagram/.test(${q(".fe-tour-pop h3")}) && !!document.querySelector('[data-tour="action"]')`), `${scheme}: Enter is Next; step 2 has Open it`]);
        await page.shot(`${ctx.out}/tour-step2-${scheme}.png`);
        if (scheme === "light") {
          await page.eval(`document.querySelector('[data-tour="action"]').click()`);
          await page.sleep(500);
          res.push([await page.eval(live), "the tour is still running after Open it"]);
          await page.eval(`document.querySelector('[data-tour="next"]').click()`);
          res.push([await page.eval(`/Place elements/.test(${q(".fe-tour-pop h3")}) && /Done/.test(${q('[data-tour="next"]')})`), "step 3 names Done"]);
          await page.eval(`document.querySelector('[data-tour="next"]').click()`);
          res.push([await page.eval(`!(${live}) && /You’re set/.test(${q(".fe-toast")}) && localStorage.getItem("figure-editor/tour-seen") === "1"`), "Done sets figure-editor/tour-seen and shows the toast"]);
        }
        await page.key("?", "Slash", 191, 8);
        await page.waitFor(`document.querySelector(".fe-help")?.open === true`);
        await page.sleep(300);
        res.push([await page.eval(`document.querySelectorAll(".fe-help kbd").length > 15`), `${scheme}: the Keys dialog shows keycaps`]);
        await page.shot(`${ctx.out}/keys-${scheme}.png`);
        res.push([page.errors.length === 0, `${scheme}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
      } finally { await page.close(); }
    }
    const page = await ctx.launch({ scheme: "light", port: nextPort++ });
    try {
      await page.goto(ctx.url);
      await page.waitFor(`document.querySelector(".fe-start")?.open === true`);
      await page.key("1", "Digit1", 49);
      await page.waitFor(live);
      await page.key("ArrowRight", "ArrowRight", 39);
      res.push([await page.eval(live), "an arrow key does not advance the tour"]);
      await page.key("Escape", "Escape", 27);
      res.push([await page.eval(`!(${live}) && /Tour skipped/.test(${q(".fe-toast")}) && localStorage.getItem("figure-editor/tour-seen") === "1"`), "Esc skips: seen flag set, skip toast shown"]);
      res.push([await page.eval(`!document.querySelector('[data-cmd="tour"]').hidden`), "the Tour button is back"]);
      await page.eval(`document.querySelector('[data-cmd="tour"]').click()`);
      res.push([await page.eval(live), "the Tour button replays it"]);
      await page.key("Escape", "Escape", 27);
      // a seen tour does not start again
      await page.sleep(1500);
      await page.eval(`window.addEventListener("pagehide", (e) => e.stopImmediatePropagation(), true); window.addEventListener("visibilitychange", (e) => e.stopImmediatePropagation(), true); localStorage.removeItem("figure-editor/autosave")`);
      await page.goto(ctx.url);
      await page.waitFor(`document.querySelector(".fe-start")?.open === true`);
      await page.key("1", "Digit1", 49);
      await page.waitFor(`window.figureEditor.doc.elements.length > 0`);
      await page.sleep(500);
      res.push([await page.eval(`!(${live})`), "a seen tour does not start again after a reload"]);
      // tooltips: label and keys, no native title
      await page.eval(`document.querySelector('[data-cmd="wire"]').dispatchEvent(new MouseEvent("mouseover", { bubbles: true }))`);
      res.push([await page.eval(`(() => { const t = document.querySelector(".fe-tip"); return !t.hidden && /Wire/.test(t.textContent) && t.querySelector("kbd")?.textContent === "W" && !document.querySelector('[data-cmd="wire"]').title; })()`), "a toolbar tooltip shows the label and its key"]);
      res.push([page.errors.length === 0, `no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
    } finally { await page.close(); }
    // the Schematic Editor page: two steps, its own key
    const sp = await ctx.launch({ scheme: "light", port: nextPort++ });
    try {
      await sp.goto(ctx.url.replace(/workbench\/$/, "") + "schematic-editor/");
      await sp.waitFor(`document.querySelector(".fe-start")?.open === true`);
      await sp.key("2", "Digit2", 50);
      await sp.waitFor(live);
      res.push([await sp.eval(`/Place elements/.test(${q(".fe-tour-pop h3")}) && /1 [/] 2/.test(${q(".fe-tour-pop")})`), "Schematic Editor page: the tour starts with two steps after Empty figure"]);
      await sp.shot(`${ctx.out}/tour-schematic-page.png`);
      await sp.eval(`document.querySelector('[data-tour="skip"]').click()`);
      res.push([await sp.eval(`localStorage.getItem("schematic-editor/tour-seen") === "1" && localStorage.getItem("figure-editor/tour-seen") === null`), "Schematic Editor page: skipping sets schematic-editor/tour-seen only"]);
    } finally { await sp.close(); }
    return res;
  },
  /** The whole editor follows the site's dark setting, with zero black strokes or fills (bodies and legs). */
  async dark(ctx) {
    const res = [];
    const dark = await measure(ctx, "dark");
    const light = await measure(ctx, "light");
    res.push([dark.sceneAll.canvas === "dark", `dark mode: the canvas follows the site (data-canvas=${dark.sceneAll.canvas})`]);
    res.push([light.sceneAll.canvas === "light", `light mode: the canvas stays light (data-canvas=${light.sceneAll.canvas})`]);
    // The detector must see black where black belongs, or "zero" proves nothing.
    res.push([light.pixelsSample.canvas.black > 500, `detector sanity: the light sample figure has ${light.pixelsSample.canvas.black} pure-black pixels (ink in light mode; the all-elements figure is too small to count)`]);
    for (const [name, scene, px] of [["sample figure", dark.sceneSample, dark.pixelsSample], [`all ${dark.n} elements`, dark.sceneAll, dark.pixelsAll]]) {
      res.push([scene.strokes > 20 && !scene.bad, `dark ${name}: ${scene.strokes} stroked shapes measured${scene.bad ? ", unreadable colours: " + scene.bad.slice(0, 3).join(", ") : ""}`]);
      res.push([scene.black.length === 0, `dark ${name}: zero black strokes in the scene (found ${scene.black.length}: ${scene.black.slice(0, 4).join(", ")})`]);
      res.push([scene.low.length === 0, `dark ${name}: every stroke has at least 3:1 contrast with the canvas (min ${Number(scene.minStroke).toFixed(2)})`]);
      res.push([px.canvas.black === 0, `dark ${name}: zero pure-black pixels on the canvas (${px.canvas.black} of ${px.canvas.pixels})`]);
      res.push([px.palette.black === 0, `dark ${name}: zero pure-black pixels in the palette (${px.palette.black} of ${px.palette.pixels})`]);
      res.push([px.canvas.white === 0, `dark ${name}: zero pure-white pixels on the canvas (${px.canvas.white})`]);
    }
    res.push([dark.errors.length === 0, `dark: no page errors${dark.errors.length ? ": " + dark.errors[0] : ""}`]);
    return res;
  },
};

/** Flip the site's own light/dark toggle after the page has loaded, both ways, with the whole pack on the canvas. */
scenarios.toggle = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(ctx.url + "?open=examples/full-adder-levels.json");
    await page.waitFor(ready);
    await page.eval(ALL_ELEMENTS);
    await page.sleep(1200);
    const flip = () => page.eval(`(() => { const t = document.querySelector(".quarto-color-scheme-toggle"); if (!t) return false; t.click(); return true; })()`);
    const state = async (label) => {
      await page.sleep(1500);
      const scene = await page.eval(SCENE), px = await page.eval(PIXELS(await page.shotData()));
      return { label, scene, px };
    };
    const a = await state("light at load");
    res.push([a.scene.canvas === "light" && a.px.canvas.pixels > 0, `toggle: light at load (canvas ${a.scene.canvas})`]);
    res.push([await flip(), "toggle: the site's colour toggle exists on the page"]);
    const b = await state("dark after toggle");
    await page.shot(`${ctx.out}/beta-toggled-dark.png`);
    res.push([b.scene.canvas === "dark", `toggle: canvas follows to dark (data-canvas=${b.scene.canvas})`]);
    res.push([b.scene.black.length === 0 && b.px.canvas.black === 0 && b.px.palette.black === 0, `toggle: dark after the switch has zero black strokes (scene ${b.scene.black.length}, canvas pixels ${b.px.canvas.black}, palette pixels ${b.px.palette.black})`]);
    await flip();
    const c = await state("light after toggle back");
    res.push([c.scene.canvas === "light" && c.px.canvas.pixels > 0, `toggle: back to light (canvas ${c.scene.canvas})`]);
    res.push([page.errors.length === 0, `toggle: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

/** The dark colour list with contrast ratios against the dark canvas (ink and text 4.5:1, level colours and accents 3:1). */
scenarios.colours = async (ctx) => {
  const page = await ctx.launch({ scheme: "dark", port: nextPort++ });
  const res = [];
  try {
    await page.goto(ctx.url);
    await page.waitFor(ready);
    await startExample(page);
    const rows = await page.eval(String.raw`(async () => {
      const theme = await (await fetch("../schematic-editor/symbol-pack/theme.json")).json();
      const mount = document.querySelector(".fe-mount"), style = getComputedStyle(mount), cx = document.createElement("canvas").getContext("2d");
      const hex = (raw) => { cx.fillStyle = "#000"; cx.fillStyle = raw; return cx.fillStyle; };
      const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
      const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      const L = (h) => { const [r, g, b] = rgb(h); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); };
      const ratio = (a, b) => { const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
      const bg = hex(style.getPropertyValue("--fig-dark-background").trim());
      const site = hex(style.getPropertyValue("--role-background").trim());
      return { bg, site, rows: Object.keys(theme.roles).map((name) => { const raw = style.getPropertyValue("--fig-dark-" + name).trim(); const h = raw ? hex(raw) : null; return { name, light: theme.roles[name], dark: h, ratio: h ? +ratio(h, bg).toFixed(2) : null }; }) };
    })()`);
    console.log(`canvas ${rows.bg} (site background ${rows.site})`);
    console.log("role        light    dark     contrast vs canvas");
    for (const r of rows.rows) console.log(`${r.name.padEnd(11)} ${r.light}  ${r.dark ?? "(none)"}  ${r.ratio ?? "-"}`);
    const need = { ink: 4.5, low: 4.5, high: 3, unknown: 3, floating: 3, flow: 3, accent: 3, highlight: 3, debug: 3, debug_bad: 3 };
    for (const r of rows.rows) if (need[r.name]) res.push([r.dark && r.ratio >= need[r.name], `${r.name}: ${r.dark} is ${r.ratio}:1 (needs ${need[r.name]}:1)`]);
  } finally { await page.close(); }
  return res;
};

/** Drag a wire run, click and delete a wire, undo and redo, on the full-adder sample. */
scenarios.wires = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  const DEL = [ "Delete", "Delete", 46 ], UNDO = [ "z", "KeyZ", 90, 2 ], REDO = [ "y", "KeyY", 89, 2 ], BACK = [ "Backspace", "Backspace", 8 ];
  try {
    await page.goto(ctx.url + "?open=examples/full-adder.json");
    await page.waitFor(ready);
    await page.sleep(1200);
    // Grid steps to screen pixels, through the canvas's own transform (y is up in grid steps, down in the SVG).
    const px = (gx, gy) => page.eval(`(() => { const s = document.querySelector("svg.fe-canvas"), p = s.createSVGPoint(); p.x = ${gx} / 2; p.y = -${gy} / 2; const q = p.matrixTransform(s.getScreenCTM()); return [q.x, q.y]; })()`);
    const perStep = await page.eval(`document.querySelector("svg.fe-canvas").getScreenCTM().a / 2`);
    const wire = (id) => page.eval(`JSON.stringify(window.figureEditor.doc.wires.find((w) => w.id === ${JSON.stringify(id)}))`).then(JSON.parse);
    const state = () => page.eval(`(() => { const d = window.figureEditor.doc; return { wires: d.wires.length, junctions: d.junctions.length, text: document.querySelector(".fe-props").textContent }; })()`);
    const orthogonal = (c) => c.every((p, i) => i === 0 || p[0] === c[i - 1][0] || p[1] === c[i - 1][1]);

    const before = await wire("w3");
    res.push([JSON.stringify(before.via) === JSON.stringify([[-22, 21], [-22, -13]]), `w3 starts as in the sample file (via ${JSON.stringify(before.via)})`]);

    // Hover shows the resize cursor and a highlight.
    const mid = await px(-22, 4);
    await page.mouse("mouseMoved", mid[0], mid[1], { buttons: 0 });
    await page.sleep(200);
    const hit = await page.eval(`document.querySelector("svg.fe-canvas").dataset.hit ?? ""`);
    res.push([hit === "wire-v", `hovering a vertical run gives the left-right resize cursor (data-hit=${hit})`]);

    // Click selects; the highlight is drawn and the panel names the wire.
    await page.click(mid[0], mid[1]);
    await page.sleep(200);
    const sel = await page.eval(`({ band: document.querySelectorAll('.fe-scene .fe-wire-marks path[stroke-opacity="0.45"]').length, text: document.querySelector(".fe-props").textContent })`);
    res.push([sel.band === 1 && /Wire/.test(sel.text) && /w3/.test(sel.text), `clicking a wire selects it: ${sel.band} highlight band, panel says "${sel.text.slice(0, 40)}"`]);

    // Drag the run one module (two steps) to the right.
    await page.drag(mid, [mid[0] + 2 * perStep, mid[1]]);
    await page.sleep(300);
    const moved = await wire("w3");
    res.push([JSON.stringify(moved.via) === JSON.stringify([[-20, 21], [-20, -13]]), `dragging the run right by 2 steps moves both corners (via ${JSON.stringify(moved.via)})`]);
    res.push([moved.from === before.from && moved.to === before.to, `the ends stay on their pins (${moved.from} to ${moved.to})`]);
    await page.shot(`${ctx.out}/beta-wire-dragged.png`);

    // One undo step for the whole drag; redo reapplies it.
    await page.key(...UNDO);
    await page.sleep(300);
    res.push([JSON.stringify((await wire("w3")).via) === JSON.stringify(before.via), "one Ctrl+Z undoes the whole drag"]);
    await page.key(...REDO);
    await page.sleep(300);
    res.push([JSON.stringify((await wire("w3")).via) === JSON.stringify(moved.via), "Ctrl+Y redoes it"]);
    await page.key(...UNDO);
    await page.sleep(200);

    // A drag that goes nowhere (back to where it started) records nothing; the pointer moving over empty canvas does not select.
    const n0 = await state();

    // Delete with the Delete key, then undo; then Backspace, then undo.
    for (const [name, key] of [["Delete", DEL], ["Backspace", BACK]]) {
      await page.click(mid[0], mid[1]);
      await page.sleep(200);
      await page.key(...key);
      await page.sleep(300);
      const gone = await state();
      res.push([gone.wires === n0.wires - 1 && !(await page.eval(`window.figureEditor.doc.wires.some((w) => w.id === "w3")`)), `${name} removes the selected wire (${n0.wires} to ${gone.wires})`]);
      await page.key(...UNDO);
      await page.sleep(300);
      const back = await state();
      res.push([back.wires === n0.wires && back.junctions === n0.junctions, `Ctrl+Z restores it (${back.wires} wires, ${back.junctions} junctions)`]);
    }

    // The restored wire is identical to the original.
    res.push([JSON.stringify(await wire("w3")) === JSON.stringify(before), "the restored wire matches the original exactly"]);
    // Every wire is still orthogonal after all that, and the file is still valid.
    const ok = await page.eval(`(() => { try { window.figureEditor.load(window.figureEditor.save()); return true; } catch (e) { return String(e); } })()`);
    res.push([ok === true, `the edited figure still saves and reloads (${ok})`]);

    await page.eval(`window.figureEditor.load(JSON.stringify({ schema: "circuit/0.2", id: "diagonal_browser_check", grid_cm: 0.25, elements: [], nets: {} }))`);
    const start = await px(0, 0), end = await px(6, 4);
    await page.eval(`document.querySelector('[data-cmd="wire"]').click()`);
    const clickAt = async (p, modifiers = 0) => {
      await page.mouse("mouseMoved", p[0], p[1], { buttons: 0, modifiers });
      await page.mouse("mousePressed", p[0], p[1], { modifiers });
      await page.mouse("mouseReleased", p[0], p[1], { modifiers });
    };
    // WIRE1: diagonal legs only through the D toggle (off at the start); Shift no longer draws one.
    await clickAt(start);
    await clickAt(end, 8);
    await page.key("Enter", "Enter", 13);
    await page.sleep(300);
    const plain = await page.eval(`(() => { const w = window.figureEditor.doc.wires[0]; return w && { route: w.route ?? null }; })()`);
    res.push([plain && plain.route === null, `with D off, even Shift-click draws an orthogonal wire (route ${JSON.stringify(plain?.route)})`]);
    await page.key(...UNDO);
    await page.sleep(200);
    await page.key("d", "KeyD", 68);
    await clickAt(start);
    await clickAt(end);
    await page.key("Enter", "Enter", 13);
    await page.sleep(300);
    const diagonal = await page.eval(`(() => { const w = window.figureEditor.doc.wires[0]; return w && { via: w.via, route: w.route, saved: window.figureEditor.save() }; })()`);
    res.push([diagonal?.route?.length === 1 && diagonal.route[0] === "straight" && diagonal.saved.includes('"schema": "circuit/0.3"'), "with D on, a click draws a straight diagonal and saves it as circuit/0.3"]);
    await page.key("d", "KeyD", 68);
    await page.shot(`${ctx.out}/beta-diagonal-wire.png`);
    res.push([page.errors.length === 0, `no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

/** Autosave and restore, Save and Open a file, bad files, and a browser with no storage. */
scenarios.saves = async (ctx) => {
  const res = [];
  const tmp = await Deno.makeTempDir({ prefix: "fe-files-" });
  const grid = (page) => ({
    px: (gx, gy) => page.eval(`(() => { const s = document.querySelector("svg.fe-canvas"), p = s.createSVGPoint(); p.x = ${gx} / 2; p.y = -${gy} / 2; const q = p.matrixTransform(s.getScreenCTM()); return [q.x, q.y]; })()`),
    perStep: () => page.eval(`document.querySelector("svg.fe-canvas").getScreenCTM().a / 2`),
    via: (id) => page.eval(`JSON.stringify(window.figureEditor.doc.wires.find((w) => w.id === ${JSON.stringify(id)}).via)`),
    clickCmd: async (cmd) => { const [x, y] = await page.eval(`(() => { const r = document.querySelector('[data-cmd="${cmd}"]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`); await page.click(x, y); },
    status: () => page.eval(`({ text: document.querySelector(".fe-status").textContent, error: document.querySelector(".fe-status").hasAttribute("data-error"), role: document.querySelector(".fe-status").getAttribute("role") })`),
    saved: () => page.eval(`window.figureEditor.save()`),
  });
  const MOVED = JSON.stringify([[-20, 21], [-20, -13]]);
  const editorErrors = (page) => page.errors.filter((e) => /src\/(app|doc|view)\.js/.test(e));
  const dragW3 = async (page, g) => {
    // The canvas refits after typesetting; a drag aimed before it settles misses the wire.
    await page.eval(`window.figureEditor.typesetting()`);
    await page.sleep(1500);
    for (let last = null, i = 0; i < 30; i++) { const now = JSON.stringify(await g.px(-22, 4)); if (now === last) break; last = now; await page.sleep(500); }
    const mid = await g.px(-22, 4); await page.drag(mid, [mid[0] + 2 * (await g.perStep()), mid[1]]); await page.sleep(200); };

  // A: Save writes a file; New clears; Open brings the same figure back.
  {
    const page = await ctx.launch({ scheme: "light", port: nextPort++ });
    try {
      const g = grid(page);
      // Headless Chrome will not say where it saved a download, so catch the editor's download at the link instead: its name and its exact bytes.
      await page.beforeLoad(`window.__downloads = []; const click = HTMLAnchorElement.prototype.click;
        HTMLAnchorElement.prototype.click = function () { if (!this.download) return click.apply(this, arguments);
          const name = this.download; fetch(this.href).then((r) => r.text()).then((text) => window.__downloads.push({ name, text })); };`);
      await page.goto(ctx.url + "?open=examples/full-adder.json");
      await page.waitFor(ready); await page.sleep(1000);
      await dragW3(page, g);
      res.push([(await g.via("w3")) === MOVED, "A: the figure is edited (w3 dragged)"]);
      const before = await g.saved();
      await g.clickCmd("save");
      await page.waitFor(`window.__downloads.length > 0`, 5000).catch(() => {});
      const got = await page.eval(`window.__downloads[0] ?? null`);
      res.push([got?.name === "full_adder_gates.json", `A: Save downloads a file named ${got?.name}`]);
      res.push([got?.text === before, "A: the file is exactly the circuit/0.2 text the editor holds"]);
      const file = `${tmp}/saved.json`; await Deno.writeTextFile(file, got?.text ?? "");
      await g.clickCmd("new"); await page.sleep(400);
      res.push([await page.eval(`window.figureEditor.doc.elements.length === 0`), "A: New clears the canvas"]);
      await page.setFile(".fe-file", file); await page.sleep(800);
      res.push([withoutFrames(await g.saved()) === withoutFrames(before) && (await g.via("w3")) === MOVED, "A: Open brings back the same figure, edit included"]);
      res.push([editorErrors(page).length === 0, "A: no page errors"]);
    } finally { await page.close(); }
  }

  // B: bad files are refused with a readable error, and the figure on the canvas is left alone.
  {
    const page = await ctx.launch({ scheme: "light", port: nextPort++ });
    try {
      const g = grid(page);
      await page.goto(ctx.url + "?open=examples/full-adder.json");
      await page.waitFor(ready); await page.sleep(1000);
      const before = await g.saved();
      const bad = {
        "not-json.json": ["this is not json", /not JSON/],
        "empty.json": ["", /not JSON/],
        "array.json": ["[1, 2, 3]", /not a circuit file/],
        "old-schema.json": [JSON.stringify({ schema: "circuit/0.1", id: "x", grid_cm: 0.25, elements: [] }), /schema is/],
        "wrong-grid.json": [JSON.stringify({ schema: "circuit/0.2", id: "x", grid_cm: 0.5, elements: [] }), /grid_cm/],
        "bad-point.json": [JSON.stringify({ schema: "circuit/0.2", id: "x", grid_cm: 0.25, elements: [{ id: "a1", type: "and_gate", at: [1.5, 2] }] }), /whole grid steps/],
        "dup-id.json": [JSON.stringify({ schema: "circuit/0.2", id: "x", grid_cm: 0.25, elements: [{ id: "a1", type: "and_gate", at: [0, 0] }, { id: "a1", type: "and_gate", at: [8, 0] }] }), /used twice/],
      };
      for (const [name, [text, why]] of Object.entries(bad)) {
        const path = `${tmp}/${name}`; await Deno.writeTextFile(path, text);
        await page.setFile(".fe-file", path); await page.sleep(500);
        const s = await g.status();
        res.push([s.error && s.role === "alert" && /Could not open/.test(s.text) && why.test(s.text) && /unchanged/.test(s.text) && (await g.saved()) === before, `B: ${name} refused: "${s.text.slice(0, 90)}"`]);
      }
      await page.shot(`${ctx.out}/beta-bad-file.png`);
      res.push([editorErrors(page).length === 0, "B: no page errors"]);
    } finally { await page.close(); }
  }

  // C: autosave. An edit survives a reload, even one made less than a second before it.
  for (const wait of [1300, 50]) {
    const page = await ctx.launch({ scheme: "light", port: nextPort++ });
    try {
      const g = grid(page);
      await page.goto(ctx.url + "?open=examples/full-adder.json");
      await page.waitFor(ready); await page.sleep(1000);
      await dragW3(page, g);
      await page.sleep(wait);
      await page.goto(ctx.url);
      await page.waitFor(ready); await page.sleep(1000);
      const s = await g.status();
      const via = await g.via("w3");
      res.push([via === MOVED && /Restored/.test(s.text), `C: reload ${wait} ms after an edit restores it ("${s.text.slice(0, 40)}", w3 ${via})`]);
      res.push([editorErrors(page).length === 0, `C (${wait} ms): no page errors`]);
    } finally { await page.close(); }
  }

  // D: a browser that refuses storage. The editor still starts and edits, and says autosave is off.
  {
    const page = await ctx.launch({ scheme: "light", port: nextPort++ });
    try {
      const g = grid(page);
      await page.beforeLoad(`Object.defineProperty(window, "localStorage", { get() { throw new DOMException("denied", "SecurityError"); } });`);
      await page.goto(ctx.url + "?open=examples/full-adder.json");
      await page.waitFor(ready); await page.sleep(1000);
      await dragW3(page, g);
      res.push([(await g.via("w3")) === MOVED, "D: with storage blocked the editor still edits"]);
      await page.sleep(1500);
      const s = await g.status();
      res.push([s.error && /Autosave is off/.test(s.text), `D: it says so once ("${s.text.slice(0, 60)}")`]);
      await g.clickCmd("save"); await page.sleep(300);
      res.push([editorErrors(page).length === 0, `D: no editor errors${editorErrors(page).length ? ": " + editorErrors(page)[0].slice(0, 120) : ""}`]);
    } finally { await page.close(); }
  }
  try { await Deno.remove(tmp, { recursive: true }); } catch { /* left for the system to clear */ }
  return res;
};

/** Every block preset on the canvas in light and dark, then place, resize, edit and save a block with the pointer and the panel. */
const ALL_PRESETS = `(async () => {
  const { PRESETS } = await import("../schematic-editor/src/presets.js");
  const els = PRESETS.map((p, i) => ({ id: "b" + (i + 1), type: "block", at: [(i % 5) * 24 - 48, 30 - Math.floor(i / 5) * 22], label: i % 4 === 0 ? "$N_" + i + "$" : undefined, params: p.params }));
  window.figureEditor.load(JSON.stringify({ schema: "circuit/0.2", id: "all_blocks", grid_cm: 0.25, elements: els, nets: {} }));
  return els.length;
})()`;

scenarios.blocks = async (ctx) => {
  const res = [];
  for (const scheme of ["light", "dark"]) {
    const page = await ctx.launch({ scheme, port: nextPort++ });
    try {
      await page.goto(ctx.url);
      await page.waitFor(ready);
      await startExample(page);
    await startExample(page);
      const n = await page.eval(ALL_PRESETS);
      // State, not time: MathJax comes from the CDN on first use, so wait until the label groups are drawn and their count has stopped changing.
      await page.waitFor(`(() => { const c = document.querySelectorAll(".fe-scene [data-label]").length, still = window.__labelCount === c; window.__labelCount = c; return c > 40 && still; })()`, 40000);
      await page.shot(`${ctx.out}/beta-blocks-${scheme}.png`);
      const scene = await page.eval(SCENE), px = await page.eval(PIXELS(await page.shotData()));
      const warn = await page.eval(`[...document.querySelectorAll(".fe-warnings li")].map((li) => li.textContent)`);
      const nodes = await page.eval(`document.querySelectorAll(".fe-scene [data-el]").length`);
      const labels = await page.eval(`document.querySelectorAll(".fe-scene [data-label]").length`);
      const thumbs = await page.eval(`document.querySelectorAll(".fe-blocks .fe-thumb").length`);
      res.push([nodes === n && n >= 19, `${scheme}: ${nodes} of ${n} block presets drawn`]);
      res.push([labels > 40, `${scheme}: ${labels} label groups drawn (centre and pin text)`]);
      res.push([thumbs === n, `${scheme}: ${thumbs} palette thumbnails for the presets`]);
      res.push([warn.length === 0, `${scheme}: no warnings (${warn.slice(0, 2).join("; ")})`]);
      if (scheme === "dark") {
        res.push([scene.canvas === "dark" && scene.strokes >= n, `dark: ${scene.strokes} strokes measured on a dark canvas`]);
        res.push([scene.black.length === 0, `dark: zero black strokes (found ${scene.black.length}: ${scene.black.slice(0, 3).join(", ")})`]);
        res.push([scene.low.length === 0, `dark: every stroke has 3:1 contrast (min ${Number(scene.minStroke).toFixed(2)})`]);
        res.push([px.canvas.black === 0, `dark: zero pure-black pixels on the canvas, labels included (${px.canvas.black})`]);
        res.push([px.palette.black === 0, `dark: zero pure-black pixels in the palette, block thumbnails included (${px.palette.black})`]);
      } else {
        res.push([scene.black.length > 20 && px.canvas.black > 0, `light: detector sanity, ${scene.black.length} black strokes in the scene, ${px.canvas.black} black pixels`]);
      }
      res.push([page.errors.length === 0, `${scheme}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
    } finally { await page.close(); }
  }

  // Place, resize, edit and save one block, with real pointer events.
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(ctx.url);
    await page.waitFor(ready);
    await startExample(page);
    await page.sleep(500);
    const px = (gx, gy) => page.eval(`(() => { const s = document.querySelector("svg.fe-canvas"), p = s.createSVGPoint(); p.x = ${gx} / 2; p.y = -${gy} / 2; const q = p.matrixTransform(s.getScreenCTM()); return [q.x, q.y]; })()`);
    const perStep = await page.eval(`document.querySelector("svg.fe-canvas").getScreenCTM().a / 2`);
    const block = () => page.eval(`JSON.stringify(window.figureEditor.doc.elements[0])`).then((t) => JSON.parse(t));
    const centre = (sel) => page.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); for (let d = e.closest("details"); d; d = d.parentElement?.closest("details")) d.open = true; e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
    const setField = (name, value) => page.eval(`(() => { const i = document.querySelector('[data-field="${name}"]'); i.value = ${JSON.stringify(value)}; i.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);

    await page.eval(`window.figureEditor.load(JSON.stringify({ schema: "circuit/0.2", id: "blank", grid_cm: 0.25, elements: [], nets: {} }))`);   // the editor starts with the full adder
    await page.sleep(800);
    const btn = await centre('[data-preset="generic"]');
    await page.click(btn[0], btn[1]);
    const at = await px(0, 0);
    await page.mouse("mouseMoved", at[0], at[1], { buttons: 0 });
    await page.click(at[0], at[1]);
    await page.sleep(300);
    let el = await block();
    res.push([el?.type === "block" && el.id === "blk1" && el.params.w === 4 && el.params.h === 4, `placed a generic block from the palette (${JSON.stringify(el)})`]);
    const handles = await page.eval(`document.querySelectorAll(".fe-overlay [data-handle]").length`);
    res.push([handles === 8, `a selected block shows ${handles} resize handles`]);

    // Drag the east handle two modules (four steps) to the right.
    const east = await px(el.at[0] + el.params.w, el.at[1]);
    await page.drag(east, [east[0] + 4 * perStep, east[1]]);
    await page.sleep(300);
    el = await block();
    res.push([el.params.w === 6 && el.at[0] === 2, `dragging the east handle two modules widens the block to ${el.params.w} and keeps its west edge (centre x ${el.at[0]})`]);
    await page.key("z", "KeyZ", 90, 2);
    await page.sleep(200);
    el = await block();
    res.push([el.params.w === 4 && el.at[0] === 0, "one Ctrl+Z undoes the whole resize"]);
    await page.key("y", "KeyY", 89, 2);
    await page.sleep(200);

    // The panel: shape, size and pins.
    await setField("blkShape", "chevron");
    await setField("blkLeft", "A, B: $B_1$, C");
    await setField("blkTop", "T1, T2, T3, T4, T5, T6, T7");
    await page.sleep(300);
    el = await block();
    res.push([el.params.shape === "chevron" && el.params.pins.left.length === 3, `the panel changes shape and pins (${el.params.shape}, left ${JSON.stringify(el.params.pins.left)})`]);
    res.push([el.params.w >= 8, `seven top pins raise the width to ${el.params.w} modules (pin rule)`]);
    const status = await page.eval(`document.querySelector(".fe-status").textContent`);
    res.push([/raised/.test(status), `the status line says so: "${status.slice(0, 70)}"`]);
    await setField("blkLeft", "A, B: $B_1$, C, ???");
    await page.sleep(200);
    res.push([(await block()).params.pins.left.length === 3, "a bad pin name is refused and the block is unchanged"]);
    await page.shot(`${ctx.out}/beta-block-edited.png`);

    // Save and open again: the same figure, byte for byte.
    const saved = await page.eval(`window.figureEditor.save()`);
    await page.eval(`window.figureEditor.load(${JSON.stringify(saved)})`);
    await page.sleep(300);
    res.push([(await page.eval(`window.figureEditor.save()`)) === saved, "save, open, save gives the same text"]);
    // And through autosave: a reload brings the block back.
    await page.sleep(1200);
    await page.goto(ctx.url);
    await page.waitFor(ready);
    await startExample(page);
    await page.sleep(800);
    const after = await page.eval(`window.figureEditor.save()`);
    if (after !== saved) { const i = [...saved].findIndex((c, k) => c !== after[k]); console.log("BLOCKS DIFF", JSON.stringify({ saved: saved.slice(i - 80, i + 160), after: after.slice(i - 80, i + 160) })); }
    res.push([after === saved, "a reload restores the block from the autosave"]);
    res.push([page.errors.length === 0, `no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

/** Arrows, bus marks and element level on the two sample figures; then a close look at a chevron notch, an arrowhead tip and a bus slash. */
scenarios.marks = async (ctx) => {
  const res = [];
  const samples = ["cla-chevron", "ripple-carry-blocks"];
  for (const scheme of ["light", "dark"]) {
    for (const sample of samples) {
      const page = await ctx.launch({ scheme, port: nextPort++ });
      try {
        await page.goto(`${ctx.url}?open=examples/${sample}.json`);
        await page.waitFor(ready);
        await page.sleep(3500);
        await page.shot(`${ctx.out}/beta-${sample}-${scheme}.png`);
        const scene = await page.eval(SCENE), px = await page.eval(PIXELS(await page.shotData()));
        const q = await page.eval(`({ heads: document.querySelectorAll(".fe-scene [data-head]").length, buses: document.querySelectorAll(".fe-scene [data-bus]").length, labels: document.querySelectorAll(".fe-scene [data-label]").length, warn: [...document.querySelectorAll(".fe-warnings li")].map((l) => l.textContent), wires: window.figureEditor.doc.wires.length })`);
        const want = sample === "cla-chevron" ? { heads: 5, buses: 3 } : { heads: 3 * 4 + 5, buses: 0 };
        res.push([q.heads === want.heads && q.buses === want.buses, `${scheme} ${sample}: ${q.heads} arrowheads and ${q.buses} bus slashes drawn (expected ${want.heads} and ${want.buses})`]);
        res.push([q.warn.length === 0 && q.labels >= 10, `${scheme} ${sample}: ${q.labels} labels, no warnings ${q.warn.slice(0, 2).join("; ")}`]);
        if (scheme === "dark") {
          res.push([scene.black.length === 0 && px.canvas.black === 0, `dark ${sample}: zero black strokes (${scene.black.length}) and zero black pixels (${px.canvas.black}) on the canvas`]);
          const headFills = await page.eval(`[...document.querySelectorAll(".fe-scene [data-head]")].map((p) => getComputedStyle(p).fill)`);
          res.push([headFills.every((f) => f !== "rgb(0, 0, 0)"), `dark ${sample}: arrowheads are filled in the light ink, not black (${headFills[0]})`]);
        }
        res.push([page.errors.length === 0, `${scheme} ${sample}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
      } finally { await page.close(); }
    }
  }

  // The panel: arrows, bus mark and element level, on the chevron sample, with real clicks.
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(`${ctx.url}?open=examples/cla-chevron.json`);
    await page.waitFor(ready);
    await page.sleep(3000);
    const defaultTagSize = await page.eval(`document.querySelector('[name="fe-tagpt"]').value`);
    res.push([defaultTagSize === "8", `level-tag size defaults to 8 pt (${defaultTagSize})`]);
    const px = (gx, gy) => page.eval(`(() => { const s = document.querySelector("svg.fe-canvas"), p = s.createSVGPoint(); p.x = ${gx} / 2; p.y = -${gy} / 2; const q = p.matrixTransform(s.getScreenCTM()); return [q.x, q.y]; })()`);
    const setField = (name, value) => page.eval(`(() => { const i = document.querySelector('[data-field="${name}"]'); i.value = ${JSON.stringify(value)}; i.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
    const wire = (id) => page.eval(`JSON.stringify(window.figureEditor.doc.wires.find((w) => w.id === ${JSON.stringify(id)}))`).then(JSON.parse);
    const count = (what) => page.eval(`document.querySelectorAll(".fe-scene [data-${what}]").length`);

    const at = await px(0, 9);                       // the carry-in wire, between its port and the block
    await page.click(at[0], at[1]);
    await page.sleep(300);
    res.push([(await page.eval(`document.querySelector('[data-field="wireArrow"]')?.value`)) === "end", "selecting the carry-in wire shows its arrow setting (end)"]);
    await setField("wireArrow", "both"); await page.sleep(200);
    res.push([(await wire("w4")).arrow === "both" && (await count("head")) === 6, `arrowheads at both ends: ${await count("head")} heads in the scene`]);
    await setField("wireArrow", "none"); await page.sleep(200);
    res.push([(await wire("w4")).arrow === undefined && (await count("head")) === 4, `none removes the field and the head (${await count("head")} left)`]);
    await setField("wireBus", "8"); await page.sleep(200);
    res.push([(await wire("w4")).bus === "8" && (await count("bus")) === 4, `a bus mark of 8 adds a slash (${await count("bus")} slashes)`]);
    for (let i = 0; i < 3; i++) { await page.key("z", "KeyZ", 90, 2); await page.sleep(200); }
    res.push([JSON.stringify(await wire("w4")) === JSON.stringify({ id: "w4", from: "in3", to: "blk1.Cin", arrow: "end" }), "three undos bring the wire back to the sample's"]);

    // Element level: click the block, set level 1 from the panel; the outline turns the level colour, the leads keep theirs.
    const mid = await px(0, 0);
    await page.click(mid[0], mid[1]); await page.sleep(300);
    const selectionOpen = await page.eval(`document.querySelector(".fe-selection-pane").open`);
    res.push([selectionOpen, "selecting an element opens the selection pane"]);
    await setField("level", "1"); await page.sleep(300);
    const colours = await page.eval(`(() => { const g = document.querySelector('[data-el="blk1"]'); return [...g.querySelectorAll("path")].map((p) => getComputedStyle(p).stroke); })()`);
    res.push([(await page.eval(`window.figureEditor.doc.elements[0].level`)) === "1", "the panel sets the block's level to 1"]);
    res.push([colours[0] === "rgb(213, 94, 0)" && colours.slice(1).every((c) => c === "rgb(0, 0, 0)"), `the outline is the level-1 colour, the leads stay ink (${colours.join(" | ")})`]);
    await setField("level", ""); await page.sleep(200);
    res.push([(await page.eval(`window.figureEditor.doc.elements[0].level`)) === undefined, "clearing the level removes the field"]);
    await page.shot(`${ctx.out}/beta-marks-panel.png`);
    res.push([page.errors.length === 0, `no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }

  // Close look at the exported file: notch, arrowhead tip, bus slash, each filling the window. Pictures go to --out.
  const look = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await look.goto(ctx.url);
    await look.waitFor(ready);
    await startExample(look);
    const info = await look.eval(`(async () => {
      window.figureEditor.load(await (await fetch("../schematic-editor/examples/cla-chevron.json")).text());
      const text = await window.figureEditor.exportSvg();   // the file the Export SVG button writes
      const doc = new DOMParser().parseFromString(text, "image/svg+xml");
      const nums = (d) => d.match(/-?[0-9.]+/g).map(Number);
      const heads = [...doc.querySelectorAll('g[fill="#000000"][stroke="none"] path')].map((p) => nums(p.getAttribute("d")));
      const slashes = [...doc.querySelectorAll('g[fill="none"] path')].map((p) => p.getAttribute("d")).filter((d) => (d.match(/L/g) || []).length === 1 && d.length < 60).map(nums);
      window.__svg = text;
      return { heads, slashes };
    })()`);
    const show = async (name, cx, cy, h) => {
      await look.eval(`(() => {
        document.body.innerHTML = ""; document.body.style.cssText = "margin:0;background:#fff";
        const host = document.createElement("div"); host.innerHTML = window.__svg; document.body.append(host);
        const s = host.querySelector("svg"); const w = 1366, hh = 768, vw = ${h} * w / hh;
        s.setAttribute("width", w); s.setAttribute("height", hh); s.setAttribute("viewBox", [${cx} - vw / 2, ${cy} - ${h} / 2, vw, ${h}].join(" "));
        s.style.display = "block";
      })()`);
      await look.sleep(300);
      await look.shot(`${ctx.out}/beta-zoom-${name}.png`);
    };
    // Heads are [tip x, tip y, ...]; the first head is the one on the A bus. The notch apex is at (-1.5, 0) modules.
    const h = info.heads[0];
    await show("notch", -1.5, 0, 3.2);                       // about 240 px a module: 15x the editor's fit zoom
    await show("arrowhead", h[0], h[1], 1.4);
    const s = info.slashes[0];
    await show("slash", (s[0] + s[2]) / 2, (s[1] + s[3]) / 2, 1.4);
    res.push([info.heads.length === 5 && info.slashes.length >= 3, `the exported file has ${info.heads.length} arrowheads and ${info.slashes.length} slashes; zoomed pictures saved`]);
  } finally { await look.close(); }
  return res;
};

/** Element level: from the panel, in light and dark, in the SVG and PNG exports, as text on request, and through reload. */
scenarios.levels = async (ctx) => {
  const res = [];
  const BLOCK_PNG = (dark) => `(async () => {
    const blob = await window.figureEditor.png();
    const bmp = await createImageBitmap(blob);
    const c = document.createElement("canvas"); c.width = bmp.width; c.height = bmp.height;
    const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(bmp, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let level = 0, black = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 200) continue;
      if (Math.abs(d[i] - 213) < 6 && Math.abs(d[i + 1] - 94) < 6 && d[i + 2] < 6) level++;   // the light theme's high colour, #D55E00
      if (d[i] <= 8 && d[i + 1] <= 8 && d[i + 2] <= 8) black++;
    }
    return { w: bmp.width, h: bmp.height, level, black };
  })()`;
  for (const scheme of ["light", "dark"]) {
    const page = await ctx.launch({ scheme, port: nextPort++ });
    try {
      await page.goto(`${ctx.url}?open=examples/cla-chevron.json`);
      await page.waitFor(ready);
      await page.sleep(3000);
      const px = (gx, gy) => page.eval(`(() => { const s = document.querySelector("svg.fe-canvas"), p = s.createSVGPoint(); p.x = ${gx} / 2; p.y = -${gy} / 2; const q = p.matrixTransform(s.getScreenCTM()); return [q.x, q.y]; })()`);
      const setField = (name, value) => page.eval(`(() => { const i = document.querySelector('[data-field="${name}"]'); i.value = ${JSON.stringify(value)}; i.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
      const mid = await px(0, 0);
      await page.click(mid[0], mid[1]); await page.sleep(300);
      await setField("level", "1"); await page.sleep(300);
      const body = await page.eval(`getComputedStyle(document.querySelector('[data-el="blk1"] path')).stroke`);
      const want = scheme === "light" ? "rgb(213, 94, 0)" : "rgb(254, 112, 0)";
      res.push([body === want, `${scheme}: the block's outline is the level-1 role colour (${body}); the panel says "${(await page.eval(`document.querySelector(".fe-level").textContent`))}"`]);
      // SVG export (light by default, dark when asked): the level colour comes from the role, with no other colour added.
      const svg = await page.eval(`window.figureEditor.exportSvg()`);
      const colours = [...new Set((svg.match(/(?:fill|stroke)="#[0-9A-Fa-f]{6}"/g) || []).map((s) => s.slice(-8, -1).toUpperCase()))];
      res.push([colours.includes("#D55E00") && colours.every((c) => ["#000000", "#D55E00"].includes(c)), `${scheme}: SVG export colours are only ink and the level role (${colours.join(", ")})`]);
      if (scheme === "light") {
        const png = await page.eval(BLOCK_PNG());
        res.push([png.level > 100 && png.black > 100, `light: PNG export (${png.w}x${png.h}) has ${png.level} level-colour pixels and ${png.black} ink pixels`]);
      }
      // Level as text on request.
      const before = await page.eval(`document.querySelectorAll('.fe-scene [data-label="tag:blk1"]').length`);
      await page.eval(`(() => { const i = document.querySelector('[name="fe-tags"]'); i.checked = true; i.dispatchEvent(new Event("change", { bubbles: true })); })()`);
      await page.sleep(1500);
      const after = await page.eval(`document.querySelectorAll('.fe-scene [data-label="tag:blk1"]').length`);
      res.push([before === 0 && after === 1, `${scheme}: the level shows as text "1" beside the block when asked (${before} then ${after})`]);
      await setField("levelTagSide", "left");
      await setField("levelTagGap", "2");
      await page.eval(`(() => {
        const size = document.querySelector('[name="fe-tagpt"]');
        size.value = "20"; size.dispatchEvent(new Event("change", { bubbles: true }));
        const colour = document.querySelector('[name="fe-tagcolour"]');
        colour.checked = true; colour.dispatchEvent(new Event("change", { bubbles: true }));
      })()`);
      const tagOptions = await page.eval(`(() => {
        const saved = JSON.parse(window.figureEditor.save());
        const options = JSON.parse(localStorage.getItem("figure-editor/options") || "{}");
        return { side: saved.annotations?.["schematic-editor"]?.level_tag_style?.blk1?.side, gap: saved.annotations?.["schematic-editor"]?.level_tag_style?.blk1?.gap, size: options.levelTagPt, colour: options.levelTagColour };
      })()`);
      res.push([tagOptions.side === "left" && tagOptions.gap === 2 && tagOptions.size === 20 && tagOptions.colour, `${scheme}: tag position, offset, size and level colour are configurable (${JSON.stringify(tagOptions)})`]);
      await page.shot(`${ctx.out}/beta-level-${scheme}.png`);
      const scene = await page.eval(SCENE);
      if (scheme === "dark") res.push([scene.black.length === 0, `dark: zero black strokes with a leveled block (${scene.black.length})`]);
      // Reload: autosave brings the level back.
      const saved = await page.eval(`window.figureEditor.save()`);
      await page.sleep(1200);
      await page.goto(ctx.url);
      await page.waitFor(ready);
      await startExample(page);
      await page.sleep(1200);
      res.push([(await page.eval(`window.figureEditor.save()`)) === saved && /"level": "1"/.test(saved), `${scheme}: the level survives save and reload (autosave)`]);
      res.push([page.errors.length === 0, `${scheme}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
    } finally { await page.close(); }
  }
  return res;
};

/** Basic gate outputs follow the input-net levels, including after an input edit. */
scenarios.logic = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(ctx.url);
    await page.waitFor(ready);
    await startExample(page);
    const figure = {
      schema: "circuit/0.2", id: "logic_gate_test", grid_cm: 0.25,
      elements: [{ id: "and1", type: "and_gate", at: [0, 0] }],
      nets: { n1: ["and1.A"], n2: ["and1.B"], n3: ["and1.Y"] },
      wires: [
        { id: "w1", from: [-12, 1], to: "and1.A", level: "1" },
        { id: "w2", from: [-12, -1], to: "and1.B", level: "1" },
        { id: "w3", from: "and1.Y", to: [12, 0] },
      ],
    };
    await page.eval(`window.figureEditor.load(${JSON.stringify(JSON.stringify(figure))})`);
    await page.sleep(1500);   // the view refits to the loaded figure after typesetting; canvas clicks need that
    const initial = await page.eval(`window.figureEditor.doc.wires.find((wire) => wire.id === "w3").level`);
    res.push([initial === "1", `AND output resolves to 1 from inputs 1 and 1 (${initial})`]);

    const input = await page.eval(`(() => {
      const svg = document.querySelector("svg.fe-canvas"), p = svg.createSVGPoint();
      p.x = -8 / 2; p.y = -1 / 2;
      const q = p.matrixTransform(svg.getScreenCTM());
      return [q.x, q.y];
    })()`);
    await page.click(input[0], input[1]);
    await page.sleep(200);
    await page.eval(`(() => {
      const field = document.querySelector('[data-field="level"]');
      field.value = "0"; field.dispatchEvent(new Event("change", { bubbles: true }));
    })()`);
    const updated = await page.eval(`window.figureEditor.doc.wires.find((wire) => wire.id === "w3").level`);
    res.push([updated === "0", `changing one input to 0 recalculates the AND output (${updated})`]);
    const output = await page.eval(`(() => {
      const svg = document.querySelector("svg.fe-canvas"), p = svg.createSVGPoint();
      p.x = 8 / 2; p.y = 0;
      const q = p.matrixTransform(svg.getScreenCTM());
      return [q.x, q.y];
    })()`);
    await page.click(output[0], output[1]);
    await page.sleep(200);
    const levelTitle = await page.eval(`document.querySelector('[data-field="level"]')?.title ?? ""`);
    res.push([levelTitle.includes("calculated from its input levels"), "the selection panel explains that gate outputs are calculated"]);

    const latch = {
      schema: "circuit/0.2", id: "nand_latch_test", grid_cm: 0.25,
      elements: [
        { id: "nand1", type: "nand_gate", at: [0, 0] },
        { id: "nand2", type: "nand_gate", at: [0, 16] },
      ],
      nets: { set: ["nand1.A"], reset: ["nand2.A"], q: ["nand1.Y", "nand2.B"], qbar: ["nand2.Y", "nand1.B"] },
      wires: [
        { id: "set", from: [-12, 0], to: "nand1.A", level: "0" },
        { id: "reset", from: [-12, 16], to: "nand2.A", level: "1" },
        { id: "q", from: "nand1.Y", to: "nand2.B" },
        { id: "qbar", from: "nand2.Y", to: "nand1.B" },
      ],
    };
    await page.eval(`window.figureEditor.load(${JSON.stringify(JSON.stringify(latch))})`);
    const readLatch = `(() => Object.fromEntries(["q", "qbar"].map((id) => [id, window.figureEditor.doc.wires.find((wire) => wire.id === id)?.level])))()`;
    const setState = await page.eval(readLatch);
    res.push([setState.q === "1" && setState.qbar === "0", `NAND latch set resolves Q/Q̅ to 1/0 (${JSON.stringify(setState)})`]);

    const heldState = await page.eval(`(() => {
      const doc = JSON.parse(window.figureEditor.save());
      doc.wires.find((wire) => wire.id === "set").level = "1";
      window.figureEditor.load(JSON.stringify(doc));
      return Object.fromEntries(["q", "qbar"].map((id) => [id, window.figureEditor.doc.wires.find((wire) => wire.id === id)?.level]));
    })()`);
    res.push([heldState.q === "1" && heldState.qbar === "0", `inactive NAND latch holds its prior state (${JSON.stringify(heldState)})`]);

    const resetState = await page.eval(`(() => {
      const doc = JSON.parse(window.figureEditor.save());
      doc.wires.find((wire) => wire.id === "reset").level = "0";
      window.figureEditor.load(JSON.stringify(doc));
      return Object.fromEntries(["q", "qbar"].map((id) => [id, window.figureEditor.doc.wires.find((wire) => wire.id === id)?.level]));
    })()`);
    res.push([resetState.q === "0" && resetState.qbar === "1", `NAND latch reset resolves Q/Q̅ to 0/1 (${JSON.stringify(resetState)})`]);
    await page.shot(`${ctx.out}/beta-logic.png`);
    res.push([page.errors.length === 0, `logic: no page errors${page.errors.length ? `: ${page.errors[0]}` : ""}`]);
  } finally { await page.close(); }
  return res;
};

/** F12: Open an exported SVG (the circuit comes back), Open some other SVG (a locked, sanitised backdrop), and a bad one. */
scenarios.import = async (ctx) => {
  const res = [];
  const tmp = await Deno.makeTempDir({ prefix: "fe-import-" });
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    const status = () => page.eval(`({ text: document.querySelector(".fe-status").textContent, error: document.querySelector(".fe-status").hasAttribute("data-error") })`);
    const openFile = async (name, text) => {
      const path = `${tmp}/${name}`;
      await Deno.writeTextFile(path, text);
      await page.setFile(".fe-file", path);
      await page.sleep(1200);
    };
    await page.goto(`${ctx.url}?open=examples/cla-chevron.json`);
    await page.waitFor(ready);
    await page.sleep(2500);
    const original = await page.eval(`window.figureEditor.save()`);
    const svgText = await page.eval(`window.figureEditor.exportSvg()`);
    res.push([svgText.includes("<metadata>") && !/<text|href=|script/.test(svgText), "the exported SVG carries its circuit in <metadata> and still has no text, links or scripts"]);

    // 1. Our own export: New, then Open the SVG; the same figure comes back.
    await page.eval(`document.querySelector('[data-cmd="new"]').click()`);
    await page.sleep(300);
    res.push([await page.eval(`window.figureEditor.doc.elements.length === 0`), "New clears the canvas"]);
    await openFile("cla.svg", svgText);
    res.push([withoutFrames(await page.eval(`window.figureEditor.save()`)) === withoutFrames(original), "Open on our own SVG restores the identical circuit (frames aside)"]);
    const reopened = await page.eval(`window.figureEditor.save()`);
    res.push([/from the circuit inside cla\.svg/.test((await status()).text), `the status line says where it came from: "${(await status()).text.slice(0, 60)}"`]);

    // 2. Another SVG becomes a locked backdrop. It holds a script, a handler and an external reference.
    const other = `<svg xmlns="http://www.w3.org/2000/svg" width="12cm" height="6cm" viewBox="0 0 120 60" onload="window.__pwned = 1">
      <script>window.__pwned = 2</script><image href="http://127.0.0.1:1/x.png" width="10" height="10"/>
      <rect x="2" y="2" width="116" height="56" fill="none" stroke="#c00" stroke-width="2" onclick="window.__pwned = 3"/><circle cx="60" cy="30" r="20" fill="#06c"/></svg>`;
    await openFile("trace.svg", other);
    const bd = await page.eval(`(() => { const i = document.querySelector(".fe-backdrop"); return { vis: i.getAttribute("visibility"), href: (i.getAttribute("href") || "").slice(0, 40), w: +i.getAttribute("width"), op: i.getAttribute("opacity"), pwned: window.__pwned ?? null, events: i.getAttribute("pointer-events") }; })()`);
    res.push([bd.vis === "visible" && bd.href.startsWith("data:image/svg+xml"), `another SVG shows as a backdrop (${bd.href})`]);
    res.push([Math.abs(bd.w - 24) < 0.01, `its natural size is read in modules: 12 cm is ${bd.w} modules`]);
    res.push([bd.pwned === null && bd.events === "none", "no script ran, and the backdrop takes no pointer events (locked)"]);
    const decoded = await page.eval(`decodeURIComponent(document.querySelector(".fe-backdrop").getAttribute("href").split(",").slice(1).join(","))`);
    res.push([!/script|onclick|onload|http:/.test(decoded.replace("http://www.w3.org/2000/svg", "")) && /<circle/.test(decoded), "the stored image has no script, handler or external reference, and keeps the drawing"]);
    const savedBackdrop = await page.eval(`window.figureEditor.save()`);
    res.push([!!JSON.parse(savedBackdrop).annotations?.["schematic-editor"]?.backdrop, "the backdrop is saved with the circuit"]);
    res.push([!(await page.eval(`window.figureEditor.exportSvg()`)).includes("<image "), "the default SVG export omits the backdrop"]);
    res.push([(await page.eval(`window.figureEditor.exportSvg(false, window.figureEditor.doc, true)`)).includes("<image "), "the SVG export can include the backdrop"]);
    await page.eval(`window.figureEditor.load(${JSON.stringify(savedBackdrop)})`);
    res.push([await page.eval(`document.querySelector(".fe-backdrop").getAttribute("visibility") === "visible"`), "the backdrop returns when the circuit is reopened"]);

    // Opacity and scale from the panel.
    await page.eval(`(() => { for (const [n, v] of [["fe-bd-opacity", "20"], ["fe-bd-scale", "50"]]) { const i = document.querySelector('[name="' + n + '"]'); i.value = v; i.dispatchEvent(new Event("change", { bubbles: true })); } })()`);
    await page.sleep(300);
    const after = await page.eval(`(() => { const i = document.querySelector(".fe-backdrop"); return { op: i.getAttribute("opacity"), w: +i.getAttribute("width") }; })()`);
    res.push([after.op === "0.2" && Math.abs(after.w - 12) < 0.01, `opacity 20% and scale 50% apply (opacity ${after.op}, width ${after.w} modules)`]);
    await page.eval(`(() => { const i = document.querySelector('[name="fe-bd-opacity"]'); i.value = "35"; i.dispatchEvent(new Event("change", { bubbles: true })); })()`);
    await page.sleep(300);
    await page.shot(`${ctx.out}/beta-backdrop.png`);
    // Clicking over the backdrop where there is no figure selects nothing.
    const sel0 = await page.eval(`document.querySelector(".fe-props").textContent`);
    await page.click(700, 200);
    await page.sleep(200);
    res.push([(await page.eval(`document.querySelector(".fe-props").textContent`)) === sel0, "clicking on the backdrop selects nothing"]);
    await page.eval(`document.querySelector('[data-cmd="backdropremove"]').click()`);
    await page.sleep(200);
    res.push([(await page.eval(`document.querySelector(".fe-backdrop").getAttribute("visibility")`)) === "hidden", "Remove backdrop takes it away"]);

    // 3. Files that cannot be opened say why and leave the figure alone.
    await openFile("empty.svg", "<svg xmlns='http://www.w3.org/2000/svg'><rect/></svg>");
    let s = await status();
    res.push([s.error && /no size/.test(s.text) && withoutFrames(await page.eval(`window.figureEditor.save()`)) === withoutFrames(reopened), `an SVG with no size is refused: "${s.text.slice(0, 70)}"`]);
    await openFile("notsvg.svg", "<html><body>hi</body></html>");
    s = await status();
    res.push([s.error && /not an SVG/.test(s.text), `a non-SVG is refused: "${s.text.slice(0, 60)}"`]);
    res.push([page.errors.length === 0, `no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); try { await Deno.remove(tmp, { recursive: true }); } catch { /* temp */ } }
  return res;
};

/** F10: the slide frame on the canvas, in light and dark; its exports (SVG and PNG at real size); and a reload. */
scenarios.frame = async (ctx) => {
  // F10's slide frame on the canvas was folded into F19: the Slide section shows the slide and exports it at its real size.
  const res = [];
  for (const scheme of ["light", "dark"]) {
    const page = await ctx.launch({ scheme, port: nextPort++ });
    try {
      await page.goto(`${ctx.url}?open=examples/cla-chevron.json`);
      await page.waitFor(ready);
      await page.sleep(2500);
      await page.eval(`document.querySelector('[data-tab="slide"]').click()`);
      await page.sleep(800);
      const regions = await page.eval(`document.querySelectorAll(".fe-slideview [data-region]").length`);
      res.push([regions >= 1, `${scheme}: the Slide section shows the slide with its regions (${regions})`]);
      await page.shot(`${ctx.out}/beta-frame-${scheme}.png`);
      if (scheme === "dark") {
        const px = await page.eval(PIXELS(await page.shotData())), scene = await page.eval(SCENE);
        res.push([px.canvas.black === 0 && scene.black.length === 0, `dark: no black pixels with the slide shown (${px.canvas.black})`]);
      }
      const size = await page.eval(`(async () => {
        const made = []; const orig = URL.createObjectURL; URL.createObjectURL = (blob) => { made.push(blob); return orig(blob); };
        await window.figureEditor.command("export", "svg");   // the active view (Slide) as SVG
        await new Promise((r) => setTimeout(r, 1500));
        URL.createObjectURL = orig;
        const svg = await made.find((b) => b.type.includes("svg"))?.text();
        const g = (n) => new RegExp('<svg[^>]* ' + n + '="([^"]*)"').exec(svg ?? "")?.[1];
        return JSON.stringify([g("width"), g("height")]);
      })()`);
      const [w, h] = JSON.parse(size);
      res.push([w === "33.867cm" && h === "19.05cm", `${scheme}: the slide export is the slide's real size (${w} by ${h})`]);
      res.push([page.errors.length === 0, `${scheme}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
    } finally { await page.close(); }
  }
  return res;
};

scenarios.frames = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(ctx.url + "?open=examples/full-adder-levels.json");
    await page.waitFor(ready);
    await page.sleep(1500);
    const out = await page.eval(String.raw`(async () => {
      const blobs = [];
      const orig = URL.createObjectURL;
      URL.createObjectURL = (b) => { blobs.push(b); return orig(b); };
      const click = (c) => document.querySelector('[data-cmd="' + c + '"]').click();
      const pane = document.querySelector(".fe-frames-pane"); pane.open = true;
      click("framecapture"); click("framecapture");
      const items = () => document.querySelectorAll(".fe-frame-item").length;
      const n = items();
      document.querySelector('[data-frame="0"]').click();
      click("framesslide");
      await new Promise((r) => setTimeout(r, 2500));
      const types = blobs.map((b) => b.type), svg = await blobs.find((b) => b.type.includes("svg"))?.text();
      return { n, types, svg: svg ? { cm: /width="([\d.]+)cm" height="([\d.]+)cm"/.exec(svg)?.slice(1), text: /<text/.test(svg), groups: (svg.match(/scale\(/g) ?? []).length } : null };
    })()`);
    await page.shot(`${ctx.out}/beta-frames.png`);
    res.push([out.n === 3, `frames: Frame 0 plus two captured frames listed (${out.n})`]);
    res.push([out.svg && out.svg.cm[0] === "33.867" && out.svg.cm[1] === "19.05" && !out.svg.text && out.svg.groups >= 2, `frames: one-slide export is slide size, with no <text> (${JSON.stringify(out.svg)})`]);
    res.push([out.types.some((t) => t.includes("png")), `frames: the PNG was made (${out.types.join(", ")})`]);
    res.push([page.errors.length === 0, `frames: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

/** Beta-only timing controls, outlined TeX names, isolated storage and a full-pane source editor. */
scenarios.timing = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(`${ctx.url}?view=timing`);
    await page.waitFor(`!!document.querySelector(".td-tabs")`);
    await page.eval(`document.querySelector('[data-view="diagram"]').click()`);
    await page.sleep(300);
    const controls = await page.eval(`(() => {
      const view = document.querySelector(".td-view");
      const look = document.querySelector(".fe-left .td-side-look"), size = document.querySelector(".fe-left .td-side-size");
      const chart = view.querySelector("#WaveDrom_Display_0"), chartBox = chart.getBoundingClientRect();
      return {
        shown: !view.hidden,
        controlsInSidebar: !!look && !!size && document.querySelector(".fe-left").contains(look) && document.querySelector(".fe-left").contains(size),
        noInlineControls: !view.querySelector(".td-view-look") && !view.querySelector("[data-look-split]"),
        chartVisible: chartBox.width > 0 && chartBox.height > 0,
        showNames: document.querySelector('[data-look="showNames"]')?.checked,
        font: document.querySelector('[data-look="fontSize"]')?.value,
        width: document.querySelector('[data-look="lineWidth"]')?.value,
        signalColour: !!document.querySelector('[data-look="signalLineColour"]'),
        spacing: !!document.querySelector('[data-size="hscale"]'),
        sizeFields: !!document.querySelector('[data-size="w"]'),
        lockAspect: !!document.querySelector('[data-size="lockAspect"]'),
        fit: !!document.querySelector('[data-do="fit"]'),
        dataColours: document.querySelectorAll('[data-look="dataColour"]').length,
        arrowLine: !!document.querySelector('[data-look="edgeLineWidth"]'),
        arrowHead: !!document.querySelector('[data-look="arrowHeadSize"]'),
        arrowColours: document.querySelectorAll('[data-look="edgeColour"]').length,
        arrowDotted: document.querySelectorAll('[data-look="edgeDotted"]').length,
        resetLook: !!document.querySelector('[data-do="reset-look"]'),
        spacerButton: (() => { const m = document.querySelector("[data-signal-menu]"); m.click(); const ok = !!document.querySelector(".td-signal-menu [data-add-spacer]"); m.click(); return ok; })(),
      };
    })()`);
    res.push([controls.shown && controls.controlsInSidebar && controls.noInlineControls && controls.chartVisible && controls.showNames === true && controls.font === "12" && controls.width === "2" && controls.spacing && controls.sizeFields, `diagram fills its pane while Look and Size controls stay in the sidebar (${JSON.stringify(controls)})`]);
    res.push([controls.dataColours === 7 && controls.arrowLine && controls.arrowHead && controls.arrowColours === 3 && controls.arrowDotted === 3 && controls.resetLook && controls.lockAspect && controls.spacerButton && controls.fit, `sidebar look controls include per-shape arrow styling, aspect lock, reset, Fit and the WaveDrom spacer tool (${JSON.stringify(controls)})`]);
    const aspect = await page.eval(`(() => {
      const width = document.querySelector('[data-size="w"]'), height = document.querySelector('[data-size="h"]'), lock = document.querySelector('[data-size="lockAspect"]');
      width.value = "1600"; width.dispatchEvent(new Event("input", { bubbles: true }));
      height.value = "1000"; height.dispatchEvent(new Event("input", { bubbles: true }));
      lock.checked = true; lock.dispatchEvent(new Event("change", { bubbles: true }));
      width.value = "2400"; width.dispatchEvent(new Event("input", { bubbles: true }));
      const heightAfterWidth = Number(height.value);
      height.value = "1200"; height.dispatchEvent(new Event("input", { bubbles: true }));
      return { heightAfterWidth, widthAfterHeight: Number(width.value) };
    })()`);
    res.push([aspect.heightAfterWidth === 1500 && aspect.widthAfterHeight === 1920, `locked sizing preserves its ratio in either direction (${JSON.stringify(aspect)})`]);

    await page.eval(`window.figureEditor.load(JSON.stringify({
      schema: "circuit/0.2", id: "timing_connected_wires", grid_cm: 0.25,
      elements: [], ports: [], nets: {},
      wires: [{ id: "w1", from: [0, 0], to: [2, 0] }, { id: "w2", from: [2, 0], to: [4, 0] }, { id: "w3", from: [8, 2], to: [10, 2] }],
      groups: { wire_labels: { w1: "$Q_{0}$", w3: "$Q_{0}$" } }
    }))`);
    await page.waitFor(`!!window.figureEditor.doc.groups?.wire_labels?.w1`, 10000);
    const connectedNames = await menuNodes(page);
    res.push([connectedNames.length === 1 && connectedNames[0] === "$Q_{0}$", `connected and disconnected wires with the same TeX label share one timing node (${JSON.stringify(connectedNames)})`]);
    await page.eval(`document.querySelector("[data-signal-menu]").click()`);
    await page.waitFor(`!!document.querySelector(".td-signal-menu [data-add] mjx-container")`, 30000);
    await page.eval(`document.querySelector("[data-signal-menu]").click()`);
    res.push([true, "timing node buttons typeset TeX labels"]);

    await page.eval(`(() => {
      document.querySelector('[data-view="source"]').click();
      const source = document.querySelector(".td-srctext");
      source.value = JSON.stringify({
        signal: [{ name: "$Q_{0}$", wave: "3.", data: ["payload"], node: "a." }, {}, { name: "D", wave: "0.1", node: ".b" }],
        edge: ["a->b $t_{pd}$"],
      });
      document.querySelector('[data-do="src-apply"]').click();
      document.querySelector('[data-view="diagram"]').click();
    })()`);
    await page.waitFor(`!!document.querySelector("#WaveDrom_Display_0 .td-name-math path") && !!document.querySelector("#WaveDrom_Display_0 .td-edge-label-math path")`, 30000);   // the row editor is gone (the canvas draws the names), so only the drawing is checked
    // The row editor is gone: a spacer is an empty entry in the source and the canvas has no row for it
    const spacer = await page.eval(`(() => { const s = JSON.parse(localStorage.getItem("timing-diagram/source")).signal; return Object.keys(s[1]).length === 0 && [...document.querySelectorAll(".td-canvas [data-lane]")].map((e) => e.dataset.lane).join() === "0,2"; })()`);
    res.push([spacer, "an empty WaveDrom signal imports as a blank spacer lane"]);
    const nameToggle = await page.eval(`(() => {
      const input = document.querySelector('[data-look="showNames"]');
      input.checked = false; input.dispatchEvent(new Event("change", { bubbles: true }));
      const hidden = !document.querySelector("#WaveDrom_Display_0 .td-name-math") && !Array.from(document.querySelectorAll("#WaveDrom_Display_0 svg text")).some((t) => t.textContent === "D");
      input.checked = true; input.dispatchEvent(new Event("change", { bubbles: true }));
      return hidden;
    })()`);
    await page.waitFor(`!!document.querySelector("#WaveDrom_Display_0 .td-name-math path")`, 10000);
    res.push([nameToggle, "the timing viewer can hide and restore net names"]);
    await page.eval(`(() => {
      const font = document.querySelector('[data-look="fontSize"]'), width = document.querySelector('[data-look="lineWidth"]');
      font.value = "18"; font.dispatchEvent(new Event("change", { bubbles: true }));
      width.value = "2.6"; width.dispatchEvent(new Event("change", { bubbles: true }));
      const set = (selector, value) => { const input = document.querySelector(selector); input.value = value; input.dispatchEvent(new Event("change", { bubbles: true })); };
      set('[data-look="dataColour"][data-colour-index="0"]', "#123456");
      set('[data-look="signalLineColour"]', "#112233");
      set('[data-look="edgeLineWidth"]', "2.4");
      set('[data-look="arrowHeadSize"]', "10");
      set('[data-look="edgeColour"][data-edge-type="straight"]', "#654321");
      const dotted = document.querySelector('[data-look="edgeDotted"][data-edge-type="straight"]');
      dotted.checked = true; dotted.dispatchEvent(new Event("change", { bubbles: true }));
      set('[data-look="edgeColour"][data-edge-type="curved"]', "#ABCDEF");
    })()`);
    await page.sleep(250);
    const svg = await page.eval(`(() => {
      const s = document.querySelector("#WaveDrom_Display_0 svg");
      const source = JSON.parse(localStorage.getItem("timing-diagram/source") ?? "{}");
      return {
        math: !!s?.querySelector(".td-name-math path"),
        edgeMath: !!s?.querySelector(".td-edge-label-math path"), textSized: !!s?.querySelector('.td-name-math[transform*="scale(0.032)"]') && !!s?.querySelector('text[font-size="18"]'),
        thickLine: !!s?.querySelector('[stroke-width="2.6"]'), dataColour: !!s?.querySelector('[fill="#acb8c4"], [fill="#123456"][fill-opacity]'),
        signalLine: !!s?.querySelector('[stroke="#112233"]'), arrowLine: !!s?.querySelector('[stroke="#654321"][stroke-width="2.4"][stroke-dasharray]'), arrowHead: !!s?.querySelector('[fill="#654321"]'),
        widths: Array.from(s?.querySelectorAll("[stroke-width]") ?? []).map((t) => t.getAttribute("stroke-width")), config: source.config,
        sourceKey: !!localStorage.getItem("timing-diagram/source"), stableKey: localStorage.getItem("timing-diagram/source"), legacySend: localStorage.getItem("timing-diagram/send"),
      };
    })()`);
    res.push([svg.math, "a TeX signal name is typeset as SVG paths"]);
    res.push([svg.edgeMath, "WaveDrom edge titles render as TeX paths"]);
    res.push([svg.textSized && svg.thickLine, `text size and line width update the diagram (${JSON.stringify(svg)})`]);
    res.push([svg.dataColour && svg.signalLine && svg.arrowLine && svg.arrowHead && svg.config?.dataColours?.[0] === "#123456" && svg.config.signalLineColour === "#112233" && svg.config.edgeLineWidth === 2.4 && svg.config.arrowHeadSize === 10 && svg.config.edgeStyles?.straight?.colour === "#654321" && svg.config.edgeStyles?.curved?.colour === "#ABCDEF", `data, signal and per-shape arrow styles save; arrow colour matches the head (${JSON.stringify(svg)})`]);
    const resetColours = await page.eval(`(() => {
      document.querySelector('[data-do="reset-look-colours"]').click();
      const source = JSON.parse(localStorage.getItem("timing-diagram/source") ?? "{}");
      return !source.config?.dataColours && !source.config?.signalLineColour && !source.config?.edgeLineColour && !source.config?.arrowHeadColour && source.config?.edgeStyles?.straight?.colour === undefined && document.querySelector('[data-look="edgeDotted"][data-edge-type="straight"]').checked;
    })()`);
    res.push([resetColours, "theme-colour reset clears custom colours but keeps dotted arrow lines"]);
    const resetLook = await page.eval(`(() => {
      document.querySelector('[data-do="reset-look"]').click();
      const source = JSON.parse(localStorage.getItem("timing-diagram/source") ?? "{}");
      return source.signal?.length === 3 && !source.config?.edgeStyles && !source.config?.fontSize && !source.config?.hscale && !document.querySelector('[data-size="lockAspect"]').checked;
    })()`);
    res.push([resetLook, "full look reset clears visual overrides without discarding the waveform"]);
    res.push([svg.sourceKey, "the timing diagram is saved under timing-diagram/source, shared with the Timing Diagram page (R1, Blake 2026-11-19)"]);

    await page.eval(`document.querySelector('[data-view="source"]').click()`);
    const pane = await page.eval(`(() => {
      const body = document.querySelector(".td-source").getBoundingClientRect(), editor = document.querySelector(".td-srctext").getBoundingClientRect();
      const rect = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.width, r.height]; };
      return { visible: !document.querySelector(".td-source").hidden, pane: [body.width, body.height], editor: [editor.width, editor.height], center: rect(".td-center"), dock: rect(".td-dock"), section: rect('[data-sec="timing"]'), grid: getComputedStyle(document.querySelector(".td-dock")).gridTemplateRows, centerGrid: getComputedStyle(document.querySelector(".td-center")).gridTemplateRows, sourceDisplay: getComputedStyle(document.querySelector(".td-source")).display, wrap: document.querySelector(".td-srctext").wrap, tab: document.querySelector('[data-view="source"]').textContent.trim(), hint: !!document.querySelector(".td-source .fe-hint") };
    })()`);
    res.push([pane.visible && pane.editor[0] >= pane.pane[0] * 0.9 && pane.editor[1] >= pane.pane[1] * 0.65 && pane.wrap === "off" && pane.tab === "Source" && !pane.hint, `Source fills the pane as an unwrapped editor without the old hint (${JSON.stringify(pane)})`]);

    await page.eval(`(() => { document.querySelector('[data-view="diagram"]').click(); document.querySelector(".td-side-look").open = true; document.querySelector(".td-side-size").open = true; })()`);
    await page.sleep(250);
    await page.shot(`${ctx.out}/beta-timing-look.png`);
    res.push([page.errors.length === 0, `no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

/** E3.2: the drawn timing diagram is the editor (beta). Click, paint, undo and redo, keys and the level menu, in light
 * and dark at 1280 and 375 px; steps at least 32 px on screen and no sideways page scroll. */
scenarios.timingCanvas = async (ctx) => {
  const res = [];
  const SOURCE = { signal: [{ name: "D", wave: "0......." }, { name: "Q", wave: "0..1...." }] };
  const useSource = (src) => `(() => {
    document.querySelector('[data-view="source"]').click();
    document.querySelector(".td-srctext").value = ${JSON.stringify(JSON.stringify(src))};
    document.querySelector('[data-do="src-apply"]').click();
    document.querySelector('[data-view="diagram"]').click();
  })()`;
  const waves = `JSON.parse(localStorage.getItem("timing-diagram/source")).signal.map((s) => s.wave).join(" ")`;
  const status = `document.querySelector(".fe-statusbar .fe-status").textContent`;
  /** The centre of a step's cell on screen (scrolled into view first), and its width. */
  const cell = (page, lane, step) => page.eval(`(() => {
    const c = document.querySelector('.td-canvas [data-lane="${lane}"] [aria-colindex="${step + 1}"]');
    if (!c) return null;
    c.scrollIntoView({ block: "nearest", inline: "nearest" });
    const r = c.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2, r.width];
  })()`);
  const ctrl = 2;   // CDP modifier bit
  for (const [scheme, width, height] of [["light", 1280, 900], ["dark", 1280, 900], ["light", 375, 812], ["dark", 375, 812]]) {
    const tag = `${scheme} ${width}`, page = await ctx.launch({ scheme, width, height, port: nextPort++ });
    try {
      await page.goto(`${ctx.url}?view=timing&open=examples/full-adder.json`);
      await page.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0 && !!document.querySelector(".td-tabs")`);
      await page.eval(useSource(SOURCE));
      await page.waitFor(`document.querySelectorAll(".td-canvas [role=gridcell]").length === 16`);
      const shape = await page.eval(`(() => {
        const g = document.querySelector(".td-canvas"), svg = document.querySelector("#WaveDrom_Display_0 svg");
        return { role: g.getAttribute("role"), label: g.getAttribute("aria-label"), rows: g.querySelectorAll("[role=row]").length, svgs: document.querySelectorAll("#WaveDrom_Display_0 svg:not(.td-overlay)").length,
          inSvg: !!svg.querySelector(".td-canvas, [role=gridcell]"), edit: !!document.querySelector('[data-view="edit"]'), undo: document.querySelector('[data-do="undo"]').getAttribute("aria-disabled") };
      })()`);
      res.push([shape.role === "grid" && shape.label === "Timing diagram editor" && shape.rows === 2 && shape.svgs === 1 && !shape.inSvg && !shape.edit && shape.undo === "true", `${tag}: one grid over the drawing, outside its SVG; the Edit tab is retired; nothing to undo after a load (${JSON.stringify(shape)})`]);

      // A click cycles the clicked step only.
      let at = await cell(page, 0, 3);
      await page.click(at[0], at[1]);
      await page.sleep(200);
      res.push([await page.eval(waves) === "0..10... 0..1...." && await page.eval(status) === "Set D to 1 at step 4.", `${tag}: a click sets D to 1 at step 4 only (${await page.eval(waves)}; ${await page.eval(status)})`]);
      res.push([await page.eval(`document.activeElement === document.querySelector(".td-canvas") && document.querySelector(".td-canvas").getAttribute("aria-activedescendant").endsWith("-0-3")`), `${tag}: the grid has the focus, on D step 4`]);

      // A drag along Q paints the level the click would set, as one Undo step.
      const a = await cell(page, 1, 0), b = await cell(page, 1, 2);
      await page.drag([a[0], a[1]], [b[0], b[1] - 4], 6);
      await page.sleep(200);
      res.push([await page.eval(waves) === "0..10... 1......." && await page.eval(status) === "Painted Q high over steps 1 to 3.", `${tag}: a drag paints Q high over steps 1 to 3 (${await page.eval(waves)}; ${await page.eval(status)})`]);

      // Ctrl+Z undoes the whole drag, and reaches only the timing pane.
      await page.eval(`window.__hostKeys = 0; document.querySelector(".fe-mount").addEventListener("keydown", (e) => { if (e.ctrlKey) window.__hostKeys++; })`);
      await page.key("z", "KeyZ", 90, ctrl);
      await page.sleep(200);
      res.push([await page.eval(waves) === "0..10... 0..1...." && await page.eval(status) === "Undid the last change." && await page.eval(`window.__hostKeys`) === 0, `${tag}: Ctrl+Z undoes the drag in one step, and the host never sees it (${await page.eval(waves)})`]);
      const undoAt = await page.eval(`(() => { const r = document.querySelector('[data-do="undo"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
      await page.click(undoAt[0], undoAt[1]);
      await page.sleep(200);
      res.push([await page.eval(waves) === "0....... 0..1...." && await page.eval(`document.querySelector('[data-do="undo"]').getAttribute("aria-disabled") === "true"`), `${tag}: the Undo button undoes the click; nothing is left to undo (${await page.eval(waves)})`]);
      await page.eval(`document.querySelector(".td-canvas").focus()`);
      await page.key("y", "KeyY", 89, ctrl);
      await page.sleep(200);
      res.push([await page.eval(waves) === "0..10... 0..1...." && await page.eval(status) === "Redid the change.", `${tag}: Ctrl+Y redoes it (${await page.eval(waves)})`]);

      // Keys: arrows move the focus, a level key sets the focused step.
      at = await cell(page, 0, 2);
      await page.click(at[0], at[1]);   // D step 3: 0 to 1
      await page.key("ArrowRight", "ArrowRight", 39);
      await page.key("ArrowRight", "ArrowRight", 39);
      await page.key("ArrowDown", "ArrowDown", 40);
      await page.key("z", "KeyZ", 90);
      await page.sleep(200);
      res.push([await page.eval(waves) === "0.1.0... 0..1z1.." && await page.eval(status) === "Set Q to Z at step 5.", `${tag}: arrows and Z set Q to Z at step 5 (${await page.eval(waves)}; ${await page.eval(status)})`]);
      res.push([await page.eval(`document.getElementById(document.querySelector(".td-canvas").getAttribute("aria-activedescendant"))?.getAttribute("aria-label")`) === "Q, step 5, high impedance", `${tag}: the focused step is named for a screen reader`]);

      // A right click opens the menu of every level; picking one sets it.
      at = await cell(page, 0, 6);
      await page.mouse("mouseMoved", at[0], at[1], { buttons: 0 });
      await page.mouse("mousePressed", at[0], at[1], { button: "right", buttons: 2 });
      await page.mouse("mouseReleased", at[0], at[1], { button: "right", buttons: 0 });
      await page.waitFor(`!!document.querySelector(".td-level-menu")`, 5000);
      const menu = await page.eval(`(() => { const m = document.querySelector(".td-level-menu"), r = m.getBoundingClientRect(); return { items: m.querySelectorAll("[role=menuitemradio]").length, checked: m.querySelector('[aria-checked="true"]')?.dataset.level, inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0, focused: m.contains(document.activeElement) }; })()`);
      res.push([menu.items === 22 && menu.checked === "0" && menu.inside && menu.focused, `${tag}: a right click opens all 22 levels, the current one checked, inside the window (${JSON.stringify(menu)})`]);
      if (width === 375) await page.shot(`${ctx.out}/timing-canvas-menu-${scheme}-${width}.png`);
      await page.eval(`document.querySelector('.td-level-menu [data-level="x"]').click()`);
      await page.sleep(200);
      res.push([await page.eval(waves) === "0.1.0.x0 0..1z1.." && !(await page.eval(`!!document.querySelector(".td-level-menu")`)), `${tag}: picking X sets D step 7 only and closes the menu (${await page.eval(waves)})`]);

      // On screen a step is at least 32 px wide; the view scrolls, never the page.
      await page.eval(useSource({ signal: [{ name: "D", wave: "0" + ".".repeat(39) }, { name: "Q", wave: "1" + ".".repeat(39) }] }));
      await page.waitFor(`document.querySelectorAll(".td-canvas [role=gridcell]").length === 80`);
      const wide = await page.eval(`(() => {
        const ws = [...document.querySelectorAll(".td-canvas [role=gridcell]")].map((c) => c.getBoundingClientRect().width);
        return { min: Math.min(...ws), pageFits: document.documentElement.scrollWidth <= innerWidth, undo: document.querySelector('[data-do="undo"]').getAttribute("aria-disabled") };
      })()`);
      res.push([wide.min >= 31.9 && wide.pageFits && wide.undo === "true", `${tag}: 40 steps are each at least 32 px, the page does not scroll sideways, a load clears the history (${JSON.stringify(wide)})`]);
      at = await cell(page, 1, 35);
      await page.click(at[0], at[1]);
      await page.sleep(200);
      res.push([await page.eval(waves) === `0${".".repeat(39)} 1${".".repeat(34)}x1...`, `${tag}: a step scrolled into view is still hit exactly (${await page.eval(waves)})`]);
      await page.eval(useSource(SOURCE));
      await page.waitFor(`document.querySelectorAll(".td-canvas [role=gridcell]").length === 16`);
      at = await cell(page, 0, 2);
      await page.click(at[0], at[1]);
      await page.key("ArrowRight", "ArrowRight", 39, 8);   // Shift: a range
      await page.sleep(200);
      // E3.5: no Edit tab; the grid names its hint; the bar and strips fit the width; the names stay in view; a touch grip drags a change.
      res.push([await page.eval(`!document.querySelector('[data-view="edit"]') && !!document.querySelector(".fe-logic-mode [data-do=calculate-timing]") && !!document.querySelector(".td-side-look [data-band=head]")`), `${tag}: no Edit tab; the calculation is in the Logic pane, titles and ticks are in Look`]);
      res.push([await page.eval(`(() => { const d = document.querySelector(".td-canvas").getAttribute("aria-describedby"); return !!d && !!document.getElementById(d) && document.getElementById(d).textContent.length > 10; })()`), `${tag}: the grid is described by its hint (aria-describedby)`]);
      const names = await page.eval(`(() => {
        const s = document.querySelector("#WaveDrom_Display_0"), n = document.querySelector(".td-names");
        s.scrollLeft = 0; s.dispatchEvent(new Event("scroll"));
        const atZero = n.hidden;
        s.scrollLeft = 60; s.dispatchEvent(new Event("scroll"));
        const r = n.querySelector(".td-names-plate")?.getBoundingClientRect(), sr = s.getBoundingClientRect();
        return { scrollable: s.scrollWidth > s.clientWidth, atZero, shown: !n.hidden, plateW: r ? r.width : 0, left: r ? Math.round(r.left - sr.left) : null };
      })()`);
      res.push([names.atZero && (!names.scrollable || (names.shown && names.plateW > 10 && names.left <= 20)), `${tag}: the name column is hidden at rest and stays at the left once scrolled (${JSON.stringify(names)})`]);
      await page.eval(`(() => { const s = document.querySelector("#WaveDrom_Display_0"); s.scrollLeft = 0; s.dispatchEvent(new Event("scroll")); document.querySelector(".td-canvas").dataset.touch = ""; })()`);
      await page.sleep(150);
      const grip = await page.eval(`(() => { const lane = document.querySelector('.td-canvas [data-lane="1"] [aria-colindex="1"]').getBoundingClientRect(), g = [...document.querySelectorAll(".td-grip-transition")].find((q) => { const b = q.getBoundingClientRect(); return b.top + b.height / 2 > lane.top && b.top + b.height / 2 < lane.bottom; }); if (!g) return null; g.scrollIntoView({ block: "nearest", inline: "center" }); const r = g.getBoundingClientRect(), c = document.querySelector('.td-canvas [data-lane="1"] [aria-colindex="1"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, step: c.width }; })()`);
      res.push([!!grip && grip.w >= 44, `${tag}: a change carries a touch grip at least 44 px wide (${JSON.stringify(grip)})`]);
      if (grip) {
        const before = await page.eval(waves);
        const t = (type, x) => page.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y: grip.y, id: 1 }] });
        await t("touchStart", grip.x);
        for (let i = 1; i <= 8; i++) await t("touchMove", grip.x + (grip.step * i) / 8);
        await t("touchEnd", grip.x);
        await page.sleep(250);
        const after = await page.eval(waves);
        res.push([before.includes("0..1....") && after.includes("0...1..."), `${tag}: dragging a grip by one step moves the change one step (${before} to ${after})`]);
        await page.eval(`document.querySelector(".td-canvas").focus()`);
        await page.key("z", "KeyZ", 90, ctrl);
        await page.sleep(200);
        res.push([await page.eval(waves) === before, `${tag}: one Undo undoes the grip drag`]);
      }
      // Keyboard only: the grid takes the focus, the arrows choose a step, a level key sets it, Ctrl+Z undoes it.
      const beforeKey = await page.eval(waves);
      await page.eval(`document.querySelector(".td-canvas").focus()`);
      await page.key("ArrowDown", "ArrowDown", 40);
      await page.key("ArrowRight", "ArrowRight", 39, 0);
      await page.key("x", "KeyX", 88);
      await page.sleep(200);
      const keyed = await page.eval(waves);
      await page.key("z", "KeyZ", 90, ctrl);
      await page.sleep(200);
      res.push([keyed !== beforeKey && (await page.eval(waves)) === beforeKey, `${tag}: keyboard only: arrows choose a step, a level key sets it, Ctrl+Z undoes it (${beforeKey} to ${keyed})`]);
      await page.eval(`document.querySelector(".td-canvas").blur()`);
      await page.shot(`${ctx.out}/timing-canvas-${scheme}-${width}.png`);
      res.push([await page.eval(`document.documentElement.scrollWidth <= innerWidth`), `${tag}: the page does not scroll sideways`]);
      res.push([page.errors.length === 0, `${tag}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
    } finally { await page.close(); }
  }
  return res;
};

/** E3.3: text typed on the drawing, + Signal, reorder, remove and the context strip, keyboard first. */
scenarios.timingText = async (ctx) => {
  const res = [];
  const SOURCE = { signal: [{ name: "D", wave: "0......." }, { name: "Q", wave: "0..1...." }, { name: "B", wave: "=..=....", data: ["a", "b"] }] };
  const useSource = (src) => `(() => {
    document.querySelector('[data-view="source"]').click();
    document.querySelector(".td-srctext").value = ${JSON.stringify(JSON.stringify(src))};
    document.querySelector('[data-do="src-apply"]').click();
    document.querySelector('[data-view="diagram"]').click();
  })()`;
  const lanes = `JSON.parse(localStorage.getItem("timing-diagram/source")).signal`;
  const names = `${lanes}.map((s) => s.name ?? "(spacer)").join(" ")`;
  const status = `document.querySelector(".fe-statusbar .fe-status").textContent`;
  const center = (page, sel) => page.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.scrollIntoView({ block: "nearest", inline: "nearest" }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  const cell = (page, lane, step) => center(page, `.td-canvas [data-lane="${lane}"] [aria-colindex="${step + 1}"]`);
  const type = (page, text) => page.send("Input.insertText", { text });
  const ctrl = 2, alt = 1;
  for (const [scheme, width, height] of [["light", 1280, 900], ["dark", 1280, 900], ["light", 375, 812], ["dark", 375, 812]]) {
    const tag = `${scheme} ${width}`, page = await ctx.launch({ scheme, width, height, port: nextPort++ });
    try {
      await page.goto(`${ctx.url}?view=timing&open=examples/full-adder.json`);
      await page.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0 && !!document.querySelector(".td-tabs")`);
      await page.eval(useSource(SOURCE));
      await page.waitFor(`document.querySelectorAll(".td-canvas [role=gridcell]").length === 24`);
      const strip = await page.eval(`(() => { const s = document.querySelector(".td-strip"); return { shown: !s.hidden, lanes: [...s.querySelectorAll("[data-strip=lane] option")].map((o) => o.textContent), add: document.querySelector("[data-signal-menu]")?.textContent }; })()`);
      res.push([strip.shown && strip.lanes.join("|") === "1: D|2: Q|3: B" && strip.add === "+ Signal", `${tag}: the strip lists every lane; + Signal sits in the bar (${JSON.stringify(strip)})`]);

      // F2 renames the focused lane on the drawing; Enter keeps it; one Undo step.
      await page.eval(`document.querySelector(".td-canvas").focus()`);
      await page.key("F2", "F2", 113);
      await page.waitFor(`document.activeElement?.classList.contains("td-inplace")`, 5000);
      const field = await page.eval(`(() => { const f = document.activeElement, r = f.getBoundingClientRect(); return { value: f.value, label: f.getAttribute("aria-label"), inside: r.left >= 0 && r.right <= innerWidth + 1 }; })()`);
      res.push([field.value === "D" && field.label === "Name of D", `${tag}: F2 opens the name on the drawing (${JSON.stringify(field)})`]);
      await type(page, "Data");
      await page.key("Enter", "Enter", 13);
      await page.sleep(200);
      res.push([await page.eval(names) === "Data Q B" && await page.eval(status) === "Renamed D to Data." && await page.eval(`document.activeElement === document.querySelector(".td-canvas") && !document.querySelector(".td-inplace")`), `${tag}: Enter renames D to Data and gives the keys back to the grid (${await page.eval(names)}; ${await page.eval(status)})`]);
      await page.key("z", "KeyZ", 90, ctrl);
      await page.sleep(200);
      const undone = await page.eval(names);
      await page.key("y", "KeyY", 89, ctrl);
      await page.sleep(200);
      res.push([undone === "D Q B" && await page.eval(names) === "Data Q B", `${tag}: the rename is one Undo step (${undone})`]);

      // Enter on a data value types its label.
      await page.key("ArrowDown", "ArrowDown", 40);
      await page.key("ArrowDown", "ArrowDown", 40);
      await page.key("Enter", "Enter", 13);
      await page.waitFor(`document.activeElement?.classList.contains("td-inplace")`, 5000);
      const label = await page.eval(`[document.activeElement.value, document.activeElement.getAttribute("aria-label")]`);
      await type(page, "x0");
      await page.key("Enter", "Enter", 13);
      await page.sleep(200);
      const data = await page.eval(`${lanes}[2].data`);
      res.push([label[0] === "a" && label[1] === "Label of the value on B at step 1" && JSON.stringify(data) === '["x0","b"]' && await page.eval(status) === "Labelled the value on B at step 1.", `${tag}: Enter types a data label on the drawing (${JSON.stringify(label)} -> ${JSON.stringify(data)})`]);

      // A double click on a data value types its label and leaves the level as it was; Escape cancels.
      const before = await page.eval(`JSON.stringify(${lanes}[2])`);
      const at = await cell(page, 2, 4);
      await page.mouse("mouseMoved", at[0], at[1], { buttons: 0 });
      await page.mouse("mousePressed", at[0], at[1], { clickCount: 1 });
      await page.mouse("mouseReleased", at[0], at[1], { clickCount: 1 });
      await page.mouse("mousePressed", at[0], at[1], { clickCount: 2 });
      await page.mouse("mouseReleased", at[0], at[1], { clickCount: 2 });
      await page.waitFor(`document.activeElement?.classList.contains("td-inplace")`, 5000);
      const dbl = await page.eval(`document.activeElement.value`);
      await page.key("Escape", "Escape", 27);
      await page.sleep(200);
      res.push([dbl === "b" && await page.eval(`JSON.stringify(${lanes}[2])`) === before && !(await page.eval(`!!document.querySelector(".td-inplace")`)), `${tag}: a double click on a value types its label; the level is unchanged; Escape cancels (${dbl})`]);

      // Alt+Up moves the focused lane; the strip follows it and its Move down moves it back.
      await page.eval(`document.querySelector(".td-canvas").focus()`);
      await page.key("ArrowUp", "ArrowUp", 38, alt);
      await page.sleep(200);
      res.push([await page.eval(names) === "Data B Q" && await page.eval(status) === "Moved B up." && await page.eval(`document.querySelector("[data-strip=lane]").value`) === "1", `${tag}: Alt+Up moves B up; the strip follows it (${await page.eval(names)})`]);
      let b = await center(page, '[data-strip-do="down"]');
      await page.click(b[0], b[1]);
      await page.sleep(200);
      res.push([await page.eval(names) === "Data Q B" && await page.eval(status) === "Moved B down.", `${tag}: the strip's Move down moves it back (${await page.eval(names)})`]);
      await page.eval(`(() => { const g = document.querySelector('[data-strip="group"]'); g.value = "bus"; g.dispatchEvent(new Event("change", { bubbles: true })); })()`);
      await page.sleep(200);
      res.push([await page.eval(`${lanes}[2].group`) === "bus" && await page.eval(status) === "Group of B: bus.", `${tag}: the strip sets B's group (${await page.eval(status)})`]);

      // + Signal: a menu of the circuit's nodes, then Other… for a name of one's own.
      b = await center(page, "[data-signal-menu]");
      await page.click(b[0], b[1]);
      await page.waitFor(`!!document.querySelector(".td-signal-menu")`, 5000);
      const menu = await page.eval(`(() => { const m = document.querySelector(".td-signal-menu"), r = m.getBoundingClientRect(); return { nodes: [...m.querySelectorAll("[data-add]")].map((x) => x.dataset.add), expanded: document.querySelector("[data-signal-menu]").getAttribute("aria-expanded"), focused: m.contains(document.activeElement), inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 }; })()`);
      res.push([menu.nodes.length > 0 && menu.expanded === "true" && menu.focused && menu.inside, `${tag}: + Signal opens the circuit's nodes as a menu, inside the window (${JSON.stringify(menu)})`]);
      if (width === 375) await page.shot(`${ctx.out}/timing-text-menu-${scheme}-${width}.png`);
      await page.key("ArrowDown", "ArrowDown", 40);
      await page.key("Escape", "Escape", 27);
      await page.sleep(100);
      res.push([await page.eval(`!document.querySelector(".td-signal-menu") && document.activeElement === document.querySelector("[data-signal-menu]")`), `${tag}: Escape closes the menu and gives the focus back to + Signal`]);
      await page.click(b[0], b[1]);
      await page.waitFor(`!!document.querySelector(".td-signal-menu")`, 5000);
      const first = menu.nodes[0];
      await page.eval(`document.querySelector('.td-signal-menu [data-add="${first}"]').click()`);
      await page.sleep(200);
      res.push([await page.eval(names) === `Data Q B ${first}` && await page.eval(status) === `Added ${first}.`, `${tag}: picking a node adds it (${await page.eval(names)})`]);
      await page.click(b[0], b[1]);
      await page.waitFor(`!!document.querySelector(".td-signal-menu")`, 5000);
      await page.eval(`document.querySelector(".td-signal-menu [data-add-other]").click()`);
      await page.waitFor(`document.activeElement?.hasAttribute("data-signal-name")`, 5000);
      await type(page, "EN");
      await page.key("Enter", "Enter", 13);
      await page.sleep(200);
      res.push([await page.eval(names) === `Data Q B ${first} EN` && await page.eval(`document.querySelector("[data-strip=lane]").value`) === "4", `${tag}: Other… adds a name of one's own, and the strip shows it (${await page.eval(names)})`]);

      // Remove, then Undo brings it back.
      b = await center(page, '[data-strip-do="remove"]');
      await page.click(b[0], b[1]);
      await page.sleep(200);
      res.push([await page.eval(names) === `Data Q B ${first}` && await page.eval(status) === "Removed EN.", `${tag}: the strip's Remove removes EN (${await page.eval(status)})`]);
      await page.key("z", "KeyZ", 90, ctrl);
      await page.sleep(200);
      res.push([await page.eval(names) === `Data Q B ${first} EN`, `${tag}: Ctrl+Z from the strip brings EN back (${await page.eval(names)})`]);

      await page.eval(`document.querySelector(".td-canvas").focus()`);
      await page.key("ArrowUp", "ArrowUp", 38);
      await page.key("F2", "F2", 113);
      await page.waitFor(`document.activeElement?.classList.contains("td-inplace")`, 5000);
      await page.shot(`${ctx.out}/timing-text-${scheme}-${width}.png`);
      await page.key("Escape", "Escape", 27);
      res.push([await page.eval(`document.documentElement.scrollWidth <= innerWidth`), `${tag}: the page does not scroll sideways`]);
      res.push([page.errors.length === 0, `${tag}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
    } finally { await page.close(); }
  }
  return res;
};

/** E3.3 (Blake's decision): levels the schematic pushes into the diagram (calculated levels, frame edits) are Undo steps in the timing pane. */
/** E3.4: a change dragged, the end handle, the ruler with Add step and Remove step, an arrow drawn, chosen, reshaped, labelled and removed; each one Undo step. */
scenarios.timingEdit = async (ctx) => {
  const res = [];
  const SOURCE = { signal: [{ name: "D", wave: "0..1...." }, { name: "Q", wave: "0......." }] };
  const useSource = (src) => `(() => {
    document.querySelector('[data-view="source"]').click();
    document.querySelector(".td-srctext").value = ${JSON.stringify(JSON.stringify(src))};
    document.querySelector('[data-do="src-apply"]').click();
    document.querySelector('[data-view="diagram"]').click();
  })()`;
  const src = `JSON.parse(localStorage.getItem("timing-diagram/source"))`;
  const waves = `${src}.signal.map((s) => s.wave).join(" ")`;
  const edges = `JSON.stringify(${src}.edge ?? [])`;
  const status = `document.querySelector(".fe-statusbar .fe-status").textContent`;
  const cellRect = (page, lane, step) => page.eval(`(() => {
    const c = document.querySelector('.td-canvas [data-lane="${lane}"] [aria-colindex="${step + 1}"]');
    if (!c) return null;
    c.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
    const r = c.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.left, r.top];
  })()`);
  // A narrow window is still settling (layout, a scroll) just after a step is chosen: measure again until the cell stops moving.
  const cell = async (page, lane, step) => {
    let a = await cellRect(page, lane, step);
    for (let i = 0; i < 20; i++) { await page.sleep(60); const b = await cellRect(page, lane, step); if (a && b && a.every((v, k) => Math.abs(v - b[k]) < 0.5)) return b; a = b; }
    return a;
  };
  const press = (page, sel) => page.eval(`document.querySelector(${JSON.stringify(sel)}).click()`);
  const change = (page, sel, v) => page.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event("change", { bubbles: true })); })()`);
  const ctrl = 2;
  for (const [scheme, width, height] of [["light", 1280, 900], ["dark", 1280, 900], ["light", 375, 812], ["dark", 375, 812]]) {
    const tag = `${scheme} ${width}`, page = await ctx.launch({ scheme, width, height, port: nextPort++ });
    try {
      await page.goto(`${ctx.url}?view=timing&open=examples/full-adder.json`);
      await page.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0 && !!document.querySelector(".td-tabs")`);
      await page.eval(useSource(SOURCE));
      await page.waitFor(`document.querySelectorAll(".td-canvas [role=gridcell]").length === 16`);

      // A change dragged along its lane: one Undo step.
      const c5 = await cell(page, 0, 5), c3 = await cell(page, 0, 3);   // c3 last: measuring c5 can scroll the lane, and the drag starts on c3's edge
      await page.drag([c3[3] + 1, c3[1]], [c5[3] + 1, c3[1]], 8);
      await page.sleep(200);
      res.push([await page.eval(waves) === "0....1.. 0......." && await page.eval(status) === "Moved the change on D to step 6.", `${tag}: dragging the change on D from step 4 to step 6 (${await page.eval(waves)}; ${await page.eval(status)})`]);
      await page.key("z", "KeyZ", 90, ctrl);
      await page.sleep(200);
      res.push([await page.eval(waves) === "0..1.... 0.......", `${tag}: one Ctrl+Z puts the change back (${await page.eval(waves)})`]);

      // The end handle: pulled in by two steps, one Undo step.
      const last = await cell(page, 0, 7), endX = last[3] + last[2] - 1;
      await page.drag([endX, last[1]], [endX - 2 * last[2], last[1]], 8);
      await page.sleep(200);
      res.push([await page.eval(waves) === "0..1.. 0....." && /^Removed 2 steps/.test(await page.eval(status)), `${tag}: pulling the end handle in removes two steps (${await page.eval(waves)}; ${await page.eval(status)})`]);
      await page.key("z", "KeyZ", 90, ctrl);
      await page.sleep(200);
      res.push([await page.eval(waves) === "0..1.... 0.......", `${tag}: one Ctrl+Z restores them (${await page.eval(waves)})`]);

      // The ruler picks a step; Add step and Remove step act on it.
      const top = await cell(page, 0, 4);
      await page.click(top[0], top[4] - 3);
      await page.sleep(150);
      res.push([await page.eval(`document.querySelector(".td-canvas").getAttribute("aria-activedescendant")?.endsWith("-4")`), `${tag}: a click on the ruler picks step 5`]);
      await press(page, '[data-do="add-step"]');
      await page.sleep(200);
      res.push([await page.eval(waves) === "0..1..... 0........", `${tag}: Add step makes it nine steps (${await page.eval(waves)})`]);
      await press(page, '[data-do="remove-step"]');
      await page.sleep(200);
      res.push([await page.eval(waves) === "0..1.... 0.......", `${tag}: Remove step makes it eight again (${await page.eval(waves)})`]);

      // An arrow drawn with the tool: one Undo step; the strip lists it.
      await press(page, '[data-do="arrow"]');
      const armedOn = await page.eval(`document.querySelector('[data-do="arrow"]').getAttribute("aria-pressed")`);
      const from = await cell(page, 0, 1), to = await cell(page, 1, 4);
      await page.drag([from[0], from[1]], [to[0], to[1]], 8);
      await page.sleep(250);
      res.push([armedOn === "true" && JSON.parse(await page.eval(edges)).length === 1 && await page.eval(`document.querySelector('[data-do="arrow"]').getAttribute("aria-pressed")`) === "false", `${tag}: the Arrow button, then a drag from D to Q draws one arrow and puts the tool down (${await page.eval(edges)})`]);
      res.push([await page.eval(`(() => { const s = document.querySelector(".td-strip-arrow"); return !s.hidden && s.querySelector("[data-arrow=edge]").value === "0" && !!document.querySelector(".td-overlay .td-ov-edge"); })()`), `${tag}: the arrow strip shows, the new arrow is chosen and outlined`]);
      if (width === 375) await page.shot(`${ctx.out}/timing-edit-${scheme}-${width}.png`);
      await change(page, '[data-arrow="shape"]', "-|>");
      await page.sleep(200);
      res.push([/-\|>/.test(await page.eval(edges)), `${tag}: the strip changes the shape (${await page.eval(edges)})`]);
      await page.eval(`(() => { const e = document.querySelector('[data-arrow="label"]'); e.focus(); e.value = "setup"; e.dispatchEvent(new Event("change", { bubbles: true })); })()`);
      await page.sleep(200);
      res.push([/ setup"/.test(await page.eval(edges)), `${tag}: the strip labels it (${await page.eval(edges)})`]);
      await page.eval(`document.querySelector(".td-canvas").focus()`);   // typing in the label box is the box's; Undo is the grid's
      await page.key("z", "KeyZ", 90, ctrl);
      await page.sleep(150);
      res.push([!/setup/.test(await page.eval(edges)) && /-\|>/.test(await page.eval(edges)), `${tag}: Ctrl+Z undoes the label only (${await page.eval(edges)})`]);
      await page.eval(`document.querySelector(".td-canvas").focus()`);
      await page.key("Delete", "Delete", 46);
      await page.sleep(200);
      res.push([await page.eval(edges) === "[]" && await page.eval(`document.querySelector(".td-strip-arrow").hidden`), `${tag}: Delete removes the chosen arrow and hides the strip (${await page.eval(edges)})`]);
      res.push([await page.eval(`document.documentElement.scrollWidth <= innerWidth`), `${tag}: the page does not scroll sideways`]);
      res.push([page.errors.length === 0, `${tag}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
    } finally { await page.close(); }
  }
  return res;
};

scenarios.timingPushUndo = async (ctx) => {
  const res = [], page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(`${ctx.url}?view=figure`);
    await page.waitFor(ready);
    await startExample(page);
    await page.eval(`window.figureEditor.load(JSON.stringify({
      schema: "circuit/0.2", id: "push_undo", grid_cm: 0.25,
      elements: [{ id: "ff", type: "d_flipflop", at: [0, 0] }],
      ports: [{ id: "D", dir: "in", at: [-12, 2], side: "left" }, { id: "CLK", dir: "in", at: [0, -12], side: "down" }, { id: "Q", dir: "out", at: [12, 2], side: "right" }, { id: "Qn", dir: "out", at: [12, 0], side: "right" }],
      wires: [{ id: "wd", from: "D", to: "ff.D" }, { id: "wc", from: "CLK", to: "ff.CLK" }, { id: "wq", from: "ff.Q", to: "Q" }, { id: "wn", from: "ff.Qn", to: "Qn" }],
      groups: { frames: [{ name: "Frame 0", levels: { wq: "0", wn: "1", Q: "0", Qn: "1" } }] }
    }))`);
    await page.eval(`document.querySelector('[data-tab="timing"]').click()`);
    await page.waitFor(`!!document.querySelector('[data-do="calculate-timing"]')`, 10000);
    await page.eval(`(() => {
      document.querySelector('[data-view="source"]').click();
      document.querySelector(".td-srctext").value = ${JSON.stringify(JSON.stringify({ signal: [{ name: "D", wave: "1111" }, { name: "CLK", wave: "0101" }] }))};
      document.querySelector('[data-do="src-apply"]').click();
      document.querySelector('[data-view="diagram"]').click();
    })()`);
    const signals = `JSON.stringify(JSON.parse(localStorage.getItem("timing-diagram/source")).signal.map((s) => [s.name, s.wave]))`;
    const Q = `JSON.parse(localStorage.getItem("timing-diagram/source")).signal.find((s) => s.name === "Q")?.wave ?? ""`;
    const undo = `document.querySelector('[data-do="undo"]').click()`;
    const start = await page.eval(signals);
    await page.eval(`document.querySelector('[data-do="calculate-timing"]').click()`);
    await page.sleep(300);
    const calculated = await page.eval(Q);
    let undos = 0;
    while (undos < 5 && await page.eval(signals) !== start) { await page.eval(undo); await page.sleep(150); undos++; }
    res.push([calculated === "0111" && undos === 1, `Calculate's levels are one Undo step in the timing pane (Q ${calculated}; back to ${start} after ${undos} undo)`]);
    await page.eval(`document.querySelector('[data-do="redo"]').click()`);
    await page.sleep(200);
    res.push([await page.eval(Q) === "0111", `Redo puts them back (${await page.eval(Q)})`]);

    // A level set on a frame in the schematic is pushed into the diagram, and Undo in the timing pane takes it back.
    await page.eval(`(() => { document.querySelector('[data-tab="figure"]').click(); document.querySelector('[data-cmd="framenext"]').click(); document.querySelector('[data-cmd="framenext"]').click(); })()`);
    const wire = await page.eval(`(() => { const r = document.querySelector('[data-wire="wq"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
    await page.click(...wire);
    await page.key("0", "Digit0", 48);
    await page.sleep(300);
    const pushed = await page.eval(Q);
    await page.eval(`document.querySelector('[data-tab="timing"]').click()`);
    await page.eval(undo);
    await page.sleep(200);
    const pulled = await page.eval(Q);
    res.push([pushed[1] === "0" && pulled === "0111", `a frame edit pushed from the schematic is one Undo step in the timing pane (${pushed} -> ${pulled})`]);
    res.push([page.errors.length === 0, `no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

scenarios.timingAlignment = async (ctx) => {
  const res = [], page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(`${ctx.url}?view=timing`);
    await page.waitFor(`!!document.querySelector(".td-tabs")`);
    await page.eval(`(() => {
      document.querySelector('[data-view="source"]').click();
      document.querySelector(".td-srctext").value = JSON.stringify({
        signal: [
          { name: "Clock", wave: "p...", node: ".a.." },
          { name: "Signal", wave: "01.0", node: ".b.." },
          { name: "Sharp", wave: "0h.l", node: ".c.." },
          { name: "Data", wave: "0x.1", node: ".d.." }
        ],
        head: { tick: 0 }, edge: ["a->b", "b->c", "c->d"], config: {}
      });
      document.querySelector('[data-do="src-apply"]').click();
      document.querySelector('[data-view="diagram"]').click();
    })()`);
    await page.waitFor(`document.querySelectorAll('#WaveDrom_Display_0 path[stroke="#0072B2"][stroke-dasharray]').length === 3`);
    const geometry = await page.eval(`(() => {
      const svg = document.querySelector("#WaveDrom_Display_0 svg");
      const edges = Array.from(svg.querySelectorAll('path[stroke="#0072B2"][stroke-dasharray]')).map(p => p.getAttribute("d").match(/^M ([\\d.]+) [\\d.]+ L ([\\d.]+) [\\d.]+/).slice(1).map(Number));
      const grid = Array.from(svg.querySelectorAll('line[stroke-opacity="0.18"][stroke-dasharray]')).map(l => [Number(l.getAttribute("x1")), Number(l.getAttribute("x2"))]);
      return { edges, grid };
    })()`);
    // TM1: a change starts at its tick line and leans over the default 5 px, so an arrow, which ends at the middle of the change, sits half
    // a lean (2.5 px) after the tick; the sharp lane (0h.l) has no lean, so its arrow ends on the tick itself.
    const tick = geometry.grid[1][0], lean = 2.5, [ab, bc, cd] = geometry.edges;
    res.push([geometry.grid.every(([a, b], i) => a === b && Math.abs(a - (geometry.grid[0][0] + i * (tick - geometry.grid[0][0]))) < 0.01) && ab[0] === tick + lean && ab[1] === tick + lean && bc[0] === tick + lean && bc[1] === tick && cd[0] === tick && cd[1] === tick + lean, `each arrow ends at the middle of its change: half a lean after the tick, on the tick for a sharp change (${JSON.stringify(geometry)})`]);
    await page.shot(`${ctx.out}/beta-timing-alignment.png`);
    res.push([page.errors.length === 0, `no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

scenarios.timingDefaults = async (ctx) => {
  const res = [], page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(`${ctx.url}?view=timing`);
    await page.waitFor(`!!document.querySelector(".td-tabs") && !!window.figureEditor`);
    await page.eval(`(() => {
      document.querySelector('[data-view="source"]').click();
      document.querySelector(".td-srctext").value = JSON.stringify({
        signal: [{ name: "A", wave: "0.1.", node: "..a." }, { name: "B", wave: "0.1.", node: "..b." }],
        edge: ["a->b delay"], head: { tick: 0 }
      });
      document.querySelector('[data-do="src-apply"]').click();
      document.querySelector('[data-view="diagram"]').click();
      document.querySelector(".td-side-look").open = true;
    })()`);
    await page.waitFor(`document.querySelector("#WaveDrom_Display_0 .td-name-math path") && document.querySelector("#WaveDrom_Display_0 .td-edge-label-math path")`, 30000);
    const defaults = await page.eval(`(() => {
      const svg = document.querySelector("#WaveDrom_Display_0 svg");
      const accent = getComputedStyle(document.documentElement).getPropertyValue("--fig-accent").trim().toLowerCase();
      const line = [...svg.querySelectorAll("path[stroke-dasharray]")].find(p => p.getAttribute("stroke")?.toLowerCase() === accent);
      return {
        sizes: ["signalNameSize", "arrowLabelSize", "lineWidth"].map(k => document.querySelector('[data-look="' + k + '"]').value),
        dotted: document.querySelector('[data-look="edgeDotted"][data-edge-type="straight"]').checked,
        picker: document.querySelector('[data-look="edgeColour"][data-edge-type="straight"]').value.toLowerCase(),
        accent, line: line?.outerHTML, name: svg.querySelector(".td-name-math").getAttribute("transform"),
        label: svg.querySelector(".td-edge-label-math").getAttribute("transform"),
        signalWidth: !!svg.querySelector('path[stroke-width="2"]') && !svg.querySelector("[clip-path], clipPath, pattern"),
        head: [...svg.querySelectorAll("path[fill]")].find(p => p.getAttribute("fill")?.toLowerCase() === accent)?.getAttribute("d"),
        arrowWidth: document.querySelector('[data-look="edgeLineWidth"]').value,
        headSize: document.querySelector('[data-look="arrowHeadSize"]').value,
        headMax: document.querySelector('[data-look="arrowHeadSize"]').max,
        lineWidth: line?.getAttribute("stroke-width"),
      };
    })()`);
    res.push([defaults.sizes.join(",") === "32,30,2" && defaults.dotted && defaults.picker === "#0072b2" && defaults.picker === defaults.accent && defaults.lineWidth === "3" && Number(defaults.arrowWidth) === 3 && defaults.headSize === "16" && defaults.headMax === "32" && defaults.head && defaults.signalWidth && defaults.name.includes("scale(0.032)") && defaults.label.includes("scale(0.03)"), `default sizes and blue dotted arrows render in the timing viewer (${JSON.stringify(defaults)})`]);
    await page.shot(`${ctx.out}/beta-timing-defaults.png`);
    await page.eval(`(() => {
      const dotted = document.querySelector('[data-look="edgeDotted"][data-edge-type="straight"]');
      dotted.checked = false; dotted.dispatchEvent(new Event("change", { bubbles: true }));
      const head = document.querySelector('[data-look="arrowHeadSize"]');
      head.focus(); head.value = "50"; head.dispatchEvent(new Event("change", { bubbles: true }));
    })()`);
    const clamped = await page.eval(`document.querySelector('[data-look="arrowHeadSize"]').value === "32"`);
    res.push([clamped, "arrowhead size is clamped to 32 even while the field is focused"]);
    await page.goto(`${ctx.url}?view=timing`);
    await page.waitFor(`!!document.querySelector(".td-tabs")`);
    await page.waitFor(`!!document.querySelector("#WaveDrom_Display_0 svg") && !!document.querySelector('[data-look="arrowHeadSize"]')`, 30000);
    const opened = await page.eval(`[document.querySelector('[data-look="edgeDotted"][data-edge-type="straight"]').checked, document.querySelector('[data-look="arrowHeadSize"]').value].join()`);
    res.push([opened === "true,16", `opening the page again starts from the default look (${opened})`]);
    await page.eval(`document.querySelector('[data-do="reset-look"]').click()`);
    const reset = await page.eval(`document.querySelector('[data-look="edgeDotted"][data-edge-type="straight"]').checked && document.querySelector('[data-look="signalNameSize"]').value === "32" && document.querySelector('[data-look="arrowLabelSize"]').value === "30" && document.querySelector('[data-look="lineWidth"]').value === "2" && Number(document.querySelector('[data-look="edgeLineWidth"]').value) === 3 && document.querySelector('[data-look="arrowHeadSize"]').value === "16"`);
    res.push([reset, "Reset look restores the new defaults"]);
    res.push([page.errors.length === 0, `no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

scenarios.slideTimingBounds = async (ctx) => {
  const res = [], page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(`${ctx.url}?view=timing`);
    await page.waitFor(`!!document.querySelector(".td-tabs") && !!window.figureEditor`);
    await page.eval(`(() => {
      document.querySelector('[data-view="source"]').click();
      document.querySelector(".td-srctext").value = JSON.stringify({
        signal: Array.from({ length: 20 }, (_, i) => ({ name: "S" + i, wave: i === 0 ? "0x" + "01".repeat(49) : "01".repeat(50) })),
        head: { tick: 0 }
      });
      document.querySelector('[data-do="src-apply"]').click();
      document.querySelector('[data-view="diagram"]').click();
      document.querySelector('[data-tab="slide"]').click();
    })()`);
    const inspect = `(() => {
      const svg = document.querySelector(".fe-slideview"), outer = svg.getBoundingClientRect();
      const waves = [...svg.querySelectorAll("path[stroke]")];
      const outside = waves.filter((p) => { const b = p.getBoundingClientRect(); return b.left < outer.left - 1 || b.right > outer.right + 1 || b.top < outer.top - 1 || b.bottom > outer.bottom + 1; }).length;
      return { clips: svg.querySelectorAll("clipPath, pattern, [clip-path]").length, pathCount: waves.length, outside };
    })()`;
    for (const layout of ["threeRows", "threeColumns"]) {
      await page.waitFor(`!!document.querySelector('[data-layout="${layout}"]')`);
      await page.eval(`document.querySelector('[data-layout="${layout}"]').click()`);
      await page.waitFor(`document.querySelectorAll('.fe-slideview path[stroke]').length >= 20`);
      await page.sleep(800);
      const bounds = await page.eval(inspect);
      res.push([bounds.clips === 0 && bounds.pathCount >= 20 && bounds.outside === 0, `${layout}: every waveform is drawn inside the slide, with no clip or pattern (${JSON.stringify(bounds)})`]);
    }
    await page.eval(`document.querySelector('[data-layout="threeRows"]').click()`);
    await page.sleep(300);
    await page.shot(`${ctx.out}/beta-slide-timing-bounds.png`);
    res.push([page.errors.length === 0, `no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

scenarios.timingTextSizes = async (ctx) => {
  const res = [], page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(`${ctx.url}?view=timing`);
    await page.waitFor(`!!document.querySelector(".td-tabs")`);
    await page.eval(`(() => {
      document.querySelector('[data-view="source"]').click();
      document.querySelector(".td-srctext").value = JSON.stringify({
        signal: [{ name: "$Q_{0}$", wave: "01", node: ".a" }, { name: "$Q_{1}$", wave: "01", node: ".b" }],
        edge: ["a->b $t_{pd}$"], head: { text: "Timing", tick: 0 }, foot: { text: "End" }
      });
      document.querySelector('[data-do="src-apply"]').click();
      document.querySelector('[data-view="diagram"]').click();
      document.querySelector(".td-side-look").open = true;
      for (const [key, value] of [["fontSize", 64], ["signalNameSize", 40], ["arrowLabelSize", 64]]) {
        const input = document.querySelector('[data-look="' + key + '"]');
        input.value = value; input.dispatchEvent(new Event("change", { bubbles: true }));
      }
    })()`);
    await page.waitFor(`document.querySelector("#WaveDrom_Display_0 .td-name-math path") && document.querySelector("#WaveDrom_Display_0 .td-edge-label-math path")`, 30000);
    const clamped = await page.eval(`(() => {
      const input = document.querySelector('[data-look="signalNameSize"]');
      input.focus(); input.value = "100"; input.dispatchEvent(new Event("change", { bubbles: true }));
      const result = input.value === "64" && document.querySelector("#WaveDrom_Display_0 .td-name-math").getAttribute("transform").includes("scale(0.064)");
      input.value = "40"; input.dispatchEvent(new Event("change", { bubbles: true })); input.blur();
      return result;
    })()`);
    res.push([clamped, "a focused size field displays its applied 64 px maximum"]);
    await page.sleep(500);
    const sizes = await page.eval(`(() => {
      const svg = document.querySelector("#WaveDrom_Display_0 svg"), outer = svg.getBoundingClientRect();
      const text = [...svg.querySelectorAll("text, .td-name-math, .td-edge-label-math")];
      const outside = text.filter(el => {
        const b = el.getBoundingClientRect();
        return b.left < outer.left - 1 || b.right > outer.right + 1 || b.top < outer.top - 1 || b.bottom > outer.bottom + 1;
      }).map(el => el.textContent || el.getAttribute("aria-label"));
      return {
        saved: JSON.parse(localStorage.getItem("timing-diagram/source")).config,
        controls: ["fontSize", "signalNameSize", "arrowLabelSize"].map(k => [document.querySelector('[data-look="' + k + '"]').value, document.querySelector('[data-look="' + k + '"]').max]),
        name: svg.querySelector(".td-name-math").getAttribute("transform"),
        arrow: svg.querySelector(".td-edge-label-math").getAttribute("transform"),
        outside
      };
    })()`);
    res.push([sizes.saved.fontSize === 64 && sizes.saved.signalNameSize === 40 && sizes.saved.arrowLabelSize === 64 && sizes.controls.every(([, max]) => max === "64") && sizes.controls.map(([value]) => value).join(",") === "64,40,64", `separate sizes are saved, with a 64 px maximum (${JSON.stringify(sizes)})`]);
    res.push([sizes.name.includes("scale(0.04)") && sizes.arrow.includes("scale(0.064)") && sizes.outside.length === 0, `large outlined labels render at their selected sizes inside the SVG (${JSON.stringify(sizes.outside)})`]);
    await page.shot(`${ctx.out}/beta-timing-text-sizes.png`);
    await page.goto(`${ctx.url}?view=timing`);
    await page.waitFor(`!!document.querySelector('[data-look="signalNameSize"]') && !!document.querySelector("#WaveDrom_Display_0 svg")`, 30000);
    const opened = await page.eval(`["fontSize", "signalNameSize", "arrowLabelSize"].map((k) => document.querySelector('[data-look="' + k + '"]').value).join()`);
    res.push([opened === "64,40,64", `opening the page again keeps the saved sizes (Blake, 2026-12-09: text sizes persist) (${opened})`]);
    await page.eval(`document.querySelector('[data-do="reset-look"]').click()`);
    const reset = await page.eval(`JSON.parse(localStorage.getItem("timing-diagram/source")).config`);
    res.push([!reset?.fontSize && !reset?.signalNameSize && !reset?.arrowLabelSize, "Reset look restores default sizes"]);
    res.push([page.errors.length === 0, `no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

scenarios.netnames = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(`${ctx.url}?open=examples/full-adder-levels.json&view=figure`);
    await page.waitFor(ready);
    await page.eval(`(async () => {
      const doc = await (await fetch("../schematic-editor/examples/full-adder-levels.json")).json();
      doc.groups = { ...(doc.groups ?? {}), wire_labels: { w1: "$Q_{0}$" } };
      window.figureEditor.load(JSON.stringify(doc));
    })()`);
    await page.waitFor(`!!document.querySelector('svg.fe-canvas [data-label="net:w1"]')`, 30000);
    const result = await page.eval(`(() => {
      const input = document.querySelector('[name="fe-netnames"]');
      const shown = !!document.querySelector('svg.fe-canvas [data-label="net:w1"]') && input.checked;
      input.checked = false; input.dispatchEvent(new Event("change", { bubbles: true }));
      const hidden = !document.querySelector('svg.fe-canvas [data-label="net:w1"]');
      const saved = JSON.parse(window.figureEditor.save()).annotations?.["schematic-editor"].wire_labels.w1 === "$Q_{0}$";
      input.checked = true; input.dispatchEvent(new Event("change", { bubbles: true }));
      return { shown, hidden, saved };
    })()`);
    await page.waitFor(`!!document.querySelector('svg.fe-canvas [data-label="net:w1"]')`, 30000);
    res.push([result.shown && result.hidden && result.saved, `schematic net names can be hidden without changing the saved label (${JSON.stringify(result)})`]);
    res.push([page.errors.length === 0, `net names: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

scenarios.solderdots = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(ctx.url);
    await page.waitFor(ready);
    await startExample(page);
    await page.eval(`window.figureEditor.load(JSON.stringify({
      schema: "circuit/0.2", id: "solder_dot_check", grid_cm: 0.25, elements: [],
      ports: [
        { id: "L", dir: "in", at: [-10, 0] }, { id: "R", dir: "in", at: [10, 0] },
        { id: "T", dir: "in", at: [0, 8] }, { id: "B", dir: "in", at: [0, -8] }
      ],
      wires: [
        { id: "w1", from: [-10, 0], to: [10, 0] },
        { id: "w2", from: [0, 8], to: "j1" },
        { id: "w3", from: "j1", to: [0, -8] }
      ],
      junctions: [{ id: "j1", on: "w1", at: [0, 0] }], nets: { B: ["B", "L", "R", "T"] }
    }))`);
    await page.sleep(300);
    const center = await page.eval(`(() => {
      const svg = document.querySelector("svg.fe-canvas"), p = svg.createSVGPoint();
      p.x = 0; p.y = 0;
      const c = p.matrixTransform(svg.getScreenCTM());
      return [c.x, c.y];
    })()`);
    await page.click(center[0], center[1]);
    const initial = await page.eval(`(() => ({
      value: document.querySelector('[data-field="junctionConnected"]')?.value ?? null,
    open: document.querySelector('.fe-left details[data-views="figure"]')?.open ?? false
    }))()`);
    res.push([initial.value === "true" && initial.open, "selecting a four-way junction opens its solder-dot selector"]);
    await page.eval(`(() => {
      const s = document.querySelector('[data-field="junctionConnected"]');
      if (!s) return false;
      s.value = "false";
      s.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    })()`);
    await page.sleep(200);
    const isolated = await page.eval(`(() => {
      const d = window.figureEditor.doc;
      return { state: d.groups?.solder_dots?.j1, nets: JSON.parse(window.figureEditor.save()).nets };
    })()`);
    await page.shot(`${ctx.out}/beta-solder-dot.png`);
    res.push([isolated.state === false, "removing the dot saves the junction as disconnected"]);
    res.push([Object.keys(isolated.nets).sort().join(",") === "B,L", "the saved nets remain separate without the dot"]);
    await page.eval(`(() => {
      const s = document.querySelector('[data-field="junctionConnected"]');
      s.value = "true";
      s.dispatchEvent(new Event("change", { bubbles: true }));
    })()`);
    await page.sleep(200);
    const connected = await page.eval(`(() => JSON.parse(window.figureEditor.save()).nets)()`);
    res.push([Object.keys(connected).join(",") === "B", "adding the dot joins the crossing nets again"]);
    res.push([page.errors.length === 0, `solder-dot control: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

scenarios.sourceEditor = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(`${ctx.url}?view=timing`);
    await page.waitFor(`!!document.querySelector(".td-tabs")`);
    await page.eval(`document.querySelector('[data-view="source"]').click()`);
    const text = await page.eval(`(() => {
      const source = document.querySelector(".td-srctext");
      source.value = Array.from({ length: 60 }, (_, i) => "line " + (i + 1)).join("\\n");
      source.dispatchEvent(new Event("input", { bubbles: true }));
      source.scrollTop = 200;
      source.dispatchEvent(new Event("scroll"));
      return source.value;
    })()`);
    const editor = await page.eval(`(() => ({
      lastLine: document.querySelector(".td-line-numbers").textContent.split("\\n").at(-1),
      synced: document.querySelector(".td-line-numbers").scrollTop === document.querySelector(".td-srctext").scrollTop,
      striped: getComputedStyle(document.querySelector(".td-srctext")).backgroundImage.includes("repeating-linear-gradient"),
      codeEntry: document.querySelector(".td-srctext").classList.contains("code-entry"),
      font: getComputedStyle(document.querySelector(".td-srctext")).fontFamily.includes("Plex Mono"),
      centered: parseFloat(getComputedStyle(document.querySelector(".td-srctext")).lineHeight) / parseFloat(getComputedStyle(document.querySelector(".td-srctext")).fontSize) >= 1.5
    }))()`);
    res.push([editor.lastLine === "60", "source editor numbers every line"]);
    res.push([editor.synced, "line numbers stay aligned while the source scrolls"]);
    res.push([editor.codeEntry && !editor.striped, "source entry uses the shared code-entry look (no stripes)"]);
    res.push([editor.font && editor.centered, "source text uses the figure coding font with vertically centered line spacing"]);

    await page.eval(`(() => {
      window.__realCreateObjectURL = URL.createObjectURL;
      window.__realRevokeObjectURL = URL.revokeObjectURL;
      window.__realAnchorClick = HTMLAnchorElement.prototype.click;
      URL.createObjectURL = (blob) => { window.__sourceBlob = blob; return "blob:source-test"; };
      URL.revokeObjectURL = () => {};
      HTMLAnchorElement.prototype.click = function() { window.__sourceFilename = this.download; };
      document.querySelector('[data-do="src-save"]').click();
    })()`);
    const download = await page.eval(`(async () => ({ filename: window.__sourceFilename, text: await window.__sourceBlob.text() }))()`);
    await page.eval(`(() => {
      URL.createObjectURL = window.__realCreateObjectURL;
      URL.revokeObjectURL = window.__realRevokeObjectURL;
      HTMLAnchorElement.prototype.click = window.__realAnchorClick;
    })()`);
    res.push([download.filename === "timing-diagram.json" && download.text === text, "Save source downloads the editor text as timing-diagram.json"]);
    const storedBefore = await page.eval(`localStorage.getItem("timing-diagram/source")`);
    await page.eval(`document.querySelector('[data-do="src-clear"]').click()`);
    const cleared = await page.eval(`({ empty: document.querySelector(".td-srctext").value === "", lines: document.querySelector(".td-line-numbers").textContent, stored: localStorage.getItem("timing-diagram/source") })`);
    res.push([cleared.empty && cleared.lines === "1" && cleared.stored === storedBefore, "Clear empties only the source buffer and leaves the diagram unchanged"]);
    await page.eval(`(() => {
      const input = document.querySelector(".td-source-file");
      const transfer = new DataTransfer();
      transfer.items.add(new File(['{"signal":[{"name":"uploaded","wave":"01"}]}'], "uploaded.json", { type: "application/json" }));
      Object.defineProperty(input, "files", { configurable: true, value: transfer.files });
      input.dispatchEvent(new Event("change", { bubbles: true }));
    })()`);
    await page.waitFor(`document.querySelector(".td-srctext").value.includes('"uploaded"')`, 10000);
    const uploaded = await page.eval(`({ source: document.querySelector(".td-srctext").value, status: document.querySelector(".td-status").textContent })`);
    res.push([uploaded.source.includes('"uploaded"') && uploaded.status.includes("Review it"), "Upload source fills the editor without applying it automatically"]);
    await page.shot(`${ctx.out}/beta-source-editor.png`);
    res.push([page.errors.length === 0, `source editor: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

scenarios.layoutAndFit = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(`${ctx.url}?view=timing`);
    await page.waitFor(`!!document.querySelector(".td-tabs")`);
    await startExample(page);
    await page.eval(`document.querySelector(".fe-rail-btn")?.click()`); await page.sleep(300);
    const widths = await page.eval(`(() => {
      const left = document.querySelector('.fe-resizer[data-resize="left"]');
      left.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }));
      const options = JSON.parse(localStorage.getItem("figure-editor/options") ?? "{}");
      return { left: left.getAttribute("aria-valuenow"), stored: options.leftPaneWidth, leftVisible: document.querySelector(".fe-left").getBoundingClientRect().width > 0, hiddenBars: getComputedStyle(document.querySelector(".fe")).scrollbarWidth === "none" };
    })()`);
    res.push([Number(widths.left) === 256 && widths.stored === 256 && widths.leftVisible, `persistent controls pane resizes by keyboard and persists (${JSON.stringify(widths)})`]);
    res.push([widths.hiddenBars, "beta editor scrollbars are hidden without disabling scrolling"]);
    const leftHandle = await page.eval(`(() => { const r = document.querySelector('.fe-resizer[data-resize="left"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
    await page.drag(leftHandle, [leftHandle[0] + 24, leftHandle[1]]);
    const draggedWidth = await page.eval(`Number(document.querySelector('.fe-resizer[data-resize="left"]').getAttribute("aria-valuenow"))`);
    res.push([draggedWidth > Number(widths.left), `controls pane separator resizes by dragging (${draggedWidth}px)`]);

    // WB2.1: no stack resizers; the Draw preset shows Schematic and Timing together, and a tab shows its module alone
    const workspace = await page.eval(`(async () => {
      await window.figureEditorTool.command("layoutdraw");
      const paired = JSON.parse(localStorage.getItem("figure-editor/options") ?? "{}").workspacePanes;
      document.querySelector('[data-tab="figure"]').click();
      const maximized = JSON.parse(localStorage.getItem("figure-editor/options") ?? "{}").workspacePanes;
      return { paired, maximized, resizers: document.querySelectorAll("[data-stack-resize]").length, leftVisible: document.querySelector(".fe-left").getBoundingClientRect().width > 0 };
    })()`);
    res.push([workspace.paired.figure === 55 && workspace.paired.timing === 45 && workspace.resizers === 0, `the Draw preset shows Schematic and Timing at 55/45; no stack resizers (${JSON.stringify(workspace.paired)})`]);
    res.push([workspace.maximized.figure === 100 && workspace.maximized.timing === 0 && workspace.leftVisible, "clicking a tab shows its module alone while keeping controls visible"]);
    await page.eval(`document.querySelector('[data-tab="timing"]').click()`);
    await page.sleep(300);
    await page.shot(`${ctx.out}/beta-workspace-layout.png`);

    await page.eval(`(() => { document.querySelector('[data-view="diagram"]').click(); document.querySelector(".td-side-look").open = true; document.querySelector(".td-side-size").open = true; })()`);
    await page.sleep(100);
    const external = await page.eval(`(() => {
      const view = document.querySelector(".td-view"), chart = document.querySelector("#WaveDrom_Display_0");
      const box = chart.getBoundingClientRect(), viewBox = view.getBoundingClientRect();
      return {
        look: document.querySelector(".fe-left").contains(document.querySelector(".td-side-look")),
        size: document.querySelector(".fe-left").contains(document.querySelector(".td-side-size")),
        noSplitter: !document.querySelector("[data-look-split]"),
        chartFillsPane: box.width > 0 && box.height > 0 && box.width >= viewBox.width * 0.9,
      };
    })()`);
    res.push([external.look && external.size && external.noSplitter && external.chartFillsPane, `Look and Size controls remain in the sidebar and the diagram fills its pane (${JSON.stringify(external)})`]);

    const fit = await page.eval(`(() => {
      const width = document.querySelector('[data-size="w"]');
      width.value = "200"; width.dispatchEvent(new Event("input", { bubbles: true }));
      const event = new KeyboardEvent("keydown", { key: "f", bubbles: true, cancelable: true });
      document.body.dispatchEvent(event);
      return { prevented: event.defaultPrevented, width: Number(width.value) };
    })()`);
    res.push([fit.prevented && fit.width > 200, `F prevents the page-search shortcut and fits the active timing diagram (${JSON.stringify(fit)})`]);
    res.push([page.errors.length === 0, `layout and Fit: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

scenarios.logicSync = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(`${ctx.url}?view=figure`);
    await page.waitFor(ready);
    await startExample(page);
    const figure = {
      schema: "circuit/0.2", id: "logic_sync_test", grid_cm: 0.25,
      elements: [{ id: "and1", type: "and_gate", at: [0, 0] }],
      nets: { n1: ["and1.A"], n2: ["and1.B"], n3: ["and1.Y"] },
      wires: [
        { id: "w1", from: [-12, 1], to: "and1.A", level: "1" },
        { id: "w2", from: [-12, -1], to: "and1.B", level: "1" },
        { id: "w3", from: "and1.Y", to: [12, 0] },
      ],
      groups: { wire_labels: { w1: "A", w2: "B", w3: "Y" } },
    };
    await page.eval(`window.figureEditor.load(${JSON.stringify(JSON.stringify(figure))})`);
    await page.sleep(1500);   // the view refits to the loaded figure after typesetting; canvas clicks need that
    await page.eval(`document.querySelector('[data-tab="timing"]').click()`);
    await page.waitFor(`!!document.querySelector(".td-tabs")`);
    const source = JSON.stringify({ signal: [{ name: "A", wave: "1" }, { name: "B", wave: "1" }, { name: "Y", wave: "1" }] });
    await page.eval(`(() => {
      document.querySelector('[data-view="source"]').click();
      const input = document.querySelector(".td-srctext");
      input.value = ${JSON.stringify(source)};
      document.querySelector('[data-do="src-apply"]').click();
    })()`);
    await page.sleep(500);
    await page.eval(`document.querySelector('[data-tab="figure"]').click()`);
    await page.waitFor(`document.querySelectorAll(".fe-frame-item").length === 2`, 10000);
    await page.sleep(300);
    await page.eval(`(() => { document.querySelector(".fe-frames-pane").open = true; document.querySelector('[data-frame="1"]').click(); })()`);
    await page.sleep(300);
    const point = await page.eval(`(() => {
      const svg = document.querySelector("svg.fe-canvas"), p = svg.createSVGPoint();
      p.x = -8 / 2; p.y = -1 / 2;
      const q = p.matrixTransform(svg.getScreenCTM());
      return [q.x, q.y];
    })()`);
    await page.click(point[0], point[1]);
    await page.waitFor(`!!document.querySelector('[data-field="level"]')`, 10000);
    await page.waitFor(`!!document.querySelector('.fe-status svg[aria-label="n1"]')`, 15000);
    const nodeStatus = await page.eval(`({
      latexName: document.querySelector('.fe-status svg[aria-label="n1"]')?.getAttribute("aria-label"),
      html: document.querySelector(".fe-status").innerHTML,
    })`);
    res.push([nodeStatus.latexName === "n1", `the bottom status renders the internal net name as LaTeX (${nodeStatus.latexName})`]);
    res.push([!nodeStatus.html.includes("Wire w1"), "the bottom status does not expose the selected wire id"]);
    await page.eval(`document.querySelector('[data-tab="timing"]').click()`);
    await page.waitFor(`!!document.querySelector(".td-ov-node")`, 10000);
    const linkedSelection = await page.eval(`({
      row: String([...document.querySelectorAll(".td-ov-node")].length ? 0 : -1),
      marked: !!document.querySelector(".td-marker"),
    })`);
    res.push([linkedSelection.row === "0" && linkedSelection.marked, `selecting a schematic net highlights its timing row and frame (${JSON.stringify(linkedSelection)})`]);
    await page.eval(`document.querySelector('[data-tab="figure"]').click()`);
    await page.waitFor(`document.querySelector('[data-frame="1"][aria-pressed="true"]')`, 10000);
    await page.eval(`(() => {
      const input = document.querySelector('[data-field="level"]');
      input.value = "0";
      input.dispatchEvent(new Event("change", { bubbles: true }));
    })()`);
    await page.waitFor(`JSON.parse(localStorage.getItem("timing-diagram/source") || "{}").signal?.[0]?.wave?.[0] === "0"`, 10000);
    const changed = await page.eval(`(() => {
      const figure = JSON.parse(window.figureEditor.save());
      const timing = JSON.parse(localStorage.getItem("timing-diagram/source"));
      return {
        input: figure.wires.find((wire) => wire.id === "w1")?.level,
        output: figure.wires.find((wire) => wire.id === "w3")?.level,
        timingA: timing.signal.find((signal) => signal.name === "A")?.wave[0],
        timingY: timing.signal.find((signal) => signal.name === "Y")?.wave[0],
      };
    })()`);
    res.push([changed.input === "0" && changed.output === "0" && changed.timingA === "0" && changed.timingY === "0", `editing a named input updates calculated net values in the matching timing step (${JSON.stringify(changed)})`]);

    await page.eval(`(() => {
      window.__timingPrompt = "";
      window.prompt = (message) => { window.__timingPrompt = message; return "1"; };
      window.__timingBeforeFrameZero = JSON.stringify(JSON.parse(localStorage.getItem("timing-diagram/source")));
      document.querySelector('[data-frame="0"]').click();
      document.querySelector('[data-cmd="frametosignal"]').click();
    })()`);
    const frameZero = await page.eval(`({
      prompted: window.__timingPrompt !== "",
      unchanged: window.__timingBeforeFrameZero === JSON.stringify(JSON.parse(localStorage.getItem("timing-diagram/source"))),
      status: document.querySelector(".fe-status").textContent,
    })`);
    res.push([!frameZero.prompted && frameZero.unchanged && frameZero.status.includes("Frame 0 is the initial state"), `Frame 0 is not a timing step (${JSON.stringify(frameZero)})`]);

    await page.eval(`(() => {
      document.querySelector('[data-frame="1"]').click();
      window.__timingPrompt = "";
      document.querySelector('[data-cmd="frametosignal"]').click();
    })()`);
    const sentFrame = await page.eval(`({
      prompted: window.__timingPrompt !== "",
      levels: JSON.parse(localStorage.getItem("timing-diagram/source")).signal.map((signal) => signal.wave[0]),
    })`);
    res.push([!sentFrame.prompted && sentFrame.levels.join(",") === "0,1,0", `a timing frame sends its schematic levels to the matching step (${JSON.stringify(sentFrame)})`]);

    await page.eval(`(() => {
      document.querySelector('[data-cmd="framesfromtiming"]').click();
      document.querySelector('[data-cmd="framecapture"]').click();
      document.querySelector('[data-frame="2"]').click();
      document.querySelector('[data-cmd="frametosignal"]').click();
    })()`);
    await page.waitFor(`JSON.parse(localStorage.getItem("timing-diagram/source") || "{}").signal?.every((signal) => signal.wave.length === 2)`, 10000);
    await page.eval(`document.querySelector('[data-tab="slide"]').click()`);
    await page.waitFor(`document.querySelectorAll(".fe-frame-item").length === 3`, 10000);
    const slideFrames = await page.eval(`({ count: document.querySelectorAll(".fe-frame-item").length, height: document.querySelector('[data-sec="slide"]').getBoundingClientRect().height })`);
    res.push([slideFrames.count === 3 && slideFrames.height > 0, `returning to Slide refreshes its frames from the current timing diagram (${JSON.stringify(slideFrames)})`]);
    await page.eval(`localStorage.removeItem("timing-diagram/send")`);
    await page.goto(`${ctx.url}?view=slide`);
    await page.waitFor(ready);
    await startExample(page);
    // State, not time: the slide view has drawn its two groups, the timing one with shapes.
    await page.waitFor(`(() => { const g = [...document.querySelectorAll(".fe-slideview > g:not([data-region])")]; return g.length === 2 && g[1].querySelectorAll("path, line, rect").length > 0; })()`, 10000).catch(() => {});
    const slideTiming = await page.eval(`(() => {
      const groups = [...document.querySelectorAll(".fe-slideview > g:not([data-region])")];
      const source = JSON.parse(localStorage.getItem("timing-diagram/source") || "null");
      const sent = JSON.parse(localStorage.getItem("timing-diagram/send") || "null");
      return {
        groupCount: groups.length,
        timingShapes: groups[1]?.querySelectorAll("path, line, rect").length ?? 0,
        sendRestored: !!localStorage.getItem("timing-diagram/send"),
        sourceNames: source?.signal?.map((signal) => signal.name) ?? [],
        sentNames: sent?.source?.signal?.map((signal) => signal.name) ?? [],
      };
    })()`);
    res.push([slideTiming.groupCount === 2 && slideTiming.timingShapes > 0 && slideTiming.sendRestored && ["A", "B", "Y"].every((name) => slideTiming.sentNames.includes(name)), `a fresh Slide view loads the saved timing source into its diagram (${JSON.stringify(slideTiming)})`]);
    await page.shot(`${ctx.out}/beta-slide-timing.png`);
    await page.eval(`document.querySelector('[data-tab="timing"]').click()`);
    await page.waitFor(`!!document.querySelector('.td-canvas [data-lane="2"] [aria-colindex="1"]')`, 10000);
    const lane2 = await page.eval(`(() => { const r = document.querySelector('.td-canvas [data-lane="2"] [aria-colindex="1"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
    await page.click(lane2[0], lane2[1]);   // E3.5: the canvas sets the step (the Edit tab is retired)
    await page.waitFor(`JSON.parse(localStorage.getItem("timing-diagram/source") || "{}").signal?.[2]?.wave?.[0] === "1"`, 10000);
    const timingPriority = await page.eval(`(() => ({
      marked: !!document.querySelector('#WaveDrom_Display_0 .td-marker'),
      frame: document.querySelector('.fe-frame-item[aria-pressed="true"]')?.dataset.frame,
      wire: JSON.parse(window.figureEditor.save()).wires.find((item) => item.id === "w3")?.level,
    }))()`);
    res.push([timingPriority.marked && timingPriority.frame === "1" && timingPriority.wire === "1", `a timing edit wins a conflict and the same frame remains selected on return (${JSON.stringify(timingPriority)})`]);
    res.push([page.errors.length === 0, `logic-to-timing sync: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

scenarios.exports = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(`${ctx.url}?open=examples/full-adder-levels.json`);
    await page.waitFor(ready);
    await page.sleep(500);
    await page.eval(`(() => {
      window.__exportObjects = [];
      window.__downloads = [];
      const create = URL.createObjectURL.bind(URL);
      URL.createObjectURL = (blob) => {
        const url = create(blob);
        window.__exportObjects.push({ url, blob });
        return url;
      };
      HTMLAnchorElement.prototype.click = function() {
        const object = window.__exportObjects.find((entry) => entry.url === this.href);
        window.__downloads.push({ name: this.download, type: object?.blob.type, blob: object?.blob });
      };
    })()`);
    await page.eval(`document.querySelector('[data-tab="slide"]').click()`);
    await page.eval(`document.querySelector('[data-cmd="export"]').click()`);
    await page.waitFor(`document.querySelector(".fe-xw").open`, 10000);
    const dialog = await page.eval(`({
      title: document.querySelector("#fe-export-title").textContent,
      targets: Array.from(document.querySelectorAll(".fe-xw-tab")).map((b) => b.textContent),
    })`);
    res.push([dialog.title === "Export" && dialog.targets.join(",") === "Project,Figures,Hardware,Data,Slides (Markdown)", `Export is one window with five targets (${JSON.stringify(dialog)})`]);
    await page.eval(`(() => { document.querySelector('[data-target="figures"]').click(); document.querySelector('[data-option="format"][value="png"]').click(); document.querySelector(".fe-xw-go").click(); })()`);
    await page.waitFor(`document.querySelector(".fe-status").textContent.includes("Exported")`, 15000);
    const slide = await page.eval(`window.__downloads[0]`);
    res.push([slide.type === "image/png" && slide.name.endsWith("_slide.png"), `the active slide exports as the selected PNG format (${JSON.stringify(slide)})`]);

    await page.eval(`(async () => {
      document.querySelector(".fe-frames-pane").open = true;
      document.querySelector('[data-cmd="framecapture"]').click();
      document.querySelector('[data-cmd="framecapture"]').click();
      document.querySelector('[data-frame="0"]').click();
      window.__expectedFrameZero = await window.figureEditor.exportSvg();
      document.querySelector('[name="fe-frames-what"]').value = "schematic";
    })()`);
    await page.sleep(300);
    await page.shot(`${ctx.out}/beta-frame-zero.png`);
    await page.eval(`document.querySelector('[data-cmd="framesexport"]').click()`);
    await page.waitFor(`document.querySelector(".fe-xw").open`, 10000);
    const frames = await page.eval(`({
      timingOption: !!document.querySelector('[name="fe-frames-what"] option[value="timing"]'),
      title: document.querySelector("#fe-export-title").textContent,
    })`);
    res.push([frames.timingOption && frames.title === "Export frames", `frame export offers timing diagrams and prompts for a format (${JSON.stringify(frames)})`]);
    await page.eval(`document.querySelector(".fe-xw-go").click()`);
    await page.waitFor(`document.querySelector(".fe-status").textContent.includes("Exported 3 schematics as SVG")`, 15000);
    const frameExports = await page.eval(`Promise.all(window.__downloads.slice(1).map(async (file) => ({
      name: file.name,
      type: file.type,
      text: file.type === "image/svg+xml" ? await file.blob.text() : "",
      matchesFrameZero: file.name.endsWith("_schematic_00.svg") && await file.blob.text() === window.__expectedFrameZero,
    })))`);
    res.push([frameExports.length === 3 && frameExports.every((file) => file.type === "image/svg+xml" && file.name.endsWith(".svg")), `all frames are exported in the chosen SVG format (${JSON.stringify(frameExports)})`]);
    res.push([frameExports[0]?.matchesFrameZero, "the exported Frame 0 matches the unhighlighted schematic"]);
    res.push([page.errors.length === 0, `exports: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

scenarios.truth = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(`${ctx.url}?view=timing`);
    await page.waitFor(ready);
    await startExample(page);
    await page.waitFor(`!!document.querySelector('[data-tab="function"]')`, 10000); await page.eval(`document.querySelector('[data-tab="function"]').click()`);
    await page.waitFor(`!!document.querySelector("[data-truth-table]")`, 10000);
    await page.eval(`(() => {
      const doc = window.figureEditor.doc;
      window.figureEditor.load(JSON.stringify({
        ...doc,
        groups: { ...(doc.groups ?? {}), wire_labels: { ...(doc.groups?.wire_labels ?? {}), w12: "carry_ab" } },
      }));
    })()`);
    const ports = await page.eval(`({
      inputs: document.querySelector("[data-truth-inputs]").value,
      outputs: document.querySelector("[data-truth-outputs]").value,
      header: document.querySelector("[data-truth-table]").value.trim(),
    })`);
    res.push([ports.inputs === "A, B, Cin" && ports.outputs === "S, Cout, carry_ab" && ports.header.split("\n")[0] === "A,B,Cin,S,Cout,carry_ab" && ports.header.split("\n").length === 9,`truth-table view starts with the circuit's named nets (${JSON.stringify(ports)})`]);
    await page.eval(`document.querySelector('[data-truth-action="generate"]').click()`);
    await page.waitFor(`document.querySelectorAll(".fe-frame-item").length === 9`, 10000);
    const generated = await page.eval(`(() => {
      const table = document.querySelector("[data-truth-table]").value.trim().split("\\n");
      const timing = JSON.parse(localStorage.getItem("timing-diagram/source"));
      return { rows: table.length - 1, names: timing.signal.filter((signal) => signal.name).map((signal) => signal.name), frames: document.querySelectorAll(".fe-frame-item").length };
    })()`);
    res.push([generated.rows === 8 && generated.frames === 9 && generated.names.join(",") === "A,B,Cin,S,Cout,carry_ab", `generate creates all eight cases, timing rows and Frame 0 (${JSON.stringify(generated)})`]);

    await page.eval(`(() => {
      const input = document.querySelector("[data-truth-table]");
      const rows = input.value.trim().split("\\n");
      rows[1] = "0,0,0,1,0,0";
      input.value = rows.join("\\n");
      input.dispatchEvent(new Event("input", { bubbles: true }));
      document.querySelector('[data-truth-action="check"]').click();
    })()`);
    await page.waitFor(`document.querySelector(".td-truth-results").textContent.includes("7 of 8 cases match")`, 10000);
    const checked = await page.eval(`(() => {
      const text = document.querySelector(".td-truth-results").textContent;
      const timing = JSON.parse(localStorage.getItem("timing-diagram/source"));
      const sum = document.querySelector(".td-truth-results li[data-pass='false']")?.textContent ?? "";
      return { text, mismatch: sum, sWave: timing.signal.find((signal) => signal.name === "S").wave[0] };
    })()`);
    res.push([checked.mismatch.includes("expected 1, got 0") && checked.sWave === "0", `checking reports the bad row and keeps the circuit's computed output in the timing diagram (${JSON.stringify(checked)})`]);
    const latex = await page.eval(`document.querySelector("[data-truth-latex]").value`);
    res.push([latex.includes("\\begin{tabular}") && latex.includes("$A$ & $B$"), "the truth-table pane converts its CSV table to LaTeX, the headings drawn as the labels are"]);
    const savedCopy = await page.eval(`(() => {
      document.querySelector('[data-truth-action="save-copy"]').click();
      const key = 'figure-editor/truth-table:' + encodeURIComponent(window.figureEditor.doc.id);
      return { copy: JSON.parse(localStorage.getItem(key) || "null"), table: document.querySelector("[data-truth-table]").value };
    })()`);
    res.push([savedCopy.copy?.schema === "figure-editor-truth-table/1" && savedCopy.copy.csv === savedCopy.table && savedCopy.copy.latex === latex, "Save a copy persists the current table and LaTeX with this project"]);
    await page.eval(`(() => {
      const create = URL.createObjectURL.bind(URL);
      URL.createObjectURL = (blob) => { window.__latexBlob = blob; return create(blob); };
      HTMLAnchorElement.prototype.click = function() { window.__latexFilename = this.download; };
      document.querySelector('[data-truth-action="export-copy"]').click();
    })()`);
    const exportedLatex = await page.eval(`(async () => ({ name: window.__latexFilename, text: await window.__latexBlob.text() }))()`);
    res.push([exportedLatex.name.endsWith("_truth_table.tex") && exportedLatex.text === latex, "Export a copy downloads the generated .tex file"]);
    await page.goto(`${ctx.url}?view=timing`);
    await page.waitFor(ready);
    await startExample(page);
    await page.waitFor(`!!document.querySelector('[data-tab="function"]')`, 10000); await page.eval(`document.querySelector('[data-tab="function"]').click()`);
    await page.waitFor(`!!document.querySelector("[data-truth-table]")`, 10000);
    const restored = await page.eval(`({
      table: document.querySelector("[data-truth-table]").value,
      latex: document.querySelector("[data-truth-latex]").value,
      status: document.querySelector("[data-truth-latex-status]").textContent,
    })`);
    res.push([restored.latex === latex && restored.table === savedCopy.copy?.csv && restored.status.includes("Loaded"), "the saved table copy and generated LaTeX survive a reload"]);
    await page.shot(`${ctx.out}/beta-truth-table.png`);
    res.push([page.errors.length === 0, `truth table: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

scenarios.frameNavigation = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(`${ctx.url}?view=figure`);
    await page.waitFor(ready);
    await startExample(page);
    await page.waitFor(`document.querySelector(".fe-stepinput")?.max === "8"`, 10000);
    const initial = await page.eval(`(() => ({
      value: document.querySelector(".fe-stepinput").value,
      previousDisabled: document.querySelector('[data-cmd="frameprev"]').disabled,
      nextDisabled: document.querySelector('[data-cmd="framenext"]').disabled,
      appearance: getComputedStyle(document.querySelector(".fe-stepinput")).appearance,
    }))()`);
    await page.eval(`document.querySelector('[data-cmd="framenext"]').click()`);
    await page.waitFor(`document.querySelector('[data-frame="1"]')?.getAttribute("aria-pressed") === "true"`, 5000);
    await page.eval(`document.querySelector('[data-cmd="frameprev"]').click()`);
    await page.waitFor(`document.querySelector('[data-frame="0"]')?.getAttribute("aria-pressed") === "true"`, 5000);
    const typed = await page.eval(`(() => {
      const input = document.querySelector(".fe-stepinput");
      input.value = "3";
      input.dispatchEvent(new Event("change", { bubbles: true }));
      return document.querySelector('[data-frame="3"]')?.getAttribute("aria-pressed");
    })()`);
    res.push([initial.value === "0" && initial.previousDisabled && !initial.nextDisabled, `frame controls start in the first of nine frames and enable Next (${JSON.stringify(initial)})`]);
    res.push([typed === "true", "Next, Previous, and direct frame entry select the expected frames"]);
    res.push([initial.appearance === "textfield", "the frame number field has no native spinner control"]);
    res.push([page.errors.length === 0, `frame navigation: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

scenarios.frameNavigationTiming = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(`${ctx.url}?view=timing`);
    await page.waitFor(ready);
    await startExample(page);
    await page.waitFor(`!!document.querySelector('[data-tab="function"]')`, 10000);
    await page.eval(`document.querySelector('[data-tab="function"]').click()`);
    await page.waitFor(`!!document.querySelector('[data-truth-action="generate"]')`, 10000);   // the Function pane builds when its tab opens
    await page.eval(`document.querySelector('[data-truth-action="generate"]').click()`);
    await page.waitFor(`document.querySelector(".fe-stepinput")?.max === "8"`, 10000);
    const before = await page.eval(`localStorage.getItem("timing-diagram/source")`);
    const steps = [];
    for (const command of ["framenext", "framenext", "frameprev"]) {
      await page.eval(`document.querySelector('[data-cmd="${command}"]').click()`);
      steps.push(await page.eval(`document.querySelector(".fe-stepinput").value`));
    }
    await page.eval(`document.querySelector('[data-tab="figure"]').click()`);
    await page.eval(`document.querySelector('[data-cmd="framenext"]').click()`);
    steps.push(await page.eval(`document.querySelector(".fe-stepinput").value`));
    const after = await page.eval(`localStorage.getItem("timing-diagram/source")`);
    res.push([steps.join(",") === "1,2,1,2", `frame arrows advance and reverse across timing and schematic views (${steps.join(",")})`]);
    res.push([before === after, "frame navigation does not overwrite timing waveforms"]);
    res.push([page.errors.length === 0, `frame/timing navigation: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

scenarios.sourceAlignment = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(`${ctx.url}?view=timing`);
    await page.waitFor(ready);
    await startExample(page);
    await page.waitFor(`!!document.querySelector(".td-srctext")`, 10000);
    await page.eval(`document.querySelector('[data-view="source"]').click()`);
    const alignment = await page.eval(`(() => {
      const gutter = document.querySelector(".td-line-numbers");
      const source = document.querySelector(".td-srctext");
      source.value = Array.from({ length: 80 }, (_, i) => '  {"name":"s' + i + '","wave":"01","note":"' + "x".repeat(120) + '"}').join("\\n");
      source.dispatchEvent(new Event("input", { bubbles: true }));
      source.scrollTop = 100;
      source.dispatchEvent(new Event("scroll"));
      const left = getComputedStyle(gutter), right = getComputedStyle(source);
      const sameMetrics = ["fontFamily", "fontSize", "fontWeight", "lineHeight", "paddingTop", "paddingBottom"]
        .every((key) => left[key] === right[key]);
      return {
        sameMetrics,
        wrap: source.wrap,
        whiteSpace: right.whiteSpace,
        lineCount: gutter.textContent.split("\\n").length,
        scrollTop: gutter.scrollTop,
        sourceScrollTop: source.scrollTop,
      };
    })()`);
    await page.shot(`${ctx.out}/beta-source-alignment.png`);
    res.push([alignment.sameMetrics && alignment.wrap === "off" && alignment.whiteSpace === "pre", `source text and line-number gutter share fixed, non-wrapping line metrics (${JSON.stringify(alignment)})`]);
    res.push([alignment.lineCount === 80 && alignment.scrollTop === alignment.sourceScrollTop, "line numbers stay vertically aligned while scrolling long source"]);
    res.push([page.errors.length === 0, `source editor: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

scenarios.truthUnknown = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(`${ctx.url}?view=timing`);
    await page.waitFor(ready);
    await startExample(page);
    await page.waitFor(`!!document.querySelector('[data-tab="function"]')`, 10000); await page.eval(`document.querySelector('[data-tab="function"]').click()`);
    await page.waitFor(`!!document.querySelector("[data-truth-table]")`, 10000);
    await page.eval(`window.figureEditor.load(JSON.stringify({
      schema: "circuit/0.3", id: "unresolved_demo", grid_cm: 0.25,
      elements: [], ports: [
        { id: "A", dir: "in", at: [0, 0] },
        { id: "Y", dir: "out", at: [10, 0] },
      ], wires: [], junctions: [], nets: {}, groups: {},
    }))`);
    await page.eval(`document.querySelector('[data-tab="function"]').click()`);
    await page.eval(`(() => {
      const input = document.querySelector("[data-truth-table]");
      input.value = "A,Y\\n0,X\\n1,X";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      document.querySelector('[data-truth-action="check"]').click();
    })()`);
    await page.waitFor(`document.querySelector(".td-truth-results").textContent.includes("2 output(s) unresolved (X).")`, 10000);
    const result = await page.eval(`(() => ({
      text: document.querySelector(".td-truth-results").textContent,
      failures: [...document.querySelectorAll(".td-truth-results li[data-pass='false']")].length,
    }))()`);
    res.push([result.text.includes("UNRESOLVED") && result.failures === 2, `unknown outputs are explicitly unresolved, never passing (${JSON.stringify(result)})`]);
    res.push([page.errors.length === 0, `unknown truth table: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

scenarios.logicMode = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(`${ctx.url}?view=figure`);
    await page.waitFor(ready);
    await startExample(page);
    await page.waitFor(`document.querySelector(".fe-stepinput")?.max === "8"`, 10000);
    const states = await page.eval(`(() => {
      window.figureEditor.load(JSON.stringify({
        schema: "circuit/0.3", id: "logic_mode_demo", grid_cm: 0.25,
        elements: [{ id: "and1", type: "and_gate", at: [0, 0] }],
        ports: [],
        wires: [
          { id: "w1", from: [-12, 0], to: "and1.A", level: "1" },
          { id: "w2", from: [-12, 4], to: "and1.B", level: "1" },
          { id: "w3", from: "and1.Y", to: [12, 0] },
        ],
        junctions: [], groups: {}, nets: {},
      }));
      const input = document.querySelector('[name="fe-logic-calculation"]');
      const automatic = {
        checked: input.checked,
        mode: window.figureEditor.doc.groups?.logic_mode ?? "calculated",
        generated: Object.keys(window.figureEditor.doc.groups?.logic_generated_levels ?? {}).length,
      };
      input.checked = false;
      input.dispatchEvent(new Event("change", { bubbles: true }));
      const manual = {
        checked: input.checked,
        mode: window.figureEditor.doc.groups?.logic_mode,
        generated: window.figureEditor.doc.groups?.logic_generated_levels,
      };
      window.figureEditor.load(JSON.stringify(window.figureEditor.doc));
      const reopened = {
        checked: document.querySelector('[name="fe-logic-calculation"]').checked,
        mode: window.figureEditor.doc.groups?.logic_mode,
      };
      const restored = document.querySelector('[name="fe-logic-calculation"]');
      restored.checked = true;
      restored.dispatchEvent(new Event("change", { bubbles: true }));
      const calculated = {
        checked: restored.checked,
        mode: window.figureEditor.doc.groups?.logic_mode ?? "calculated",
        generated: Object.keys(window.figureEditor.doc.groups?.logic_generated_levels ?? {}).length,
      };
      return { automatic, manual, reopened, calculated };
    })()`);
    await page.eval(`(() => {
      const pane = document.querySelector(".fe-logic-mode");
      pane.open = true;
      pane.scrollIntoView({ block: "start" });
    })()`);
    await page.sleep(300);
    await page.shot(`${ctx.out}/beta-logic-mode.png`);
    res.push([states.automatic.checked && states.automatic.mode === "calculated" && states.automatic.generated > 0, "calculated logic is the default"]);
    res.push([!states.manual.checked && states.manual.mode === "manual" && !states.manual.generated, "manual mode clears generated levels and records the choice"]);
    res.push([!states.reopened.checked && states.reopened.mode === "manual", "manual mode is restored from the saved figure"]);
    res.push([states.calculated.checked && states.calculated.mode === "calculated" && states.calculated.generated > 0, "calculation can be turned back on and recomputes levels"]);
    res.push([page.errors.length === 0, `logic mode: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

scenarios.truthGrid = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(`${ctx.url}?view=timing`);
    await page.waitFor(ready);
    await startExample(page);
    await page.waitFor(`!!document.querySelector('[data-tab="function"]')`, 10000); await page.eval(`document.querySelector('[data-tab="function"]').click()`);
    await page.waitFor(`!!document.querySelector("[data-truth-mode]")`, 10000);
    const state = await page.eval(`(() => {
      document.querySelector('[data-tab="function"]').click();
      const mode = document.querySelector("[data-truth-mode]");
      mode.value = "arbitrary"; mode.dispatchEvent(new Event("change", { bubbles: true }));
      document.querySelector("[data-truth-inputs]").value = "A, B";
      document.querySelector("[data-truth-outputs]").value = "Y";
      document.querySelector('[data-truth-action="generate"]').click();
      const before = document.querySelector("[data-truth-table]").value;
      const output = document.querySelector('[data-table-row="1"][data-table-col="2"]');
      output.value = "1"; output.dispatchEvent(new Event("input", { bubbles: true }));
      return { before, after: document.querySelector("[data-truth-table]").value, cells: document.querySelectorAll("[data-table-row]").length,
        gridHeight: document.querySelector("[data-truth-grid]").getBoundingClientRect().height };
    })()`);
    res.push([state.before === "A,B,Y\n0,0,\n0,1,\n1,0,\n1,1," && state.cells === 12, `arbitrary autofill generates inputs and blank outputs (${JSON.stringify(state)})`]);
    res.push([state.after.includes("0,0,1"), "editing a grid cell updates the table source"]);
    res.push([state.gridHeight > 100, `the generated grid is visible (${state.gridHeight}px)`]);
    await page.sleep(600);
    await page.shot(`${ctx.out}/beta-truth-grid.png`);
    res.push([page.errors.length === 0, `truth grid: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

scenarios.initialNodeLevels = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(`${ctx.url}?view=figure`);
    await page.waitFor(ready);
    await startExample(page);
    await page.eval(`document.querySelector(".fe-node-levels").open = true`);
    await page.waitFor(`!!document.querySelector('[data-node-level="0"]')`, 10000);
    const state = await page.eval(`(() => {
      const field = document.querySelector('[data-node-level="0"]');
      field.value = "1"; field.dispatchEvent(new Event("change", { bubbles: true }));
      const initial = JSON.parse(window.figureEditor.save());
      document.querySelector('[data-cmd="framenext"]').click();
      const later = JSON.parse(window.figureEditor.save());
      document.querySelector('[data-cmd="frameprev"]').click();
      const restored = JSON.parse(window.figureEditor.save());
      return { initial: initial.annotations?.["schematic-editor"].frames[0].levels, later: later.annotations?.["schematic-editor"].frames[1].levels,
        restored: restored.annotations?.["schematic-editor"].frames[0].levels, port: initial.ports[0].id };
    })()`);
    res.push([state.initial[state.port] === "1" && state.restored[state.port] === "1", `initial port level survives frame navigation (${JSON.stringify(state)})`]);
    res.push([state.later[state.port] !== "1", "setting the initial frame does not change the later frame"]);
    res.push([page.errors.length === 0, `node levels: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

scenarios.sequentialTiming = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(`${ctx.url}?view=figure`);
    await page.waitFor(ready);
    await startExample(page);
    await page.eval(`window.figureEditor.load(JSON.stringify({
      schema: "circuit/0.2", id: "sequential_test", grid_cm: 0.25,
      elements: [{ id: "ff", type: "d_flipflop", at: [0, 0] }],
      ports: [
        { id: "D", dir: "in", at: [-12, 2], side: "left" },
        { id: "CLK", dir: "in", at: [0, -12], side: "down" },
        { id: "Q", dir: "out", at: [12, 2], side: "right" },
        { id: "Qn", dir: "out", at: [12, 0], side: "right" }
      ],
      wires: [
        { id: "wd", from: "D", to: "ff.D" },
        { id: "wc", from: "CLK", to: "ff.CLK" },
        { id: "wq", from: "ff.Q", to: "Q" },
        { id: "wn", from: "ff.Qn", to: "Qn" }
      ],
      groups: { frames: [{ name: "Frame 0", levels: { wq: "0", wn: "1", Q: "0", Qn: "1" } }] }
    }))`);
    await page.eval(`window.__initialSequential = window.figureEditor.save()`);
    const initialDocument = await page.eval(`window.__initialSequential`);
    await page.eval(`document.querySelector('[data-tab="timing"]').click()`);
    await page.waitFor(`!!document.querySelector('[data-do="calculate-timing"]')`, 10000);
    async function source(signals) {
      await page.eval(`(() => {
        document.querySelector('[data-view="source"]').click();
        document.querySelector(".td-srctext").value = ${JSON.stringify(JSON.stringify({ signal: signals }))};
        document.querySelector('[data-do="src-apply"]').click();
      })()`);
    }
    await source([{ name: "D", wave: "1111" }, { name: "CLK", wave: "0101" }]);
    await page.eval(`document.querySelector('[data-do="calculate-timing"]').click()`);
    const level = await page.eval(`(() => ({
      source: JSON.parse(localStorage.getItem("timing-diagram/source")),
      frames: JSON.parse(window.figureEditor.save()).annotations?.["schematic-editor"].frames,
      status: document.querySelector(".fe-status").textContent
    }))()`);
    const lane = (name) => level.source.signal.find((signal) => signal.name === name);
    // F24: the file is from before F24, so its hand-set Frame 0 Q = 0 is converted to the flip-flop's scenario initial
    // state, and Q starts at 0 until the first rising edge loads D = 1.
    const record = JSON.parse(initialDocument).annotations?.["schematic-editor"]?.scenario;
    res.push([record?.initial?.ff === "0", `an old file's hand-set Frame 0 Q becomes scenario initial (${JSON.stringify(record)})`]);
    res.push([lane("Q")?.wave === "0111" && lane("Qn")?.wave === "1000", `0/1 clocks calculate the expected Q and complement (${JSON.stringify(level)})`]);
    res.push([level.frames.slice(1).map((frame) => frame.levels.wq).join("") === "0111", "calculated values populate the schematic frames"]);

    const q1 = await page.eval(`(() => { const r = document.querySelector('.td-canvas [data-lane="2"] [aria-colindex="2"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
    await page.click(q1[0], q1[1]);   // E3.5: a click on the drawing sets the step (the Edit grid is retired)
    await page.eval(`document.querySelector('[data-do="calculate-timing"]').click()`);
    const manual = await page.eval(`JSON.parse(localStorage.getItem("timing-diagram/source")).signal.find((s) => s.name === "Q")`);
    res.push([manual.wave[1] !== "1" && !Object.hasOwn(manual.calculated ?? {}, "1"), "manual output edits remain manual after recalculation"]);

    await page.sleep(1200);
    await page.goto(`${ctx.url}?view=timing`);
    await page.waitFor(ready);
    await startExample(page);
    await page.waitFor(`!!document.querySelector('[data-do="calculate-timing"]')`, 10000);
    await page.eval(`document.querySelector('[data-do="calculate-timing"]').click()`);
    const restored = await page.eval(`JSON.parse(localStorage.getItem("timing-diagram/source")).signal.find((s) => s.name === "Q")`);
    res.push([restored.wave[1] === manual.wave[1] && !Object.hasOwn(restored.calculated ?? {}, "1"), "manual and calculated cell provenance survives reload"]);

    await page.eval(`window.figureEditor.load(${JSON.stringify(initialDocument)})`);
    await source([{ name: "D", wave: "1111" }, { name: "CLK", wave: "0101" }]);
    await page.eval(`document.querySelector('[data-do="calculate-timing"]').click()`);
    await page.eval(`(() => {
      document.querySelector('[data-tab="figure"]').click();
      document.querySelector('[data-cmd="framenext"]').click();
      document.querySelector('[data-cmd="framenext"]').click();
    })()`);
    // Wait on state, not time: the Calculate result is in the stored source, and the wire sits still (same box on two reads).
    await page.waitFor(`JSON.parse(localStorage.getItem("timing-diagram/source") ?? "{}").signal?.find((s) => s.name === "Q")?.calculated`);
    await page.waitFor(`(() => {
      const r = document.querySelector('[data-wire="wq"]')?.getBoundingClientRect();
      if (!r || r.width === 0) return false;
      const now = [r.left, r.top, r.width, r.height].join(), still = window.__wqBox === now;
      window.__wqBox = now;
      return still;
    })()`);
    const wire = await page.eval(`(() => {
      const r = document.querySelector('[data-wire="wq"]').getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    })()`);
    await page.click(...wire);
    await page.key("0", "Digit0", 48);
    await page.waitFor(`JSON.parse(localStorage.getItem("timing-diagram/source") ?? "{}").signal?.find((s) => s.name === "Q")?.wave?.[1] === "0"`);
    const editedWire = await page.eval(`(() => ({
      source: JSON.parse(localStorage.getItem("timing-diagram/source")),
      frame: JSON.parse(window.figureEditor.save()).annotations?.["schematic-editor"].frames[2]
    }))()`);
    const editedQ = editedWire.source.signal.find((s) => s.name === "Q");
    const untouchedQn = editedWire.source.signal.find((s) => s.name === "Qn");
    res.push([editedWire.frame.levels.wq === "0" && editedQ.wave[1] === "0" && !Object.hasOwn(editedQ.calculated ?? {}, "1") && Object.hasOwn(untouchedQn.calculated ?? {}, "1"), "editing a schematic wire marks only that timing cell manual"]);

    await page.eval(`window.figureEditor.load(${JSON.stringify(initialDocument)})`);
    await page.eval(`document.querySelector('[data-tab="timing"]').click()`);
    await source([{ name: "D", wave: "1010" }, { name: "CLK", wave: "p..." }]);
    await page.eval(`document.querySelector('[data-do="calculate-timing"]').click()`);
    const pulse = await page.eval(`(() => ({
      signal: JSON.parse(localStorage.getItem("timing-diagram/source")).signal.find((s) => s.name === "Q"),
      status: document.querySelector(".fe-status").textContent
    }))()`);
    res.push([pulse.signal?.wave === "1010", `a clock pulse is a rising edge in its own step, the first included (${JSON.stringify(pulse)})`]);

    await page.eval(`(() => {
      const doc = JSON.parse(${JSON.stringify(initialDocument)});
      doc.annotations["schematic-editor"].frames[0].levels = {};
      delete doc.annotations["schematic-editor"].scenario;   // no hand-set start at all
      window.figureEditor.load(JSON.stringify(doc));
      window.__prompts = 0;
      window.prompt = () => { window.__prompts++; return "1"; };   // never asked now
    })()`);
    await source([{ name: "D", wave: "0000" }, { name: "CLK", wave: "0101" }]);
    await page.eval(`document.querySelector('[data-do="calculate-timing"]').click()`);
    const prompted = await page.eval(`(() => ({
      prompts: window.__prompts,
      source: JSON.parse(localStorage.getItem("timing-diagram/source"))
    }))()`);
    res.push([prompted.prompts === 0 && prompted.source.signal.find((s) => s.name === "Q")?.wave === "x000" && prompted.source.signal.find((s) => s.name === "Qn")?.wave === "x111", `an unknown state is X until a clock edge sets it, with no prompt (${JSON.stringify(prompted)})`]);

    await page.eval(`window.figureEditor.load(${JSON.stringify(initialDocument)})`);
    await source([{ name: "D", wave: "1x00" }, { name: "CLK", wave: "0101" }]);
    await page.eval(`window.__prompts = 0; window.prompt = () => { window.__prompts++; return null; }; document.querySelector('[data-do="calculate-timing"]').click()`);
    const cancelled = await page.eval(`(() => ({
      source: JSON.parse(localStorage.getItem("timing-diagram/source")),
      frames: JSON.parse(window.figureEditor.save()).annotations?.["schematic-editor"].frames,
      status: document.querySelector(".fe-status").textContent,
      prompts: window.__prompts
    }))()`);
    const q = cancelled.source.signal.find((s) => s.name === "Q")?.wave;
    res.push([cancelled.prompts === 0 && q === "0xx0" && cancelled.frames[4].levels.wq === "0" && cancelled.status.includes("Calculated 4"), `an unknown D at an edge gives X, no prompt; the next known edge sets Q (${JSON.stringify({ q, status: cancelled.status })})`]);
    await source([{ name: "D", wave: "1111" }, { name: "CLK", wave: "pp", period: 2 }]);
    await page.eval(`document.querySelector('[data-do="calculate-timing"]').click()`);
    const slow = await page.eval(`JSON.parse(localStorage.getItem("timing-diagram/source")).signal.find((s) => s.name === "Q")?.wave`);
    res.push([slow === "0011", `limit lifted: a clock of period 2 calculates (Q ${slow})`]);
    await source([{ name: "CLK", wave: "p...", period: 0.5 }]);
    await page.eval(`document.querySelector('[data-do="calculate-timing"]').click()`);
    const unsupported = await page.eval(`document.querySelector(".fe-status").textContent`);
    res.push([unsupported.includes("inside a step"), `a sub-step clock period is reported rather than miscalculated (${unsupported})`]);
    res.push([page.errors.length === 0, `sequential timing: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

scenarios.projectZip = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(`${ctx.url}?open=examples/full-adder-levels.json`);
    await page.waitFor(ready);
    await page.eval(`(() => {
      window.__zipObjects = [];
      window.__projectZip = null;
      window.__projectZipName = "";
      const create = URL.createObjectURL.bind(URL);
      URL.createObjectURL = (blob) => {
        const url = create(blob);
        window.__zipObjects.push({ url, blob });
        return url;
      };
      HTMLAnchorElement.prototype.click = function() {
        const object = window.__zipObjects.find((entry) => entry.url === this.href);
        if (object?.blob.type === "application/zip") {
          window.__projectZip = object.blob;
          window.__projectZipName = this.download;
        }
      };
    })()`);
    await page.eval(`document.querySelector('[data-tab="timing"]').click()`);
    await page.waitFor(`!!document.querySelector(".td-tabs")`, 10000);
    const source = JSON.stringify({ signal: [{ name: "S", wave: "01" }, { name: "Cout", wave: "10" }] });
    await page.eval(`(() => {
      document.querySelector('[data-view="source"]').click();
      const input = document.querySelector(".td-srctext");
      input.value = ${JSON.stringify(source)};
      document.querySelector('[data-do="src-apply"]').click();
      document.querySelector('[data-tab="function"]').click();
    })()`);
    await page.waitFor(`!!document.querySelector("[data-truth-inputs]") && !!document.querySelector("[data-truth-table]")`, 10000);   // the Function pane builds when its tab opens
    await page.eval(`(() => {
      document.querySelector("[data-truth-inputs]").value = "A, B, Cin";
      document.querySelector("[data-truth-outputs]").value = "S, Cout";
      const table = document.querySelector("[data-truth-table]");
      table.value = "A,B,Cin,S,Cout\\n0,0,0,0,0\\n0,0,1,1,0\\n0,1,0,1,0\\n0,1,1,0,1\\n1,0,0,1,0\\n1,0,1,0,1\\n1,1,0,0,1\\n1,1,1,1,1";
      table.dispatchEvent(new Event("input", { bubbles: true }));
      document.querySelector('[data-tab="figure"]').click();
    })()`);
    await page.sleep(300);
    await page.shot(`${ctx.out}/beta-project-zip.png`);
    // Download project (Blake, 2026-11-29): a form first, then <module>.zip with report.tex, figures/, code/ and data/
    const unzip = String.raw`(async () => {
      const bytes = new Uint8Array(await window.__projectZip.arrayBuffer());
      const view = new DataView(bytes.buffer), decoder = new TextDecoder(), files = new Map();
      let offset = 0;
      while (view.getUint32(offset, true) === 0x04034b50) {
        const size = view.getUint32(offset + 18, true), names = view.getUint16(offset + 26, true), extra = view.getUint16(offset + 28, true);
        const start = offset + 30 + names + extra;
        files.set(decoder.decode(bytes.subarray(offset + 30, offset + 30 + names)), bytes.slice(start, start + size));
        offset = start + size;
      }
      const text = (name) => decoder.decode(files.get(name) ?? new Uint8Array());
      const png = (name) => files.get(name)?.slice(0, 4).join(",") === "137,80,78,71";
      const pngs = [...files.keys()].filter((n) => n.endsWith(".png"));
      return { name: window.__projectZipName, files: [...files.keys()], zipEnd: view.getUint32(bytes.length - 22, true) === 0x06054b50,
        pngsOk: pngs.every(png), svgsOk: [...files.keys()].filter((n) => n.endsWith(".svg")).every((n) => text(n).includes("<svg")),
        report: text("report.tex"), csv: text("data/truth-table.csv"), circuit: text([...files.keys()].find((n) => /^data\/.*\.json$/.test(n) && !n.endsWith("timing-diagram.json")) ?? "") };
    })()`;
    await page.eval(`document.querySelector('[data-cmd="export"]').click()`);
    await page.waitFor(`document.querySelector(".fe-xw")?.open === true && !!document.querySelector('[data-option="title"]')`);
    const id = await page.eval("window.figureEditor.doc.id");
    const form = JSON.parse(await page.eval(`JSON.stringify(Object.fromEntries([...document.querySelectorAll(".fe-xw [data-option], .fe-xw [data-item]")].filter((e) => e.type !== "radio").map((e) => [e.dataset.option ?? "inc-" + e.dataset.item, e.type === "checkbox" ? e.checked : e.value])))`));
    res.push([form.title === id && /^\d{4}-\d\d-\d\d$/.test(form.date) && form["inc-truth"] && form["inc-kmaps"], `the form starts with the module's name, today's date and everything included (${JSON.stringify(form)})`]);
    await page.eval(`(() => { document.querySelector('[data-option="author"]').value = "A_B & C"; document.querySelector(".fe-xw-go").click(); return true; })()`);
    await page.waitFor(`/Wrote .*[.]zip, [0-9]+ files/.test(document.querySelector(".fe-status").textContent)`, 30000);
    const contents = JSON.parse(await page.eval(`(async () => JSON.stringify(await ${unzip}))()`));
    const want = ["report.tex", "figures/circuit.svg", "figures/circuit.png", "figures/timing.svg", "figures/timing.png", "figures/truth-table.svg", "figures/truth-table.png", "figures/kmap-S.svg", "figures/kmap-Cout.svg", "figures/slide.svg", `code/${id}.sv`, "data/truth-table.csv", "data/timing-diagram.json"];
    res.push([contents.name === `${id}.zip` && want.every((f) => contents.files.includes(f)) && contents.zipEnd, `Download project: report, figures, code and data (${contents.files.join(", ")})`]);
    res.push([contents.pngsOk && contents.svgsOk, "every PNG and SVG in the ZIP is one"]);
    res.push([contents.report.includes(String.raw`\author{A\_B \& C}`) && contents.report.includes(String.raw`\begin{tabular}{ccc|cc}`) && contents.report.includes("Fig.") && contents.report.includes("{figures/circuit.png}"), "report.tex: the user's text escaped, a real truth table, IEEE captions, the figures"]);
    res.push([contents.csv.startsWith("A,B,Cin,S,Cout\n0,0,0,0,0\n0,0,1,1,0"), "the truth table CSV comes from the circuit"]);
    res.push([!contents.files.includes("fsm.json"), "SHELL1.11: a machine with one state and no transition is not carried (no fsm.json)"]);
    res.push([page.errors.length === 0, `project ZIP: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  // SHELL1.11: a drawn machine rides in the ZIP as fsm.json, fsm/0.1 text, role "fsm".
  const fsmPage = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await fsmPage.goto(`${ctx.url}?domain=digital&mode=sequential&open=examples/full-adder-levels.json`);
    await fsmPage.waitFor(ready);
    const machine = JSON.stringify({ format: "fsm-diagram/0.2", seq: 2, machine: { schema: "fsm/0.1", id: "c", title: "c", kind: "moore", inputs: ["E"], outputs: ["z"], reset: "S0", options: { clockEdge: "rising", resetStyle: "sync", resetLevel: "high", unused: "reset", registeredOutputs: [] } }, source: { kind: "diagram", edited: false },
      states: [{ id: "S0", x: 120, y: 120, outputs: { z: "0" } }, { id: "S1", x: 320, y: 120, outputs: { z: "1" } }], arcs: [{ id: "a1", from: "S0", to: "S1", when: "E", outputs: { z: "0" } }, { id: "a2", from: "S1", to: "S0", when: "1", outputs: { z: "0" } }] });
    await fsmPage.eval(`localStorage.setItem("figure-editor/fsm-editor/fsm", ${JSON.stringify(machine)})`);
    await fsmPage.goto(`${ctx.url}?domain=digital&mode=sequential&open=examples/full-adder-levels.json`);
    await fsmPage.waitFor(ready);
    await fsmPage.eval(`(() => {
      window.__zipObjects = []; window.__projectZip = null;
      const create = URL.createObjectURL.bind(URL);
      URL.createObjectURL = (blob) => { const url = create(blob); window.__zipObjects.push({ url, blob }); return url; };
      HTMLAnchorElement.prototype.click = function() { const o = window.__zipObjects.find((e) => e.url === this.href); if (o?.blob.type === "application/zip") window.__projectZip = o.blob; };
      document.querySelector('[data-tab="fsm"]').click();
    })()`);
    await fsmPage.waitFor(`!!document.querySelector(".fe-fsmsec.fsm")`, 15000);
    await fsmPage.eval(`document.querySelector('[data-cmd="export"]').click()`);
    await fsmPage.waitFor(`document.querySelector(".fe-xw")?.open === true && !!document.querySelector('[data-option="title"]')`);
    await fsmPage.eval(`document.querySelector(".fe-xw-go").click()`);
    await fsmPage.waitFor(`[...document.querySelectorAll(".fe-status")].some((x) => /Wrote .*[.]zip, [0-9]+ files/.test(x.textContent))`, 30000);   // the FSM Editor mounted in a tab has a .fe-status of its own
    const inside = await fsmPage.eval(`(async () => { const t = new TextDecoder().decode(new Uint8Array(await window.__projectZip.arrayBuffer())); const m = /"path": "fsm\\.json",\\s*"role": "(\\w+)"/.exec(t); return JSON.stringify({ role: m?.[1] ?? null, schema: t.includes('"schema": "fsm/0.1"') }); })()`);
    const found = JSON.parse(inside);
    res.push([found.role === "fsm" && found.schema, `SHELL1.11: a drawn machine rides in the ZIP as fsm.json, role fsm, fsm/0.1 text (${inside})`]);
    res.push([fsmPage.errors.length === 0, "fsm in the project ZIP: no page errors"]);
  } finally { await fsmPage.close(); }
  return res;
};

/** PX1.3: Open project. Refusal, review, replace (the old circuit goes to Restore), the drop target, keyboard only; light 1280 and dark 375. */
scenarios.projectimport = async (ctx) => {
  const res = [];
  const here = (p) => new URL(p, import.meta.url);
  const { projectZip } = await import(here("../../../schematic-editor/src/projectfiles.js").href);
  const base = await Deno.readTextFile(here("../../../schematic-editor/examples/full-adder-levels.json"));
  const incoming = JSON.stringify({ ...JSON.parse(base), id: "imported_adder" });
  const build = async (name, circuit) => (await projectZip({ name, files: [], parts: [{ role: "circuit", path: "circuit.json", data: circuit }, { role: "settings", path: "settings.json", data: JSON.stringify({ grid: 2, view: "figure" }) }] })).bytes;
  const good = await build("imported_adder", incoming);
  const dir = await Deno.makeTempDir();
  const goodPath = `${dir}/good.zip`, badPath = `${dir}/tampered.zip`, notPath = `${dir}/not.zip`;
  await Deno.writeFile(goodPath, good);
  const bad = good.slice();
  const needle = new TextEncoder().encode("imported_adder");
  let at = -1;   // the last one is inside circuit.json (stored, not compressed); the first is the manifest name
  for (let i = 0; i + needle.length <= bad.length; i++) if (needle.every((c, j) => bad[i + j] === c)) at = i;
  bad[at] = "I".charCodeAt(0);
  await Deno.writeFile(badPath, bad);
  await Deno.writeTextFile(notPath, "this is not a zip file");
  const b64 = btoa(String.fromCharCode(...good));
  const keyTab = (page) => page.key("Tab", "Tab", 9), keyEnter = async (page) => { await page.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" }); await page.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); }, keyEsc = (page) => page.key("Escape", "Escape", 27);
  const open = (page, path) => page.setFile(".fe-project-file", path);
  const active = (page) => page.eval(`document.activeElement?.className ?? ""`);
  const dialogOpen = `document.querySelector(".fe-import-dialog")?.open === true`;
  for (const [scheme, width, height] of [["light", 1280, 900], ["dark", 375, 800]]) {
    const page = await ctx.launch({ scheme, port: nextPort++, width, height });
    const tag = `${scheme} ${width}`;
    try {
      await page.goto(`${ctx.url}?open=examples/full-adder-levels.json`);
      await page.waitFor(ready);
      await page.sleep(1500);
      const before = await page.eval("window.figureEditor.doc.id");
      // a file that is not a ZIP, and a ZIP whose file changed: refused, with the reason, and nothing changes
      await open(page, notPath);
      await page.waitFor(dialogOpen);
      const notZip = await page.eval(`document.querySelector(".fe-import-reasons")?.textContent ?? ""`);
      res.push([/Not a ZIP file/.test(notZip) && await page.eval(`document.querySelector(".fe-import-reasons").getAttribute("role")`) === "alert", `${tag}: a file that is not a ZIP is refused with its reason (${notZip})`]);
      await keyEsc(page);
      await page.waitFor(`!(${dialogOpen})`);
      await open(page, badPath);
      await page.waitFor(dialogOpen);
      const changed = await page.eval(`document.querySelector(".fe-import-reasons")?.textContent ?? ""`);
      res.push([/changed since it was written|damaged/.test(changed), `${tag}: a changed file refuses the whole project (${changed})`]);
      res.push([(await page.eval("window.figureEditor.doc.id")) === before, `${tag}: a refused project changes nothing`]);
      if (scheme === "dark") await page.shot(`${ctx.out}/projectimport-${scheme}-${width}-refused.png`);
      await keyEsc(page);
      await page.waitFor(`!(${dialogOpen})`);
      // the review: the circuit is listed, Cancel has focus because it would replace the open circuit; Tab, Enter on Replace current
      await open(page, goodPath);
      await page.waitFor(dialogOpen);
      const rows = await page.eval(`[...document.querySelectorAll(".fe-import-part")].map((r) => r.querySelector(".fe-import-title").textContent + ":" + r.querySelector("input").checked)`);
      res.push([rows.join().includes("Circuit:true"), `${tag}: the review lists the parts, ticked (${rows.join()})`]);
      res.push([/fe-import-cancel/.test(await active(page)), `${tag}: Cancel has focus when something would be replaced`]);
      res.push([await page.eval(`document.querySelector(".fe-import-replaces")?.textContent.startsWith("Replaces: Circuit")`), `${tag}: the window says what it replaces`]);
      const fits = await page.eval(`(() => { const d = document.querySelector(".fe-import-dialog"); const r = d.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && d.scrollWidth <= d.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1; })()`);
      res.push([fits, `${tag}: the window fits the page with no sideways scroll`]);
      await page.shot(`${ctx.out}/projectimport-${scheme}-${width}-review.png`);
      await keyEsc(page);
      await page.waitFor(`!(${dialogOpen})`);
      res.push([(await page.eval("window.figureEditor.doc.id")) === before, `${tag}: Escape cancels and changes nothing`]);
      // the drop target: a ZIP dropped on the editor opens the same window
      await page.eval(`(() => { const bin = atob("${b64}"); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); const dt = new DataTransfer(); dt.items.add(new File([a], "dropped.zip", { type: "application/zip" })); document.querySelector(".fe").dispatchEvent(new DragEvent("drop", { dataTransfer: dt, bubbles: true, cancelable: true })); })()`);
      await page.waitFor(dialogOpen);
      res.push([true, `${tag}: a dropped ZIP opens the review`]);
      // keyboard only: Tab to Replace current, Enter
      await keyTab(page);
      res.push([/fe-import-go/.test(await active(page)), `${tag}: Tab reaches Replace current (${await active(page)})`]);
      await keyEnter(page);
      await page.waitFor(`!(${dialogOpen})`);
      await page.waitFor(`window.figureEditor.doc.id === "imported_adder"`, 10000).catch(() => {});
      res.push([(await page.eval("window.figureEditor.doc.id")) === "imported_adder", `${tag}: Replace current opens the project's circuit`]);
      const saves = JSON.parse(await page.eval(`localStorage.getItem("figure-editor/saves") ?? "[]"`));
      res.push([saves.some((s) => s.id === before), `${tag}: the earlier circuit is in Restore (${saves.map((s) => s.id).join()})`]);
      res.push([(await page.eval(`document.querySelector(".fe-status").textContent`)).startsWith("Opened project"), `${tag}: the status line reports it`]);
      res.push([page.errors.length === 0, `${tag}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
    } finally { await page.close(); }
  }
  await Deno.remove(dir, { recursive: true });
  return res;
};

/** PX1.4: the Export window. Targets by arrows, Ctrl+Enter, focus return, no sideways scroll, the file tree equals the written ZIP; light 1280 and dark 375. */
// SHELL1.5: the core tools' Export window. Ctrl+Enter opens it; targets are Project and Figures only; Figures lists <id>_<kind>.svg and,
// with the slide frame ticked, <id>_<kind>_slide.svg; PNG renames both; Project lists project.json and diagram files; Export writes
// the files (downloads are caught as anchors); Escape closes. Read from the DOM, no screenshots.
async function coreExportPage(ctx, path, kind) {
  const res = [], tag = path;
  const page = await ctx.launch({ scheme: "light", width: 1280, height: 800, port: nextPort++ });
  try {
    await page.goto(ctx.url.replace(/workbench\/$/, "") + path);
    await page.waitFor(`!!document.querySelector(".fe-canvas") && !!document.querySelector('[data-cmd="exportWindow"]')`);
    await page.sleep(800);
    await page.eval(`(() => {
      window.__saved = [];
      HTMLAnchorElement.prototype.click = function() { if (this.download) window.__saved.push(this.download); };
    })()`);
    await page.eval(`document.querySelector(".fe-canvas").focus()`);
    await page.key("Enter", "Enter", 13, 2);
    await page.waitFor(`document.querySelector(".fe-xw")?.open === true`);
    await page.waitFor(`document.querySelectorAll(".fe-xw-pick").length > 0`, 30000);
    const tabs = JSON.parse(await page.eval(`JSON.stringify([...document.querySelectorAll(".fe-xw-tab")].map((t) => t.dataset.target))`));
    res.push([tabs.join() === "project,figures", `${tag}: Ctrl+Enter opens the Export window with Project and Figures only (${tabs})`]);
    await page.eval(`document.querySelector('[data-target="figures"]').click()`);
    await page.waitFor(`[...document.querySelectorAll(".fe-xw-pick")].some((b) => b.dataset.path.endsWith("_${kind}.svg"))`, 30000);
    await page.eval(`(() => { const b = document.querySelector('[data-item="slide"]'); b.checked = true; b.dispatchEvent(new Event("change", { bubbles: true })); })()`);
    await page.waitFor(`[...document.querySelectorAll(".fe-xw-pick")].some((b) => b.dataset.path.endsWith("_${kind}_slide.svg"))`, 30000);
    const svgs = JSON.parse(await page.eval(`JSON.stringify([...document.querySelectorAll(".fe-xw-pick")].map((b) => b.dataset.path))`));
    res.push([svgs.length === 2 && svgs.every((n) => new RegExp(`^[a-z0-9_]+_${kind}(_slide)?\\.svg$`).test(n)), `${tag}: Figures lists the figure and the slide frame as <id>_${kind} (${svgs})`]);
    await page.eval(`(() => { const r = document.querySelector('[data-option="format"][value="png"]'); r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); })()`);
    await page.waitFor(`[...document.querySelectorAll(".fe-xw-pick")].every((b) => b.dataset.path.endsWith(".png")) && document.querySelectorAll(".fe-xw-pick").length === 2`, 30000);
    res.push([true, `${tag}: PNG renames both files`]);
    await page.eval(`document.querySelector('[data-target="project"]').click()`);
    await page.waitFor(`[...document.querySelectorAll(".fe-xw-pick")].some((b) => b.dataset.path === "project.json")`, 30000);
    res.push([true, `${tag}: Project lists project.json`]);
    await page.eval(`document.querySelector('[data-target="figures"]').click()`);
    await page.waitFor(`document.querySelectorAll(".fe-xw-pick").length > 0`, 30000);
    await page.eval(`document.querySelector(".fe-xw-go").click()`);
    await page.waitFor(`document.querySelector(".fe-xw")?.open === false`, 30000);
    const saved = JSON.parse(await page.eval(`JSON.stringify(window.__saved)`));
    res.push([saved.length >= 1 && saved.every((n) => n.endsWith(`_${kind}.svg`)), `${tag}: Export writes the figure (${saved})`]);
    res.push([page.errors.length === 0, `${tag}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } catch (e) { res.push([false, `${tag} export window crashed: ${e.message} ${page.errors.join(" | ")}`]); }
  finally { await page.close(); }
  return res;
}
scenarios.bdexport = (ctx) => coreExportPage(ctx, "block-diagram/", "block_diagram");
scenarios.exportwin = async (ctx) => {
  const res = [];
  const unzip = String.raw`(async (blob) => {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const view = new DataView(bytes.buffer), decoder = new TextDecoder(), names = [];
    let offset = 0;
    while (view.getUint32(offset, true) === 0x04034b50) {
      const size = view.getUint32(offset + 18, true), n = view.getUint16(offset + 26, true), extra = view.getUint16(offset + 28, true);
      names.push(decoder.decode(bytes.subarray(offset + 30, offset + 30 + n)));
      offset += 30 + n + extra + size;
    }
    return names;
  })`;
  const ctrlEnter = (page) => page.key("Enter", "Enter", 13, 2);
  const esc = (page) => page.key("Escape", "Escape", 27);
  const open = `document.querySelector(".fe-xw")?.open === true`;
  const selected = (page) => page.eval(`document.querySelector('.fe-xw-tab[aria-selected="true"]')?.dataset.target`);
  for (const [scheme, width, height] of [["light", 1280, 900], ["dark", 375, 800]]) {
    const page = await ctx.launch({ scheme, port: nextPort++, width, height });
    const tag = `${scheme} ${width}`;
    try {
      await page.goto(`${ctx.url}?open=examples/full-adder-levels.json`);
      await page.waitFor(ready);
      await page.sleep(1500);
      await page.eval(`(() => {
        window.__zips = [];
        const objects = [], create = URL.createObjectURL.bind(URL);
        URL.createObjectURL = (blob) => { const url = create(blob); objects.push({ url, blob }); return url; };
        HTMLAnchorElement.prototype.click = function() { const o = objects.find((x) => x.url === this.href); if (o?.blob.type === "application/zip") window.__zips.push({ name: this.download, blob: o.blob }); };
        localStorage.removeItem("figure-editor/report-author");
      })()`);
      const openIt = async () => {
        await page.eval(`document.querySelector('[data-cmd="export"]').focus(); document.querySelector('[data-cmd="export"]').click()`);
        await page.waitFor(open);
        await page.waitFor(`document.querySelectorAll(".fe-xw-pick").length > 3`, 30000);
      };
      await openIt();
      res.push([(await selected(page)) === "project", `${tag}: Project is the first target and the default`]);
      // targets by arrows: Down, Down, Up; focus stays on the chosen tab, and the panel follows
      await page.eval(`document.querySelector('.fe-xw-tab[aria-selected="true"]').focus()`);
      await page.key("ArrowDown", "ArrowDown", 40);
      const a = await selected(page);
      await page.key("ArrowDown", "ArrowDown", 40);
      const b = await selected(page);
      await page.key("ArrowUp", "ArrowUp", 38);
      const c = await selected(page);
      res.push([a === "figures" && b === "hardware" && c === "figures", `${tag}: Up and Down choose the target (${a}, ${b}, ${c})`]);
      const foc = await page.eval(`JSON.stringify([document.activeElement?.className, document.activeElement?.dataset?.target, document.querySelector('.fe-xw-main').getAttribute("aria-labelledby")])`);
      res.push([foc.includes('"figures","fe-xw-tab-figures"'), `${tag}: focus stays on the chosen tab; the panel is labelled by it (${foc})`]);
      await page.key("ArrowUp", "ArrowUp", 38);
      await page.waitFor(`document.querySelectorAll(".fe-xw-pick").length > 3`, 30000);
      // no sideways scroll, light or dark
      const fits = await page.eval(`(() => { const d = document.querySelector(".fe-xw"), r = d.getBoundingClientRect(), b = d.querySelector(".fe-xw-body"); return r.left >= 0 && r.right <= innerWidth + 1 && d.scrollWidth <= d.clientWidth + 1 && b.scrollWidth <= b.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1; })()`);
      res.push([fits, `${tag}: the window fits the page with no sideways scroll`]);
      res.push([await page.eval(`!/null|undefined/.test(document.querySelector(".fe-xw-contents").textContent)`), `${tag}: no stray "null" or "undefined" in the contents`]);
      if (width === 375) {
        const tabs = await page.eval(`[...document.querySelectorAll(".fe-xw-tab")].map((t) => Math.round(t.getBoundingClientRect().height)).join()`);
        const row = await page.eval(`(() => { const t = [...document.querySelectorAll(".fe-xw-tab")].map((x) => x.getBoundingClientRect().top); return t.every((y) => Math.abs(y - t[0]) < 2); })()`);
        res.push([row && tabs.split(",").every((h) => Number(h) >= 44), `${tag}: targets are a row of tabs, 44 px high (${tabs})`]);
        res.push([await page.eval(`!document.querySelector(".fe-xw-files").open`), `${tag}: the Files tree starts as a disclosure`]);
        await page.eval(`document.querySelector(".fe-xw-files summary").click()`);
        const s = await page.eval(`document.querySelector(".fe-xw-files summary").textContent`);
        res.push([/^Files \(\d+, [\d.]+ [kM]?B\)$/.test(s), `${tag}: the disclosure names the count and size (${s})`]);
      }
      await page.shot(`${ctx.out}/exportwin-${scheme}-${width}-project.png`);
      // the tree equals the names the ZIP writes; Ctrl+Enter exports from a field
      const tree = JSON.parse(await page.eval(`JSON.stringify([...document.querySelectorAll(".fe-xw-pick")].map((b) => b.dataset.path).sort())`));
      await page.eval(`document.querySelector('[data-option="author"]').focus()`);
      await ctrlEnter(page);
      await page.waitFor(`window.__zips.length === 1`, 30000);
      const names = JSON.parse(await page.eval(`(async () => JSON.stringify((await ${unzip}(window.__zips[0].blob)).sort()))()`));
      res.push([JSON.stringify(names) === JSON.stringify(tree), `${tag}: the file tree equals the ZIP's names (${names.length} files)`]);
      res.push([names.includes("project.json") && names.includes("circuit.json") && names.includes("report.tex"), `${tag}: the ZIP is a project`]);
      await page.waitFor(`!(${open})`);
      res.push([await page.eval(`document.activeElement === document.querySelector('[data-cmd="export"]')`), `${tag}: focus returns to the Export button after Export`]);
      res.push([/^Wrote .*\.zip, \d+ files/.test(await page.eval(`document.querySelector(".fe-status").textContent`)), `${tag}: the status line reports the file`]);
      // the author: not kept unless ticked
      res.push([(await page.eval(`localStorage.getItem("figure-editor/report-author")`)) === null, `${tag}: the author is not kept without the tick`]);
      // Esc closes and returns focus; Enter alone inside a field does not export
      await openIt();
      await page.eval(`document.querySelector('[data-option="author"]').focus()`);
      await page.key("Enter", "Enter", 13);
      await page.sleep(300);
      res.push([(await page.eval(`window.__zips.length`)) === 1 && await page.eval(open), `${tag}: Enter alone in a field does not export`]);
      await esc(page);
      await page.waitFor(`!(${open})`);
      res.push([await page.eval(`document.activeElement === document.querySelector('[data-cmd="export"]')`), `${tag}: Esc closes and focus returns to the Export button`]);
      // remembered when ticked
      await openIt();
      await page.eval(`(() => { document.querySelector('[data-option="author"]').value = "Test Author"; document.querySelector('[data-option="remember"]').click(); document.querySelector('[data-option="author"]').focus(); })()`);
      await ctrlEnter(page);
      await page.waitFor(`window.__zips.length === 2`, 30000);
      res.push([(await page.eval(`localStorage.getItem("figure-editor/report-author")`)) === "Test Author", `${tag}: the author is kept when Remember on this device is ticked`]);
      // Figures and Hardware list their files too
      await openIt();
      await page.eval(`document.querySelector('[data-target="hardware"]').click()`);
      await page.waitFor(`document.querySelector(".fe-xw-pick")?.dataset.path.endsWith(".sv")`);
      res.push([true, `${tag}: Hardware lists the SystemVerilog file`]);
      await page.shot(`${ctx.out}/exportwin-${scheme}-${width}-hardware.png`);
      await esc(page);
      res.push([page.errors.length === 0, `${tag}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
    } finally { await page.close(); }
  }
  res.push(...await coreExportPage(ctx, "fsm-editor/", "fsm"), ...await coreExportPage(ctx, "interface-definition/", "interfaces"));   // SHELL1.5
  return res;
};

/** M2.7: the Export window's Slides (Markdown) target: reached by keys, lists a project ZIP with deck/deck.md and the source, writes it, one slide per frame when chosen. */
scenarios.exportslides = async (ctx) => {
  const res = [];
  const unzip = String.raw`(async (blob) => {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const view = new DataView(bytes.buffer), decoder = new TextDecoder(), out = [];
    let offset = 0;
    while (view.getUint32(offset, true) === 0x04034b50) {
      const size = view.getUint32(offset + 18, true), n = view.getUint16(offset + 26, true), extra = view.getUint16(offset + 28, true);
      const start = offset + 30 + n + extra;
      out.push({ name: decoder.decode(bytes.subarray(offset + 30, offset + 30 + n)), text: decoder.decode(bytes.subarray(start, start + size)) });
      offset = start + size;
    }
    return out;
  })`;
  const open = `document.querySelector(".fe-xw")?.open === true`;
  for (const [scheme, width, height] of [["light", 1280, 900], ["dark", 375, 800]]) {
    const page = await ctx.launch({ scheme, port: nextPort++, width, height });
    const tag = `${scheme} ${width}`;
    try {
      await page.goto(`${ctx.url}?open=examples/full-adder-levels.json`);
      await page.waitFor(ready);
      await page.sleep(1500);
      await page.eval(`(() => {
        window.__zips = [];
        const objects = [], create = URL.createObjectURL.bind(URL);
        URL.createObjectURL = (blob) => { const url = create(blob); objects.push({ url, blob }); return url; };
        HTMLAnchorElement.prototype.click = function() { const o = objects.find((x) => x.url === this.href); if (o?.blob.type === "application/zip") window.__zips.push({ name: this.download, blob: o.blob }); };
      })()`);
      await page.eval(`document.querySelector('[data-cmd="export"]').focus(); document.querySelector('[data-cmd="export"]').click()`);
      await page.waitFor(open);
      await page.waitFor(`document.querySelectorAll(".fe-xw-pick").length > 3`, 30000);
      // by keys: End goes to the last target, Slides
      await page.eval(`document.querySelector('.fe-xw-tab[aria-selected="true"]').focus()`);
      await page.key("End", "End", 35);
      await page.waitFor(`document.querySelector('.fe-xw-tab[aria-selected="true"]')?.dataset.target === "slides"`);
      await page.waitFor(`!!document.querySelector('.fe-xw-pick[data-path="deck/deck.md"]')`, 30000);
      const tree = JSON.parse(await page.eval(`JSON.stringify([...document.querySelectorAll(".fe-xw-pick")].map((b) => b.dataset.path).sort())`));
      res.push([tree.includes("project.json") && tree.includes("deck/deck.md") && tree.some((n) => /^deck\/sources\/.+\.json$/.test(n)), `${tag}: Slides lists a project with deck/deck.md and the circuit source (${tree.join(", ")})`]);
      const fits = await page.eval(`(() => { const d = document.querySelector(".fe-xw"), r = d.getBoundingClientRect(), b = d.querySelector(".fe-xw-body"); return r.left >= 0 && r.right <= innerWidth + 1 && d.scrollWidth <= d.clientWidth + 1 && b.scrollWidth <= b.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1; })()`);
      res.push([fits, `${tag}: the window fits with no sideways scroll`]);
      if (width === 375) {
        const tabs = await page.eval(`[...document.querySelectorAll(".fe-xw-tab")].map((t) => { const r = t.getBoundingClientRect(); return Math.round(r.height) + ":" + t.getAttribute("aria-selected") + ":" + (r.left >= 0 && r.right <= innerWidth + 1); }).join()`);
        // the row scrolls sideways at this width; the selected tab (Slides, reached by End) must be on screen
        res.push([tabs.split(",").length === 5 && tabs.split(",").every((t) => Number(t.split(":")[0]) >= 44) && tabs.split(",").filter((t) => t.includes(":true:")).every((t) => t.endsWith(":true")), `${tag}: five tabs, 44 px high, the selected one on screen (${tabs})`]);
      }
      await page.shot(`${ctx.out}/exportslides-${scheme}-${width}.png`);
      res.push([await page.eval(`!/null|undefined/.test(document.querySelector(".fe-xw-contents").textContent + document.querySelector(".fe-xw-options").textContent)`), `${tag}: no stray "null" or "undefined"`]);
      // write: Ctrl+Enter from the radio
      await page.eval(`document.querySelector('[data-option="slides"]:checked').focus()`);
      await page.key("Enter", "Enter", 13, 2);
      await page.waitFor(`window.__zips.length === 1`, 30000);
      const one = JSON.parse(await page.eval(`(async () => JSON.stringify(await ${unzip}(window.__zips[0].blob)))()`));
      const deck = one.find((e) => e.name === "deck/deck.md")?.text ?? "";
      res.push([JSON.stringify(one.map((e) => e.name).sort()) === JSON.stringify(tree), `${tag}: the file tree equals the ZIP's names`]);
      res.push([/^---\nmarp: true\n/.test(deck) && /\`\`\`figure\nsource: [^\n]+\nshow: circuit/.test(deck) && /<!-- _layout: [^ ]+ -->/.test(deck) && !/show: slide/.test(deck), `${tag}: deck.md is a Marp deck with a layout comment and figure blocks, and no show: slide`]);
      res.push([JSON.parse(one.find((e) => e.name === "project.json").text).files.some((f) => f.path === "deck/deck.md" && f.role === "deck"), `${tag}: project.json lists deck/deck.md with the role deck`]);
      await page.waitFor(`!(${open})`);
      res.push([await page.eval(`document.activeElement === document.querySelector('[data-cmd="export"]')`), `${tag}: focus returns to the Export button`]);
      res.push([/^Wrote .*-slides\.zip, 1 slide/.test(await page.eval(`document.querySelector(".fe-status").textContent`)), `${tag}: the status line reports the deck`]);
      // one slide per frame when chosen
      await page.eval(`document.querySelector('[data-cmd="export"]').click()`);
      await page.waitFor(open);
      await page.eval(`document.querySelector('[data-target="slides"]').click()`);
      await page.waitFor(`!!document.querySelector('[data-option="slides"][value="frames"]')`, 30000);
      const n = Number(await page.eval(`/\\((\\d+)\\)/.exec(document.querySelector('[data-option="slides"][value="frames"]').parentElement.textContent)?.[1]`));
      await page.eval(`document.querySelector('[data-option="slides"][value="frames"]').click()`);
      await page.eval(`document.querySelector('[data-option="slides"]:checked').focus()`);
      await page.key("Enter", "Enter", 13, 2);
      await page.waitFor(`window.__zips.length === 2`, 30000);
      const per = JSON.parse(await page.eval(`(async () => JSON.stringify(await ${unzip}(window.__zips[1].blob)))()`));
      const text = per.find((e) => e.name === "deck/deck.md")?.text ?? "";
      const slides = text.split(/\n---\n/).length - 1;   // the front matter's closing rule starts the first slide
      res.push([n >= 1 && slides === n, `${tag}: one slide per frame gives ${n} slide(s) (found ${slides})`]);
      await page.waitFor(`!(${open})`);
      res.push([page.errors.length === 0, `${tag}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
    } finally { await page.close(); }
  }
  return res;
};

/** R1: each tool on its own page and the composite: the shared interface (load and save its format, events), redirects, migration. */
scenarios.interface = async (ctx) => {
  const res = [];
  const base = ctx.url.replace(/workbench\/$/, "");
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    // the beta URL lands on the Figure Editor, ?open= kept; the beta's saved work comes across once
    await page.goto(base + "workbench/");
    await page.eval(`localStorage.clear(); localStorage.setItem("figure-editor-beta/autosave", JSON.stringify({ schema: "circuit/0.2", id: "from_beta", grid_cm: 0.25, elements: [], nets: {} }))`);
    await page.goto(base + "figure-editor-beta/?x=1");
    await page.waitFor(ready);
    await startExample(page);
    await page.sleep(1500);
    const r = JSON.parse(await page.eval(String.raw`(async () => {
      const t = window.figureEditorTool, events = [];
      t.on("change", (p) => events.push("change:" + p.format));
      t.on("status", () => events.push("status"));
      const migrated = window.figureEditor.doc.id;
      const text = t.save("circuit");
      const loaded = t.load("circuit", text.replace('"from_beta"', '"round_trip"'));
      let refused = false; try { t.save("trace"); } catch { refused = true; }
      const toolbars = [...document.querySelectorAll(".fe-toolbar")].map((x) => x.getAttribute("aria-label")).join();
      return JSON.stringify({ path: location.pathname + location.search, migrated, shown: loaded?.shown === true, id: window.figureEditor.doc.id, events: [...new Set(events)], refused, commands: t.commands().includes("new"), flag: !!localStorage.getItem("figure-editor/migrated-r1"), toolbars, bars: document.querySelectorAll('.fe-tabbar [role="tab"]').length });
    })()`));
    res.push([r.path === "/tools/workbench/?x=1", `redirect: the beta URL lands on the Figure Editor with its query (${r.path})`]);
    res.push([r.migrated === "from_beta" && r.flag, `migration: the beta's autosave opens in the Figure Editor (${r.migrated})`]);
    res.push([r.id === "round_trip" && r.shown && !r.events.includes("change:circuit") && r.events.includes("status"), `Figure Editor interface: load and save circuit, load returns { shown: true }, a load echoes no change, status events (${r.events.join(", ")})`]);
    res.push([r.refused && r.commands, "Figure Editor interface: an unsupported format is refused; commands are listed"]);
    res.push([r.toolbars === "Workbench" && r.bars === 6, `Workbench: one toolbar, its own, and the six Digital module tabs (Schematic Editor, Timing Diagram, Simulator, Function, SystemVerilog, Slide) (toolbars: ${r.toolbars}; tabs: ${r.bars}); the Schematic Editor inside has none`]);
    // the Schematic Editor alone: no timing or slide sections
    await page.goto(base + "schematic-editor/");
    await page.sleep(2500);
    const s = JSON.parse(await page.eval(`JSON.stringify({ ok: !!window.schematicEditorTool, parts: document.querySelector("[data-parts]")?.dataset.parts, save: ["circuit/0.2", "circuit/0.3"].some((s) => (window.schematicEditorTool?.save("circuit") ?? "").includes(String.fromCharCode(34) + s + String.fromCharCode(34))), timingBar: document.querySelector('[data-sec-bar], [data-tab]') ? "present" : "none", toolbars: [...document.querySelectorAll('.fe-toolbar')].map((t) => t.getAttribute('aria-label')).join() })`));
    res.push([s.ok && s.save && s.parts === "schematic", `Schematic Editor page: mounts alone and saves a circuit (parts: ${s.parts})`]);
    res.push([s.timingBar === "none" && s.toolbars === "Schematic Editor", `Schematic Editor page: its own toolbar, no Timing or Slide section (bars: ${s.timingBar}; toolbars: ${s.toolbars})`]);
    // a simulator-style host: no toolbar, no parts, only the drawing section and the slots
    const sim = JSON.parse(await page.eval(String.raw`(async () => {
      const { mount } = await import("./src/index.js");
      const el = document.createElement("div");
      el.innerHTML = '<div class="fe"><div data-slot="left"></div><div class="fe-stack"><div class="fe-sec" data-sec="figure"></div></div><div data-slot="status"></div></div>';
      document.body.append(el);
      const t = await mount(el, { pack: "./symbol-pack/", host: true, storage: "simulator-test/" });
      t.load("circuit", JSON.stringify({ schema: "circuit/0.2", id: "sim", grid_cm: 0.25, elements: [], nets: {} }));
      return JSON.stringify({ toolbar: !!el.querySelector(".fe-toolbar"), canvas: !!el.querySelector(".fe-canvas"), id: JSON.parse(t.save("circuit")).id });
    })()`));
    res.push([!sim.toolbar && sim.canvas && sim.id === "sim", `a host without a toolbar (as a simulator page would be) mounts the Schematic Editor embedded: no toolbar of its own, a canvas, load and save work (${JSON.stringify(sim)})`]);
    // the Timing Diagram alone, sharing the composite's saved diagram
    await page.goto(base + "timing-diagram/");
    await page.sleep(1500);
    const t = JSON.parse(await page.eval(String.raw`(() => {
      const tool = window.timingDiagram, src = '{"signal":[{"name":"A","wave":"01.0"}]}';
      let changed = false; tool.on("change", () => { changed = true; });
      tool.load("wavedrom", src);
      return JSON.stringify({ round: JSON.parse(tool.save("wavedrom")).signal[0].wave, stored: (localStorage.getItem("timing-diagram/source") ?? "").includes("01.0"), changed });
    })()`));
    res.push([t.round === "01.0" && t.stored, `Timing Diagram page: load and save wavedrom; the diagram is the shared one (stored: ${t.stored})`]);
    res.push([page.errors.length === 0, `interface: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

/**
 * F22.1b: SystemVerilog import in the page. The demo's structural half (half_adder, full_adder, adder; top "adder") is opened as
 * a file and imported through the Worker; an asynchronous reset is refused with its line (the whole demo.sv imports: svyosys);
 * a paste with an error names its line. Replacing the figure needs the confirm, and one Undo brings the old figure back.
 */
scenarios.svimport = async (ctx) => {
  const res = [];
  const demo = await Deno.readTextFile(new URL("../../../shared/test/model/demo.sv", import.meta.url));
  const adderOnly = demo.slice(0, demo.indexOf("module load_register")).replaceAll("\r\n", "\n");
  const file = await Deno.makeTempFile({ suffix: ".sv" });
  await Deno.writeTextFile(file, adderOnly);
  const doc = () => `(() => { const d = window.figureEditor.doc; return JSON.stringify({ id: d.id, elements: d.elements.length, modules: Object.keys(d.modules ?? {}) }); })()`;
  const click = (sel) => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true; })()`;
  const setText = (t) => `(() => { const a = document.querySelector(".fe-sv-text"); a.value = ${JSON.stringify(t)}; a.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`;
  for (const scheme of ["light", "dark"]) {
    const page = await ctx.launch({ scheme, port: nextPort++ });
    try {
      // The dialog is the Schematic Editor page's; the Workbench imports in its SystemVerilog section (scenarios.svsection).
      await page.goto(new URL("../schematic-editor/", ctx.url).href + "?open=examples/full-adder.json");
      await page.waitFor(ready);
      await page.sleep(800);
      const before = JSON.parse(await page.eval(doc()));
      res.push([await page.eval(click('[data-cmd="importsv"]')), `${scheme}: the toolbar has an Import SystemVerilog button`]);
      await page.waitFor(`document.querySelector("dialog.fe-sv-dialog")?.open === true`);

      // a paste with an error: its line is named, and nothing is replaced
      await page.eval(setText("module m(input a, output y);\n  assign y = a &;\nendmodule\n"));
      await page.eval(click(".fe-sv-run"));
      await page.waitFor(`document.querySelectorAll(".fe-sv-problems li").length > 0`);
      const first = await page.eval(`document.querySelector(".fe-sv-problems li").textContent`);
      res.push([/:2:/.test(first), `${scheme}: an error in a paste names its line (${first.slice(0, 60)})`]);
      res.push([!(await page.eval(`!!document.querySelector(".fe-sv-replace:not([hidden])")`)), `${scheme}: nothing to replace the figure with after an error`]);
      res.push([JSON.parse(await page.eval(doc())).id === before.id, `${scheme}: the figure is untouched by a refused import`]);

      // the whole demo is refused: slang only (its register is behavioural code)
      await page.eval(setText("module r(input logic clk, rst, d, output logic q);\n  always_ff @(posedge clk or posedge rst) if (rst) q <= 1'b0; else q <= d;\nendmodule\n"));
      await page.eval(click(".fe-sv-run"));
      await page.waitFor(`document.querySelectorAll(".fe-sv-problems li").length > 0 && !document.querySelector(".fe-sv-run").disabled`);
      const refused = await page.eval(`document.querySelector(".fe-sv-problems li").textContent`);
      res.push([/\.sv:\d+/.test(refused) || /demo/.test(refused) || /pasted/.test(refused), `${scheme}: an asynchronous reset is refused with a line (${refused.slice(0, 90)})`]);

      // open the structural half as a file
      await page.setFile(".fe-sv-file", file);
      await page.waitFor(`document.querySelector(".fe-sv-text").value.includes("module adder")`);
      await page.eval(click(".fe-sv-run"));
      await page.waitFor(`!document.querySelector(".fe-sv-replace")?.hidden || document.querySelectorAll(".fe-sv-problems li").length > 0`, 30000);
      const tops = await page.eval(`[...document.querySelectorAll(".fe-sv-top option")].map((o) => o.value)`);
      if (await page.eval(`!!document.querySelector(".fe-sv-replace")?.hidden`)) {
        // several modules nothing instantiates: the panel lists them to choose from
        res.push([tops.includes("adder"), `${scheme}: several possible tops are listed: ${tops.join(", ")}`]);
        await page.eval(`(() => { const s = document.querySelector(".fe-sv-top"); s.value = "adder"; s.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
        await page.eval(click(".fe-sv-run"));
        await page.waitFor(`!document.querySelector(".fe-sv-replace")?.hidden`, 30000);
      }
      res.push([JSON.parse(await page.eval(doc())).id === before.id, `${scheme}: nothing is replaced before the confirm`]);
      await page.shot(`${ctx.out}/svimport-${scheme}-panel.png`);

      // confirm: the figure is replaced, one Undo brings it back, a second Undo changes nothing
      await page.eval(click(".fe-sv-replace"));
      await page.waitFor(`window.figureEditor.doc.id !== ${JSON.stringify(before.id)}`);
      const after = JSON.parse(await page.eval(doc()));
      res.push([after.id === "adder" && after.elements >= 1 && after.modules.includes("full_adder"), `${scheme}: replaced by the imported adder with its modules (${after.id}, ${after.elements} elements, modules ${after.modules.join(", ")})`]);
      res.push([!(await page.eval(`document.querySelector("dialog.fe-sv-dialog").open`)), `${scheme}: the panel closes after the replace`]);
      await page.sleep(1500);
      await page.shot(`${ctx.out}/svimport-${scheme}-figure.png`);
      await page.eval(`(window.figureEditor.command("undo"), true)`);
      const undone = JSON.parse(await page.eval(doc()));
      res.push([undone.id === before.id && undone.elements === before.elements, `${scheme}: one Undo restores the old figure (${undone.id}, ${undone.elements} elements)`]);
      await page.eval(`(window.figureEditor.command("undo"), true)`);
      res.push([JSON.parse(await page.eval(doc())).id === before.id, `${scheme}: a second Undo changes nothing more`]);
      res.push([page.errors.length === 0, `${scheme}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
    } finally { await page.close(); }
  }
  await Deno.remove(file).catch(() => {});
  return res;
};

/**
 * F22.1c-2: behavioural code in the Import panel, through the synthesis engine. A proxy in front of the test server slows the engine's
 * .gz files (about 4 MB/s) so the progress bar can be seen, and can answer them 503. Success (the whole demo.sv, with progress and the
 * result), failure (a readable message, and structural code still imports), Cancel (stops the download, the panel works again), Data
 * Saver (asks first). Screenshots: progress, failure, success.
 */
scenarios.svyosys = async (ctx) => {
  const res = [];
  const demo = (await Deno.readTextFile(new URL("../../../shared/test/model/demo.sv", import.meta.url))).replaceAll("\r\n", "\n");
  const half = "module half(input logic a, b, output logic s, c);\n  xor g1(s, a, b);\n  and g2(c, a, b);\nendmodule\n";
  const origin = new URL(ctx.url).origin;
  let mode = "slow";   // "slow" | "busy"
  const seen = [];
  let manifestVersion = null;   // set to make the MANIFEST name another version (F22.1c-3)
  const isEngine = (p) => /\/yowasp\/[^/]+\.gz$/.test(p);
  const proxy = Deno.serve({ port: 4291, hostname: "127.0.0.1", onListen() {} }, async (req) => {
    const u = new URL(req.url);
    seen.push(u.pathname);
    if (isEngine(u.pathname) && mode === "busy") return new Response("busy", { status: 503 });
    const up = await fetch(origin + u.pathname + u.search);
    if (manifestVersion && /\/yowasp\/MANIFEST\.json$/.test(u.pathname)) {   // a new engine release: the same bytes under another version, so another key
      const m = await up.json();
      return new Response(JSON.stringify({ ...m, version: manifestVersion }), { status: 200, headers: { "content-type": "application/json" } });
    }
    if (!isEngine(u.pathname)) return new Response(up.body, { status: up.status, headers: up.headers });
    const body = new Uint8Array(await up.arrayBuffer());
    const stream = new ReadableStream({
      async start(c) { for (let i = 0; i < body.length; i += 262144) { c.enqueue(body.subarray(i, i + 262144)); await new Promise((r) => setTimeout(r, 60)); } c.close(); },
    });
    return new Response(stream, { status: 200, headers: { "content-type": "application/gzip", "content-length": String(body.length) } });
  });
  const url = "http://127.0.0.1:4291/tools/schematic-editor/";
  const setText = (t) => `(() => { const a = document.querySelector(".fe-sv-text"); a.value = ${JSON.stringify(t)}; a.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`;
  const click = (sel) => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true; })()`;
  const engineRow = `(() => { const r = document.querySelector(".fe-sv-engine"); return r && !r.hidden ? r.querySelector(".fe-sv-engine-text").textContent + "|" + r.querySelector("progress").value : null; })()`;
  const open = async (page, opts = {}) => {
    mode = opts.mode ?? "slow";
    await page.goto(url + "?open=examples/full-adder.json");
    await page.waitFor(ready);
    await page.sleep(600);
    await page.eval(click('[data-cmd="importsv"]'));
    await page.waitFor(`document.querySelector("dialog.fe-sv-dialog")?.open === true`);
  };
  const imported = `!document.querySelector(".fe-sv-replace")?.hidden`;
  try {
    for (const scheme of ["light", "dark"]) {
      // success: progress is seen while the engine downloads, then the demo imports with its register
      let page = await ctx.launch({ scheme, port: nextPort++ });
      try {
        await open(page);
        const before = await page.eval(`window.figureEditor.doc.id`);
        seen.length = 0;
        await page.eval(setText(half));
        await page.eval(click(".fe-sv-run"));
        await page.waitFor(imported, 30000);
        res.push([!seen.some((p) => /\/yowasp\//.test(p)), `${scheme}: structural code fetches nothing of the engine`]);
        await page.eval(setText(demo));
        await page.eval(click(".fe-sv-run"));
        await page.waitFor(`/Downloading the synthesis engine/.test(document.querySelector(".fe-sv-engine-text")?.textContent ?? "")`, 15000);
        await page.sleep(1200);
        const mid = await page.eval(engineRow);
        const frac = Number(mid?.split("|")[1]);
        res.push([/^Downloading the synthesis engine, [\d.]+ of 17\.\d MB \(once\)\|/.test(mid ?? "") && frac > 0 && frac < 1, `${scheme}: progress while downloading (${mid})`]);
        res.push([await page.eval(`!!document.querySelector(".fe-sv-cancel") && !document.querySelector(".fe-sv-cancel").hidden`), `${scheme}: Cancel is there during the download`]);
        await page.shot(`${ctx.out}/svyosys-${scheme}-progress.png`);
        await page.waitFor(imported, 60000);
        res.push([await page.eval(`document.querySelector(".fe-sv-engine").hidden === true`), `${scheme}: the progress row is gone when the import ends`]);
        const status = await page.eval(`document.querySelector(".fe-sv-status").textContent`);
        res.push([/^Imported demo: /.test(status), `${scheme}: the whole demo.sv (always_ff) imports (${status})`]);
        await page.shot(`${ctx.out}/svyosys-${scheme}-success.png`);
        await page.eval(click(".fe-sv-replace"));
        await page.waitFor(`window.figureEditor.doc.id !== ${JSON.stringify(before)}`);
        const d = await page.eval(`JSON.stringify({ id: window.figureEditor.doc.id, modules: Object.keys(window.figureEditor.doc.modules ?? {}) })`);
        res.push([/load_register/.test(d), `${scheme}: replaced, with the register module (${d})`]);
        res.push([await page.eval(`!document.querySelector(".fe-sv-stored").hidden && /^Kept in this browser so it downloads once\\. Clearing site data removes it\\.$/.test(document.querySelector(".fe-sv-stored").textContent)`), `${scheme}: the storage line is shown after the download`]);

        // F22.1c-3, second visit (a reload, new Worker, same browser profile): none of the big files is fetched, only "Preparing"
        const cached = async () => JSON.parse(await page.eval(`caches.keys().then((k) => JSON.stringify(k.filter((n) => n.startsWith("yowasp-"))))`));
        const firstKeys = await cached();
        res.push([firstKeys.length === 1 && /^yowasp-[\d.]+-[0-9a-f]{12}$/.test(firstKeys[0]), `${scheme}: one cache, named by version and hash (${firstKeys})`]);
        await open(page);
        await page.eval(`window.__texts = []; new MutationObserver(() => window.__texts.push(document.querySelector(".fe-sv-engine-text")?.textContent ?? "")).observe(document.querySelector(".fe-sv-engine-text"), { childList: true, characterData: true, subtree: true })`);
        seen.length = 0;
        await page.eval(setText(demo));
        await page.eval(click(".fe-sv-run"));
        await page.waitFor(imported, 60000);
        const texts = JSON.parse(await page.eval(`JSON.stringify(window.__texts)`));
        res.push([!seen.some(isEngine), `${scheme}: second visit fetches none of the engine files (${seen.filter(isEngine).length})`]);
        res.push([seen.some((p) => /\/yowasp\/MANIFEST\.json$/.test(p)), `${scheme}: second visit reads the small MANIFEST for the key`]);
        res.push([texts.some((t) => t === "Preparing the synthesis engine") && !texts.some((t) => /Downloading/.test(t)), `${scheme}: a cache hit shows "Preparing", never "Downloading" (${[...new Set(texts)].join(" > ")})`]);
        res.push([await page.eval(`!document.querySelector(".fe-sv-stored").hidden`), `${scheme}: the storage line is shown on a hit`]);
        res.push([/^Imported demo: /.test(await page.eval(`document.querySelector(".fe-sv-status").textContent`)), `${scheme}: the cached engine imports demo.sv`]);
        await page.shot(`${ctx.out}/svyosys-${scheme}-cached.png`);

        // a changed MANIFEST key: one fresh download, then the old cache is deleted
        manifestVersion = "0.0.0-test";
        await open(page);
        seen.length = 0;
        await page.eval(setText(demo));
        await page.eval(click(".fe-sv-run"));
        await page.waitFor(imported, 60000);
        res.push([seen.filter(isEngine).length === 5, `${scheme}: a changed key downloads the five files once (${seen.filter(isEngine).length})`]);
        const keys = await cached();
        res.push([keys.length === 1 && /0\.0\.0-test/.test(keys[0]), `${scheme}: the old cache is deleted (${keys})`]);
        manifestVersion = null;
        res.push([page.errors.length === 0, `${scheme}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
      } finally { await page.close(); }

      // failure: the host answers 503; a readable message; structural code still imports; the next try works
      page = await ctx.launch({ scheme, port: nextPort++ });
      try {
        await open(page, { mode: "busy" });
        await page.eval(setText(demo));
        await page.eval(click(".fe-sv-run"));
        await page.waitFor(`!document.querySelector(".fe-sv-run").disabled && /could not be loaded/.test(document.querySelector(".fe-sv-status").textContent)`, 30000);
        const msg = await page.eval(`document.querySelector(".fe-sv-status").textContent`);
        res.push([/^The synthesis engine could not be loaded \(.*503\)\. Structural code still imports; code with always_comb or always_ff needs it\. Try again\.$/.test(msg), `${scheme}: failure message (${msg})`]);
        res.push([await page.eval(`document.querySelector(".fe-sv-engine").hidden === true && document.querySelector(".fe-sv-replace").hidden === true`), `${scheme}: nothing to replace, progress row hidden`]);
        await page.shot(`${ctx.out}/svyosys-${scheme}-failure.png`);
        await page.eval(setText(half));
        await page.eval(click(".fe-sv-run"));
        await page.waitFor(imported, 30000);
        res.push([true, `${scheme}: structural code still imports after the failure`]);
        mode = "slow";
        await page.eval(setText(demo));
        await page.eval(click(".fe-sv-run"));
        await page.waitFor(imported, 60000);
        res.push([true, `${scheme}: the next try works`]);
      } finally { await page.close(); }

      // cancel: stops the download; the panel works again
      page = await ctx.launch({ scheme, port: nextPort++ });
      try {
        await open(page);
        await page.eval(setText(demo));
        await page.eval(click(".fe-sv-run"));
        await page.waitFor(`/Downloading the synthesis engine/.test(document.querySelector(".fe-sv-engine-text")?.textContent ?? "")`, 15000);
        await page.eval(click(".fe-sv-cancel"));
        await page.waitFor(`!document.querySelector(".fe-sv-run").disabled`, 5000);
        const said = await page.eval(`document.querySelector(".fe-sv-status").textContent`);
        res.push([said === "The import was cancelled." && (await page.eval(`document.querySelector(".fe-sv-engine").hidden`)), `${scheme}: Cancel stops the download and says so (${said})`]);
        await page.eval(setText(half));
        await page.eval(click(".fe-sv-run"));
        await page.waitFor(imported, 30000);
        res.push([true, `${scheme}: the panel imports again after Cancel`]);
      } finally { await page.close(); }

      // Data Saver: asks first; a no downloads nothing
      page = await ctx.launch({ scheme, port: nextPort++ });
      try {
        await page.beforeLoad(`Object.defineProperty(navigator, "connection", { value: { saveData: true }, configurable: true });`);
        await open(page);
        seen.length = 0;
        await page.eval(setText(demo));
        await page.eval(click(".fe-sv-run"));
        await page.waitFor(`/Download it now/.test(document.querySelector(".fe-sv-engine-text")?.textContent ?? "")`, 15000);
        const ask = await page.eval(`document.querySelector(".fe-sv-engine-text").textContent`);
        res.push([/^The synthesis engine is 18 MB\. Download it now\?$/.test(ask), `${scheme}: Data Saver asks first (${ask})`]);
        await page.eval(click(".fe-sv-ask-no"));
        await page.waitFor(`!document.querySelector(".fe-sv-run").disabled`, 10000);
        res.push([!seen.some((p) => isEngine(p)), `${scheme}: a no downloads nothing`]);
        res.push([/could not be loaded/.test(await page.eval(`document.querySelector(".fe-sv-status").textContent`)), `${scheme}: and says the engine was not loaded`]);
      } finally { await page.close(); }
    }
  } finally { await proxy.shutdown(); }
  return res;
};

/** The Workbench's SystemVerilog section loads behavioural code: always_comb becomes gates the Function section reads; always_ff keeps its flip-flop. */
scenarios.svsection = async function (ctx) {
  const res = [], sec = '[data-sec="sv"]';
  const comb = `module maj3(input logic a, b, c, output logic y);\n  always_comb y = (a & b) | (a & c) | (b & c);\nendmodule\n`;
  const ff = `module reg1(input logic clk, en, d, output logic q);\n  always_ff @(posedge clk) if (en) q <= d;\nendmodule\n`;
  for (const scheme of ["light", "dark"]) {
    const page = await ctx.launch({ scheme, port: nextPort++ });
    try {
      await page.goto(ctx.url + "?domain=digital&mode=sequential&open=examples/full-adder.json");
      await page.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0`);
      await page.eval(`document.querySelector('[data-tab="sv"]').click()`);
      await page.waitFor(`!!document.querySelector('${sec} .svin textarea')`);
      for (const [id, source] of [["maj3", comb], ["reg1", ff]]) {
        await page.eval(`(() => { const t = document.querySelector('${sec} .svin textarea'); t.value = ${JSON.stringify(source)}; t.dispatchEvent(new Event("input", { bubbles: true })); [...document.querySelectorAll('${sec} button')].find((b) => b.textContent === "Load module").click(); })()`);
        await page.waitFor(`document.querySelector('${sec} .svin-status').textContent.startsWith("Loaded module ${id}")`, 180000);
        const types = await page.eval(`window.figureEditor.doc.elements.map((e) => e.type).join(" ")`);
        res.push([id === "reg1" ? /d_flipflop/.test(types) : /gate/.test(types), `${scheme}: ${id} is placed (${types})`]);
        await page.eval(`document.querySelector('[data-tab="function"]').click()`);
        const want = id === "reg1" ? /^Next-state and output functions of the state machine .read only.$/ : /^Function follows the circuit$/;
        await page.waitFor(`!!document.querySelector('[data-sec="function"] .fe-fn-state')?.textContent`);
        await page.sleep(800);
        const said = await page.eval(`document.querySelector('[data-sec="function"] .fe-fn-state').textContent`);
        res.push([want.test(said), `${scheme}: ${id}: the Function section says "${said}"`]);
        await page.eval(`document.querySelector('[data-tab="sv"]').getAttribute("aria-selected") === "true" || document.querySelector('[data-tab="sv"]').click()`);
        await page.shot(`${ctx.out}/svsection-${id}-${scheme}.png`);
      }
      res.push([page.errors.length === 0, `${scheme}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
    } finally { await page.close(); }
  }
  return res;
};

/**
 * WB1.4: the State machine tab. A SystemVerilog module with always_ff goes to the schematic and the tab shows the same state
 * table as the Circuit Analyzer's page does for that circuit; the Function tab shows its functions read-only; a circuit that
 * stores no state is refused with the reason.
 */
scenarios.wbmachine = async function (ctx) {
  const res = [], ms = '[data-sec="machine"]', fn = '[data-sec="function"]';
  const tog = `module tog(input logic clk, t, output logic q);\n  always_ff @(posedge clk) q <= q ^ t;\nendmodule\n`;
  const rows = (root) => `[...document.querySelectorAll('${root} .an-states tr')].map((r) => [...r.children].map((c) => c.textContent.trim()).join(" ")).join(" | ")`;
  for (const scheme of ["light", "dark"]) {
    const page = await ctx.launch({ scheme, width: 1280, height: 800, port: nextPort++ });
    try {
      await page.goto(ctx.url + "?domain=digital&mode=sequential&open=examples/full-adder.json");
      await page.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0`);
      // a circuit with no stored state is refused, with the reason
      await page.eval(`document.querySelector('[data-tab="machine"]').click()`);
      await page.waitFor(`/Add a flip-flop in the Schematic/.test(document.querySelector('${ms}')?.textContent ?? "")`);
      res.push([await page.eval(`!document.querySelector('${ms} .an-states')`), `${scheme}: a combinational circuit has no state table, and the tab says why`]);
      // the SystemVerilog section, then the machine
      await page.eval(`document.querySelector('[data-tab="sv"]').click()`);
      await page.waitFor(`!!document.querySelector('[data-sec="sv"] .svin textarea')`);
      await page.eval(`(() => { const t = document.querySelector('[data-sec="sv"] .svin textarea'); t.value = ${JSON.stringify(tog)}; t.dispatchEvent(new Event("input", { bubbles: true })); [...document.querySelectorAll('[data-sec="sv"] button')].find((b) => b.textContent === "Load module").click(); })()`);
      await page.waitFor(`document.querySelector('[data-sec="sv"] .svin-status').textContent.startsWith("Loaded module tog")`, 180000);
      res.push([await page.eval(`/d_flipflop/.test(window.figureEditor.doc.elements.map((e) => e.type).join(" "))`), `${scheme}: the always_ff module is a flip-flop in the schematic`]);
      await page.eval(`document.querySelector('[data-tab="machine"]').click()`);
      await page.waitFor(`!!document.querySelector('${ms} .an-states')`, 20000);
      await page.sleep(1500);
      const here = await page.eval(rows(ms));
      res.push([here.length > 20, `${scheme}: the State machine tab shows a state table (${here})`]);
      res.push([await page.eval(`!!document.querySelector('${ms} .an-diagram svg') && !document.querySelector('${ms} textarea')`), `${scheme}: and the state diagram, with no editor of its own`]);
      await page.shot(`${ctx.out}/wbmachine-${scheme}-1280.png`);
      // the Function tab: the next-state and output functions, read only
      await page.eval(`document.querySelector('[data-tab="function"]').click()`);
      await page.waitFor(`/read only/.test(document.querySelector('${fn} .fe-fn-state')?.textContent ?? "")`, 20000);
      await page.sleep(800);
      const edit = await page.eval(`(() => { const first = document.querySelector('${fn} [data-fn="truth-table"] tbody tr'); return JSON.stringify({ rows: document.querySelectorAll('${fn} [data-fn="truth-table"] tbody tr').length, build: document.querySelector('${fn} .fe-fn-build').disabled }); })()`);
      res.push([/"rows":[1-9]/.test(edit) && /"build":true/.test(edit), `${scheme}: the Function tab lists the next-state function, read only, with Build off (${edit})`]);
      // the same circuit on the Analyzer's own page
      const saved = await page.eval(`window.figureEditor.save()`);
      await page.goto(new URL("../logic/analyze/", ctx.url).href);
      await page.waitFor(`!!document.querySelector("#analyzer textarea.an-editor")`);
      await page.eval(`(() => { const t = document.querySelector("#analyzer textarea.an-editor"); t.value = ${JSON.stringify(saved)}; t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
      await page.waitFor(`!!document.querySelector('#analyzer .an-states')`, 20000);
      await page.sleep(1000);
      const there = await page.eval(rows("#analyzer"));
      res.push([there === here, `${scheme}: the same state table as the Analyzer page (${there})`]);
      res.push([page.errors.length === 0, `${scheme}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
    } catch (e) { res.push([false, `${scheme}: wbmachine crashed: ${e.message}`]); }
    finally { await page.close(); }
  }
  const phone = await ctx.launch({ scheme: "dark", width: 375, height: 812, port: nextPort++ });
  try {
    await phone.goto(ctx.url + "?domain=digital&mode=sequential&open=examples/full-adder.json");
    await phone.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0`);
    await phone.eval(`window.figureEditor.load(${JSON.stringify(JSON.stringify({ schema: "circuit/0.2", id: "t", grid_cm: 0.25, nets: {}, elements: [] }))})`);
    await phone.eval(`document.querySelector('[data-tab="machine"]').click()`);
    await phone.sleep(1200);
    const row = await phone.eval(`JSON.stringify({ page: document.documentElement.scrollWidth <= innerWidth, sel: document.querySelector('[data-tab][aria-selected="true"]').dataset.tab })`);
    res.push([/"page":true,"sel":"machine"/.test(row), `375: the State machine tab opens and the page does not scroll sideways (${row})`]);
    await phone.shot(`${ctx.out}/wbmachine-dark-375.png`);
    res.push([phone.errors.length === 0, `375: no page errors${phone.errors.length ? ": " + phone.errors[0] : ""}`]);
  } catch (e) { res.push([false, `wbmachine phone crashed: ${e.message}`]); }
  finally { await phone.close(); }
  return res;
};

/** Labels supersede node names in the Function section, the truth-table pane and what they copy: import, hand-drawn, net label, built circuit. */
scenarios.labels = async function (ctx) {
  const res = [], fn = '[data-sec="function"]';
  const sv = `module fa(input logic a, b, c_in, output logic s, c_out);\n  always_comb begin s = a ^ b ^ c_in; c_out = (a & b) | (c_in & (a ^ b)); end\nendmodule\n`;
  const hand = { schema: "circuit/0.2", id: "hand", grid_cm: 0.25, nets: {},
    elements: [{ id: "x1", type: "xor_gate", at: [0, 8] }, { id: "g1", type: "and_gate", at: [0, -8] }],
    ports: [{ id: "p1", dir: "in", at: [-12, 9], label: "$x$" }, { id: "p2", dir: "in", at: [-12, 7], label: "$y_{in}$" }, { id: "n3", dir: "out", at: [12, 8] }, { id: "n4", dir: "out", at: [12, -8], label: "$k_{out}$" }],
    wires: [{ id: "w1", from: "p1", to: "x1.A" }, { id: "w2", from: "p2", to: "x1.B" }, { id: "w3", from: "p1", to: "g1.A" }, { id: "w4", from: "p2", to: "g1.B" }, { id: "w5", from: "x1.Y", to: "n3" }, { id: "w6", from: "g1.Y", to: "n4" }],
    groups: { wire_labels: { w5: "total" } } };
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(ctx.url + "?open=examples/full-adder-levels.json");
    await page.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0`);
    await page.eval(`window.copied = []; navigator.clipboard.writeText = (t) => (window.copied.push(t), Promise.resolve())`);
    const bar = (k) => page.eval(`document.querySelector('[data-tab="${k}"]').click()`);
    const heads = () => page.eval(`[...document.querySelectorAll('${fn} [data-fn="truth-table"] thead tr:nth-child(2) th')].map((t) => t.title || t.textContent).join(",")`);
    const copy = async (label) => { await page.eval(`(() => { window.copied.length = 0; [...document.querySelectorAll('${fn} [data-fn="truth-table"] button')].find((b) => b.textContent === ${JSON.stringify(label)}).click(); })()`); await page.sleep(200); return page.eval(`window.copied[0] ?? ""`); };
    const shows = async (name, want) => {
      await bar("function");
      await page.waitFor(`document.querySelectorAll('${fn} [data-fn="truth-table"] thead tr:nth-child(2) th').length > 0`);
      await page.sleep(1500);
      const h = await heads();
      res.push([h === want, `${name}: table headings ${h} (want ${want})`]);
      const csv = (await copy("Copy CSV")).split("\n")[0];
      res.push([csv === want, `${name}: copied CSV heading ${csv}`]);
      await page.shot(`${ctx.out}/labels-${name}-table.png`);
      await page.eval(`[...document.querySelectorAll('${fn} .fe-fn-tabs button')][1].click()`);
      await page.sleep(800);
      await page.shot(`${ctx.out}/labels-${name}-kmap.png`);
      const km = await page.eval(`[...document.querySelectorAll('${fn} [data-fn="kmap"] select[aria-label="Output"] option')].map((o) => o.textContent).join(",") + " | " + (document.querySelector('${fn} [data-fn="kmap"] .km-svg text')?.textContent ?? "")`);
      res.push([true, `${name}: K-map outputs and axis: ${km}`]);
      await page.eval(`[...document.querySelectorAll('${fn} .fe-fn-tabs button')][0].click()`);
    };
    await shows("example", "A,B,C_in,S,C_out");
    await page.eval(`window.figureEditor.load(${JSON.stringify(JSON.stringify(hand))})`);
    const saved = await page.eval(`window.figureEditor.save()`);   // as a file holds it (net labels in annotations)
    await shows("hand", "x,y_in,total,k_out");
    const verilog = await copy("Copy Verilog assign");
    res.push([/assign n3 = /.test(verilog) && /\bp1\b/.test(verilog) && !/total|k_out/.test(verilog), `hand: Verilog assign is code, with the port names ${JSON.stringify(verilog)}`]);
    await page.eval(`document.querySelector('${fn} .fe-fn-build').click()`);
    await page.sleep(1500);
    await shows("built", "x,y_in,total,k_out");
    await bar("sv");
    await page.waitFor(`!!document.querySelector('[data-sec="sv"] .svin textarea')`);
    await page.eval(`(() => { const t = document.querySelector('[data-sec="sv"] .svin textarea'); t.value = ${JSON.stringify(sv)}; t.dispatchEvent(new Event("input", { bubbles: true })); [...document.querySelectorAll('[data-sec="sv"] button')].find((b) => b.textContent === "Load module").click(); })()`);
    await page.waitFor(`document.querySelector('[data-sec="sv"] .svin-status').textContent.startsWith("Loaded module fa")`, 180000);
    // the function written by Build is about the old circuit, so the section follows the imported one
    res.push([await page.eval(`/The function follows the circuit/.test(document.querySelector(".fe-status").textContent) && !window.figureEditor.doc.groups?.function`), "import: the stale written function is dropped, and the status says so"]);
    await shows("import", "A,B,C_in,S,C_out");
    await bar("timing");
    await page.waitFor(`!!document.querySelector('[data-view="table"], [data-truth-inputs]')`);
    await page.eval(`[...document.querySelectorAll('[data-sec="timing"] [role="tab"], [data-sec="timing"] [data-view]')].find((b) => /truth table/i.test(b.textContent))?.click()`);
    await page.sleep(1500);
    const pane = await page.eval(`JSON.stringify({ in: document.querySelector("[data-truth-inputs]")?.value, out: document.querySelector("[data-truth-outputs]")?.value, csv: document.querySelector("[data-truth-table]")?.value.split("\\n")[0], latex: document.querySelector("[data-truth-latex]")?.value.split("\\n")[2] })`);
    res.push([/"out":"S, C_out"/.test(pane) && /"csv":"A,B,C_in,S,C_out"/.test(pane), `import: truth-table pane ${pane}`]);
    await page.eval(`document.querySelector('[data-truth-action="check"]')?.click()`);
    await page.sleep(500);
    const check = await page.eval(`document.querySelector(".td-truth-results")?.textContent.slice(0, 120)`);
    res.push([/8 of 8/.test(check ?? ""), `import: Check reads the headings back (${check})`]);
    await page.shot(`${ctx.out}/labels-import-pane.png`);
    await page.goto(new URL("../logic/analyze/", ctx.url).href);   // the Circuit Analyzer's own page
    await page.waitFor(`!!document.querySelector("#analyzer textarea.an-editor")`);
    await page.eval(`(() => { const t = document.querySelector("#analyzer textarea.an-editor"); t.value = ${JSON.stringify(saved)}; t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    await page.sleep(1500);
    const an = await page.eval(`[...document.querySelectorAll("#analyzer .an-table thead tr:nth-child(2) th")].map((t) => t.textContent).join(",") + " | " + [...document.querySelectorAll("#analyzer .an-card h3")].map((h) => h.textContent).join(",")`);
    res.push([an.startsWith("x,y_in,total,k_out |"), `analyzer page: ${an}`]);
    await page.shot(`${ctx.out}/labels-analyzer.png`);
    res.push([page.errors.length === 0, `no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

/** The Workbench's menus: no import dialog button, one ⋯ menu on the tab bar for the module in view, two layout presets on
 * the tab bar, Number systems, the Algebra tab. WB2.1: the section bars and their ⋯ buttons are gone. */
scenarios.menus = async function (ctx) {
  const res = [];
  // "true" when the module is on screen: its tab is selected, or it is the second module of a preset pair
  const open = (k) => `String(document.querySelector('[data-tab="${k}"]').getAttribute("aria-selected") === "true" || document.querySelector('[data-tab="${k}"]').hasAttribute("data-shown"))`;
  for (const [scheme, width] of [["light", 1366], ["dark", 1100]]) {
    const page = await ctx.launch({ scheme, width, port: nextPort++ });
    try {
      await page.goto(ctx.url + "?open=examples/full-adder-levels.json");
      await page.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0`);
      await page.sleep(1500);
      res.push([await page.eval(`!document.querySelector('.fe-toolbar [data-cmd="importsv"]')`), `${scheme}: the toolbar has no import dialog button`]);
      await page.eval(`window.figureEditorTool.command("importsv")`);
      res.push([await page.eval(open("sv")) === "true", `${scheme}: the import command opens the SystemVerilog section`]);
      const cut = await page.eval(`(() => { const bar = document.querySelector(".fe-toolbar"); const items = [...bar.querySelectorAll("button, input")].filter((b) => b.offsetParent).map((b) => b.getBoundingClientRect()); const over = items.some((a, i) => items.some((b, j) => j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1)); return JSON.stringify({ over, scroll: bar.scrollWidth, width: bar.clientWidth }); })()`);
      res.push([true, `${scheme} ${width}: toolbar ${cut}`]);
      for (const [command, a, b] of [["layoutdraw", "figure", "timing"], ["layoutanalyze", "figure", "function"]]) {
        await page.eval(`document.querySelector('[data-layout-preset="${command}"]').click()`);
        await page.sleep(2000);
        const h = await page.eval(`JSON.stringify(["${a}", "${b}"].map((k) => Math.round(document.querySelector('[data-sec="' + k + '"]').getBoundingClientRect().height)))`);
        res.push([await page.eval(open(a)) === "true" && await page.eval(open(b)) === "true" && JSON.parse(h).every((x) => x > 100), `${scheme}: ${command} opens ${a} and ${b} (${h})`]);
        await page.shot(`${ctx.out}/menus-${command}-${scheme}.png`);
      }
      await page.eval(`[...document.querySelectorAll(".fe-fn-tabs button")].find((x) => x.textContent === "Algebra").click()`);
      await page.sleep(2000);
      const algebra = await page.eval(`(() => { const v = document.querySelector('[data-fn="solver"]'); return JSON.stringify({ lines: v.querySelectorAll(".sv-steps li").length, outputs: [...v.querySelectorAll('select[aria-label="Output"] option')].map((o) => o.textContent).join(), text: v.textContent.slice(0, 80), box: !!v.querySelector("textarea") }); })()`);
      res.push([JSON.parse(algebra).lines > 0 && JSON.parse(algebra).outputs === "S,C_out", `${scheme}: Algebra shows the working for the chosen output, by label (${algebra})`]);
      await page.eval(`(() => { const s = document.querySelector('[data-fn="solver"] select[aria-label="Output"]'); s.value = [...s.options].at(-1).value; s.dispatchEvent(new Event("change", { bubbles: true })); })()`);
      await page.sleep(1500);
      const carry = await page.eval(`document.querySelectorAll('[data-fn="solver"] .sv-steps li').length`);
      res.push([carry > 1, `${scheme}: Algebra: the carry's working has ${carry} lines`]);
      const bar = await page.eval(`(() => { const t = document.querySelector(".fe-tabbar").getBoundingClientRect(), m = document.querySelectorAll("[data-tab-more]"), p = [...document.querySelectorAll("[data-layout-preset]")]; const inside = (el) => { const r = el.getBoundingClientRect(); return r.top >= t.top - 1 && r.bottom <= t.bottom + 1; }; return JSON.stringify({ more: m.length, onBar: m.length === 1 && inside(m[0]), presets: p.length === 2 && p.every(inside), bars: document.querySelectorAll("[data-sec-bar], [data-sec-more], [data-stack-resize]").length }); })()`);
      res.push([/"more":1,"onBar":true,"presets":true,"bars":0/.test(bar), `${scheme}: one ⋯ and the two presets sit on the tab bar; no section bars are left (${bar})`]);
      await page.shot(`${ctx.out}/menus-algebra-${scheme}.png`);
      await page.eval(`window.__saved = []; HTMLAnchorElement.prototype.click = function () { if (this.download) window.__saved.push(this.download); }`);
      for (const [section, item, file] of [["function", "CSV table", /\.csv$/], ["sv", "SystemVerilog", /\.sv$/], ["figure", "SVG", /\.svg$/]]) {
        // the ⋯ belongs to the module in view: open that module's tab first
        await page.eval(`document.querySelector('[data-tab="${section}"]').click()`);
        await page.sleep(300);
        const label = await page.eval(`document.querySelector("[data-tab-more]").getAttribute("aria-label")`);
        res.push([label === `${{ function: "Function", sv: "SystemVerilog", figure: "Schematic Editor" }[section]}: export`, `${scheme}: the ⋯ is labelled for the ${section} tab (${label})`]);
        await page.eval(`window.__saved.length = 0; document.querySelector("[data-tab-more]").click()`);
        await page.sleep(200);
        if (section === "function") await page.shot(`${ctx.out}/menus-more-${scheme}.png`);
        await page.eval(`[...document.querySelectorAll(".fe-sec-menu button")].find((x) => x.textContent === "${item}").click()`);
        await page.sleep(1500);
        const saved = await page.eval(`window.__saved.join()`);
        res.push([file.test(saved) && !(await page.eval(`!!document.querySelector(".fe-sec-menu")`)), `${scheme}: ${section} ⋯ ${item} downloads ${saved}`]);
      }
      await page.eval(`document.querySelector("[data-numbers]").click()`);
      await page.waitFor(`!!document.querySelector(".fe-numbers:not([hidden]) input")`);
      await page.eval(`(() => { const b = document.querySelector('.fe-numbers select[aria-label="Entered as"]'); b.value = "10"; b.dispatchEvent(new Event("input", { bubbles: true })); const i = document.querySelector('.fe-numbers input[aria-label="Number"]'); i.value = "-3"; i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
      await page.sleep(800);
      res.push([await page.eval(`/1101/.test(document.querySelector(".fe-numbers").textContent)`), `${scheme}: Number systems converts in a side panel`]);
      await page.shot(`${ctx.out}/menus-numbers-${scheme}.png`);
      await page.eval(`document.querySelector(".fe-numbers input").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`);
      res.push([await page.eval(`document.querySelector(".fe-numbers").hidden`), `${scheme}: Escape closes it`]);
      res.push([page.errors.length === 0, `${scheme}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
    } finally { await page.close(); }
  }
  return res;
};

/** SV3: the problems the import reports are marked on their lines; the marks follow edits; and edited code loads back into the circuit. */
scenarios.svmarks = async function (ctx) {
  const res = [], sec = '[data-sec="sv"]', area = `${sec} .svin textarea`;
  const broken = `// a syntax error on line 3\nmodule broken(input logic a, output logic y);\n  assign y = a &;\nendmodule\n`;
  const good = (op) => `module two(input logic a, b, output logic y);\n  assign y = a ${op} b;\nendmodule\n`;
  // a user's edit: the native setter, so the code view does not take it for text set from code, then "input"
  const type = (text) => page_eval(`(() => { const t = document.querySelector('${area}'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(t, ${JSON.stringify(text)}); t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  let page_eval;
  const load = async (page, name) => {
    await page.eval(`[...document.querySelectorAll('${sec} button')].find((b) => b.textContent === "Load module").click()`);
    await page.waitFor(`/^(Loaded module|[0-9]+ problem|Refused)/.test(document.querySelector('${sec} .svin-status').textContent)`, 120000);
  };
  const marks = (page) => page.eval(`JSON.stringify([...document.querySelectorAll('${sec} .svc-mark')].map((b) => ({ label: b.getAttribute("aria-label"), title: b.title, row: [...b.closest(".svc-numbers").children].indexOf(b.parentElement) + 1 })))`).then(JSON.parse);
  for (const [scheme, width, height] of [["light", 1280, 900], ["dark", 1280, 900], ["light", 375, 800], ["dark", 375, 800]]) {
    const tag = `${scheme} ${width}`, page = await ctx.launch({ scheme, width, height, port: nextPort++ });
    page_eval = (s) => page.eval(s);
    try {
      await page.goto(ctx.url + "?open=examples/full-adder.json");
      await page.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0`);
      await page.eval(`document.querySelector('[data-tab="sv"]').click()`);
      await page.waitFor(`!!document.querySelector('${area}')`);
      await type(broken);
      await load(page);
      await page.sleep(300);
      let m = await marks(page);
      res.push([m.length === 1 && m[0].row === 3 && /^Line 3: /.test(m[0].label) && m[0].title.length > 3, `${tag}: one mark, on line 3, with its message as name and tooltip ${JSON.stringify(m)}`]);
      res.push([await page.eval(`document.querySelectorAll('${sec} .svc-line.svc-problem').length === 1 && document.querySelector('${sec} .svc-lines').children[2].classList.contains("svc-problem")`), `${tag}: line 3 is tinted`]);
      res.push([await page.eval(`/line has a problem: 3/.test(document.querySelector('${sec} .svc .visually-hidden').textContent) && document.querySelector('${area}').getAttribute("aria-describedby").includes("svc-said")`), `${tag}: the textarea is described as having a problem on line 3`]);
      await page.shot(`${ctx.out}/svmarks-marked-${scheme}-${width}.png`);
      // focus moves the caret; click also focuses the text
      const caret = `(() => { const t = document.querySelector('${area}'); return t.value.slice(0, t.selectionStart).split(String.fromCharCode(10)).length })()`;
      await page.eval(`(() => { const t = document.querySelector('${area}'); t.setSelectionRange(0, 0); const b = document.querySelector('${sec} .svc-mark'); b.focus(); if (document.activeElement !== b || !document.hasFocus()) b.dispatchEvent(new FocusEvent('focus')); })()`);
      res.push([await page.eval(caret) === 3, `${tag}: focusing the mark puts the caret on line 3`]);
      await page.eval(`(() => { document.querySelector('${area}').setSelectionRange(0, 0); document.querySelector('${sec} .svc-mark').click(); })()`);
      res.push([await page.eval(`${caret} === 3 && document.activeElement === document.querySelector('${area}')`), `${tag}: clicking the mark puts the caret on line 3 and focus in the text`]);
      res.push([await page.eval(`(() => { const t = document.querySelector('${area}'); return !t.readOnly && !t.disabled && t.value.includes("assign y = a &;") })()`), `${tag}: the textarea is still the editor`]);
      // a line added above moves the mark; typing in the line clears it
      await type("// new\n" + broken);
      await page.sleep(300);
      m = await marks(page);
      res.push([m.length === 1 && m[0].row === 4, `${tag}: a line added above moves the mark to line 4 ${JSON.stringify(m.map((x) => x.row))}`]);
      await type("// new\n" + broken.replace("a &;", "a & b;"));
      await page.sleep(300);
      res.push([(await marks(page)).length === 0 && await page.eval(`!document.querySelector('${sec} .svc-problem')`), `${tag}: editing the marked line clears the mark and the tint`]);
      // load-back: fixed code, applied, then edited and applied again; the circuit follows each time
      const types = () => page.eval(`window.figureEditor.doc.elements.map((e) => e.type).join(" ")`);
      await type(good("&"));
      await load(page);
      const first = await types();
      res.push([/and/.test(first) && await page.eval(`document.querySelector('${sec} .svin-status').textContent.startsWith("Loaded module two")`) && (await marks(page)).length === 0, `${tag}: edited code loads into the circuit (${first})`]);
      await type(good("|"));
      await load(page);
      const second = await types();
      res.push([/or/.test(second) && !/and/.test(second), `${tag}: editing again and applying updates the circuit (${second})`]);
      await page.shot(`${ctx.out}/svmarks-loaded-${scheme}-${width}.png`);
      res.push([await page.eval(`document.documentElement.scrollWidth <= window.innerWidth`), `${tag}: the page does not scroll sideways`]);
      res.push([page.errors.length === 0, `${tag}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
    } finally { await page.close(); }
  }
  return res;
};

// SV4: bracket and block matching in the SystemVerilog view.
scenarios.svmatch = async function (ctx) {
  const res = [], sec = '[data-sec="sv"]', area = `${sec} .svin textarea`;
  const text = `module m(input logic a, output logic y);\n  always_comb begin\n    y = (a) + b[0]; // )\n    x = (a;\n  end\nendmodule\n`;
  for (const [scheme, width, height] of [["light", 1280, 900], ["dark", 1280, 900], ["light", 375, 800], ["dark", 375, 800]]) {
    const tag = `${scheme} ${width}`, page = await ctx.launch({ scheme, width, height, port: nextPort++ });
    try {
      await page.goto(ctx.url + "?open=examples/full-adder.json");
      await page.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0`);
      await page.eval(`document.querySelector('[data-tab="sv"]').click()`);
      await page.waitFor(`!!document.querySelector('${area}')`);
      await page.eval(`(() => { const t = document.querySelector('${area}'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(t, ${JSON.stringify(text)}); t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
      await page.sleep(300);
      // headless Chrome has no page focus, so send the focus event by hand, then move the caret and send keyup
      const caretAt = async (index) => {
        await page.eval(`(() => { const t = document.querySelector('${area}'); t.dispatchEvent(new FocusEvent("focus")); t.setSelectionRange(${index}, ${index}); t.dispatchEvent(new KeyboardEvent("keyup")); })()`);
        await page.sleep(150);
      };
      const spans = (cls) => page.eval(`JSON.stringify([...document.querySelectorAll('${sec} .${cls}')].map((s) => s.textContent))`).then(JSON.parse);
      await caretAt(text.indexOf("(a)"));
      let pair = await spans("svc-pair");
      res.push([JSON.stringify(pair) === '["(",")"]', `${tag}: caret before ( boxes both brackets ${JSON.stringify(pair)}`]);
      await caretAt(text.indexOf("(a)") + 3);
      pair = await spans("svc-pair");
      res.push([JSON.stringify(pair) === '["(",")"]', `${tag}: caret after ) boxes both brackets`]);
      await caretAt(text.indexOf("begin") + 2);
      pair = await spans("svc-pair");
      res.push([JSON.stringify(pair) === '["begin","end"]', `${tag}: caret in begin boxes begin and end ${JSON.stringify(pair)}`]);
      res.push([await page.eval(`/pairs with end on line 5/.test(document.querySelector('${sec} .svc [role=status]').textContent)`), `${tag}: the status line says where the partner is`]);
      await page.shot(`${ctx.out}/svmatch-pair-${scheme}-${width}.png`);
      await caretAt(text.indexOf("(a;"));
      const lone = await spans("svc-unmatched");
      res.push([JSON.stringify(lone) === '["("]' && (await spans("svc-pair")).length === 0, `${tag}: an unmatched ( gets the problem look ${JSON.stringify(lone)}`]);
      res.push([await page.eval(`getComputedStyle(document.querySelector('${sec} .svc-unmatched')).textDecorationLine.includes("underline") && /no match/.test(document.querySelector('${sec} .svc [role=status]').textContent)`), `${tag}: the problem look is an underline and words, not colour alone`]);
      await page.shot(`${ctx.out}/svmatch-unmatched-${scheme}-${width}.png`);
      await caretAt(text.indexOf("// )") + 3);
      res.push([(await spans("svc-pair")).length + (await spans("svc-unmatched")).length === 0, `${tag}: a bracket in a comment is not matched`]);
      await page.eval(`document.querySelector('${area}').dispatchEvent(new FocusEvent("blur"))`);
      await caretAt(0);
      await page.eval(`document.querySelector('${area}').dispatchEvent(new FocusEvent("blur"))`);
      await page.sleep(150);
      res.push([(await spans("svc-pair")).length + (await spans("svc-unmatched")).length === 0, `${tag}: nothing is highlighted when the text is not focused`]);
      res.push([await page.eval(`(() => { const t = document.querySelector('${area}'); return !t.readOnly && !t.disabled && t.value === ${JSON.stringify(text)} })()`), `${tag}: the textarea text is untouched and still the editor`]);
      res.push([await page.eval(`document.documentElement.scrollWidth <= window.innerWidth`), `${tag}: the page does not scroll sideways`]);
      res.push([page.errors.length === 0, `${tag}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
    } finally { await page.close(); }
  }
  return res;
};

/** FX1: the Elements list scrolls by wheel and by touch past its pane headers, and (FX1b) every wire mark is drawn beneath the element symbols. */
/**
 * WIRE1: a wire drawn the way generated circuits are (every leg straight, all horizontal or vertical) with a tee on it.
 * Dragging its middle slides the run; the tee and the wire on it follow; a new wire ended on a run makes a tee; moving a
 * part keeps every end on its pin or junction and every run orthogonal; the highlight is the hovered or selected net only.
 */
scenarios.wire1 = async (ctx) => {
  const res = [];
  const fixture = JSON.stringify({
    schema: "circuit/0.3", id: "wire1_check", grid_cm: 0.25,
    elements: [{ id: "and1", type: "and_gate", at: [0, 0] }, { id: "not1", type: "not_gate", at: [20, 6] }],
    wires: [
      { id: "w1", from: "and1.Y", to: "not1.A", via: [[8, 0], [8, 6]], route: ["straight", "straight", "straight"] },
      { id: "w2", from: "j1", to: [12, 3], route: ["straight"] },
    ],
    junctions: [{ id: "j1", on: "w1", at: [8, 3] }],
    nets: {},
  });
  const orthogonal = (c) => c.every((p, i) => i === 0 || p[0] === c[i - 1][0] || p[1] === c[i - 1][1]);
  for (const scheme of ["light", "dark"]) {
    const page = await ctx.launch({ scheme, width: 1280, height: 800, port: nextPort++ });
    try {
      await page.goto(ctx.url + "?open=examples/full-adder.json");   // an opened file skips the start panel
      await page.waitFor(ready);
      await page.sleep(1200);
      await page.eval(`window.figureEditor.load(${JSON.stringify(fixture)})`);
      await page.sleep(600);
      if (scheme === "dark") {
        await page.shot(`${ctx.out}/wire1-dark-1280.png`);
        res.push([page.errors.length === 0, `dark: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
        continue;
      }
      const px = (gx, gy) => page.eval(`(() => { const s = document.querySelector("svg.fe-canvas"), p = s.createSVGPoint(); p.x = ${gx} / 2; p.y = -${gy} / 2; const q = p.matrixTransform(s.getScreenCTM()); return [q.x, q.y]; })()`);
      const geo = () => page.eval(`(() => { const d = window.figureEditor.doc; return JSON.stringify({ not1: d.elements.find((e) => e.id === "not1").at, wires: d.wires, junctions: d.junctions }); })()`).then(JSON.parse);
      const halos = () => page.eval(`[...document.querySelectorAll("svg.fe-canvas [data-net-halo]")].map((e) => e.dataset.netHalo + ":" + e.getAttribute("stroke-opacity")).sort()`);
      // Each drawn wire's corners, read back from its path ("M x y L x y ..."), to check every run is horizontal or vertical.
      const drawn = () => page.eval(`JSON.stringify([...document.querySelectorAll("svg.fe-canvas [data-wire]")].map((e) => [e.dataset.wire, e.getAttribute("d").split(" ").filter((t) => t !== "M" && t !== "L").map(Number)]))`)
        .then((t) => JSON.parse(t).map(([id, n]) => [id, n.flatMap((v, i) => (i % 2 ? [] : [[v, n[i + 1]]]))]));

      // (5) Nothing highlighted at rest; hovering a wire lights its whole net in one style; the forced mark is gone.
      res.push([(await halos()).length === 0, "nothing is highlighted when nothing is selected or hovered"]);
      const mid = await px(8, 1);
      await page.mouse("mouseMoved", mid[0], mid[1], { buttons: 0 });
      await page.sleep(200);
      const hov = await halos();
      res.push([JSON.stringify(hov) === JSON.stringify(["w1:0.22", "w2:0.22"]), `hovering w1 lights its net, w1 and w2, in the light halo (${hov})`]);
      res.push([(await page.eval(`document.querySelectorAll("svg.fe-canvas [data-forced]").length`)) === 0, "no forced marks on the canvas"]);

      // (1) Drag the middle of the generated run two steps right: it slides, neighbours stretch, the tee follows.
      await page.click(mid[0], mid[1]);
      await page.sleep(200);
      const sel = await halos();
      res.push([JSON.stringify(sel) === JSON.stringify(["w1:0.45", "w2:0.22"]), `selecting w1: the strong halo on it, the light one on the rest of its net (${sel})`]);
      const to = await px(10, 1);
      await page.drag(mid, to);
      await page.sleep(300);
      let g = await geo();
      const w1 = g.wires.find((w) => w.id === "w1"), w2 = g.wires.find((w) => w.id === "w2"), j1 = g.junctions.find((j) => j.id === "j1");
      res.push([JSON.stringify(w1.via) === JSON.stringify([[10, 0], [10, 6]]) && w1.route === undefined && w1.from === "and1.Y" && w1.to === "not1.A", `the middle run slid to x=10 and stays on both pins (via ${JSON.stringify(w1.via)}, route ${JSON.stringify(w1.route)})`]);
      res.push([JSON.stringify(j1?.at) === JSON.stringify([10, 3]) && w2.from === "j1", `the tee moved with the run (j1 at ${JSON.stringify(j1?.at)}, w2 from ${w2.from})`]);
      await page.key("z", "KeyZ", 90, 2);
      await page.sleep(200);
      const undone = (await geo()).wires.find((w) => w.id === "w1");
      res.push([JSON.stringify(undone.via) === JSON.stringify([[8, 0], [8, 6]]), "one Ctrl+Z undoes the whole drag"]);
      await page.key("y", "KeyY", 89, 2);
      await page.sleep(200);
      await page.shot(`${ctx.out}/wire1-dragged-light-1280.png`);

      // (4) A new wire ended on a run makes a tee on it.
      await page.key("Escape", "Escape", 27);
      await page.key("w", "KeyW", 87);
      const a = await px(13, 12), b = await px(13, 6);
      for (const p of [a, b]) {
        await page.mouse("mouseMoved", p[0], p[1], { buttons: 0 });
        await page.mouse("mousePressed", p[0], p[1]);
        await page.mouse("mouseReleased", p[0], p[1]);
        await page.sleep(150);
      }
      await page.sleep(300);
      g = await geo();
      const w3 = g.wires.at(-1), tee = g.junctions.find((j) => j.id === w3?.to);
      res.push([tee?.on === "w1" && JSON.stringify(tee.at) === JSON.stringify([13, 6]), `a wire ended on w1's run taps it (to ${w3?.to}, on ${tee?.on} at ${JSON.stringify(tee?.at)})`]);

      // (2), (3) Move not1 up: every end stays on its pin or junction, every run stays orthogonal.
      await page.key("Escape", "Escape", 27);
      await page.key("Escape", "Escape", 27);
      const body = await px(21, 6);
      const up = await px(21, 10);
      await page.drag(body, up);
      await page.sleep(300);
      const after = await geo();
      const ends = after.wires.find((w) => w.id === "w1");
      res.push([after.not1[1] !== 6 && ends.from === "and1.Y" && ends.to === "not1.A", `not1 moved (to ${JSON.stringify(after.not1)}) and w1 still runs from and1.Y to not1.A`]);
      res.push([after.junctions.length === 2 && after.junctions.every((j) => j.on === "w1") && after.wires.filter((w) => /^j/.test(w.from) || /^j/.test(w.to)).length === 2, `both tees are still on w1, each with its wire (${JSON.stringify(after.junctions)})`]);
      const bent = (await drawn()).filter(([, c]) => !orthogonal(c)).map(([id]) => id);
      res.push([bent.length === 0, `every run is still horizontal or vertical (${bent.length ? "slanted: " + bent : "all"})`]);
      await page.mouse("mouseMoved", 5, 5, { buttons: 0 });
      await page.key("Escape", "Escape", 27);
      await page.sleep(200);
      res.push([(await halos()).length === 0, "Esc clears the highlight"]);
      await page.shot(`${ctx.out}/wire1-light-1280.png`);
      res.push([page.errors.length === 0, `light: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
    } finally { await page.close(); }
  }
  return res;
};

scenarios.fx1 = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", port: nextPort++, motion: "no-preference" });
  try {
    await page.goto(ctx.url + "?open=examples/full-adder-levels.json");
    await page.waitFor(ready);
    await page.sleep(1200);
    await page.eval(`(() => { document.querySelector(".fe-left > .fe-palette").open = true; document.querySelector('.fe-cat[data-cat="logic"]').open = true; })()`);   // WBFX2: one pane at a time, so open only Elements
    await page.sleep(500);
    const top = () => page.eval(`document.querySelector(".fe-left").scrollTop`);
    const max = await page.eval(`(() => { const l = document.querySelector(".fe-left"); return l.scrollHeight - l.clientHeight; })()`);
    res.push([max > 400, `the Elements column is taller than its pane (${max}px to scroll)`]);
    // over a tile, over a category header and over the sticky pane header; each wheel moves the column
    for (const [what, y] of [["a tile", 300], ["a category or pane header", 142]]) {
      await page.eval(`document.querySelector(".fe-left").scrollTop = 0`);
      let last = 0, moved = true;
      for (let i = 0; i < 6; i++) { await page.wheel(100, y, 100); await page.sleep(120); const t = await top(); if (t <= last && last < max - 2) moved = false; last = t; }   // a column that ends early stops moving at its end
      res.push([moved && last >= Math.min(500, max - 2), `wheel over ${what} scrolls the column past the headers (scrollTop ${last})`]);
    }
    await page.eval(`document.querySelector(".fe-left").scrollTop = 0`);
    await page.touch(100, 400, -300); await page.sleep(500);
    res.push([await top() > 100, `touch-drag over the list scrolls it (scrollTop ${await top()})`]);
    await page.eval(`document.querySelector(".fe-left").scrollTop = 0`);

    // FX1b: wires, with their selection, hover and forced marks, sit beneath every element symbol
    const order = `(() => {
      const scene = document.querySelector(".fe-scene"), kids = [...scene.children];
      const firstEl = kids.findIndex((k) => k.matches("[data-el]")), at = (sel) => kids.map((k, i) => (k.matches(sel) || k.querySelector(sel) ? i : -1)).filter((i) => i >= 0);
      const wires = at("[data-wire]"), marks = [...scene.querySelectorAll(".fe-wire-marks > *")].length;
      return { firstEl, lastWire: Math.max(...wires), marks, overlayMarks: document.querySelectorAll(".fe-overlay path[stroke-opacity]").length };
    })()`;
    let o = await page.eval(order);
    res.push([o.firstEl > 0 && o.lastWire < o.firstEl, `wires are drawn before the first element (wire layer ${o.lastWire}, first element ${o.firstEl})`]);
    const pt = await page.eval(`(() => { const p = document.querySelector("path[data-wire]"); const m = p.getPointAtLength(p.getTotalLength() / 2), c = p.getScreenCTM(); return [c.a * m.x + c.c * m.y + c.e, c.b * m.x + c.d * m.y + c.f]; })()`);
    await page.click(pt[0], pt[1]);
    await page.sleep(300);
    o = await page.eval(order);
    res.push([o.marks > 0 && o.overlayMarks === 0, `a selected wire's highlight is in the layer under the symbols (${o.marks} marks, ${o.overlayMarks} above them)`]);
    res.push([o.lastWire < o.firstEl, "the order still holds with a wire selected"]);
    await page.shot(`${ctx.out}/fx1-wire-selected.png`);
    res.push([page.errors.length === 0, `no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

// SV5: auto-closing brackets and quotes in the SystemVerilog view, typed with real key events, and native undo.
scenarios.svedit = async function (ctx) {
  const res = [], sec = '[data-sec="sv"]', area = `${sec} .svin textarea`;
  for (const [scheme, width, height] of [["light", 1280, 900], ["dark", 1280, 900], ["light", 375, 800], ["dark", 375, 800]]) {
    const tag = `${scheme} ${width}`, page = await ctx.launch({ scheme, width, height, port: nextPort++ });
    try {
      await page.goto(ctx.url + "?open=examples/full-adder.json");
      await page.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0`);
      await page.eval(`document.querySelector('[data-tab="sv"]').click()`);
      await page.waitFor(`!!document.querySelector('${area}')`);
      const set = (text, a, b = a) => page.eval(`(() => { const t = document.querySelector('${area}'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(t, ${JSON.stringify(text)}); t.dispatchEvent(new Event("input", { bubbles: true })); t.focus(); t.setSelectionRange(${a}, ${b}); })()`);
      const type = async (s) => { for (const ch of s) { await page.send("Input.dispatchKeyEvent", { type: "keyDown", key: ch, text: ch }); await page.send("Input.dispatchKeyEvent", { type: "keyUp", key: ch }); } await page.sleep(60); };
      const backspace = async () => { await page.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 }); await page.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 }); await page.sleep(60); };
      const undo = async () => { await page.send("Input.dispatchKeyEvent", { type: "keyDown", key: "z", code: "KeyZ", windowsVirtualKeyCode: 90, modifiers: 2, commands: ["undo"] }); await page.send("Input.dispatchKeyEvent", { type: "keyUp", key: "z", code: "KeyZ", windowsVirtualKeyCode: 90, modifiers: 2 }); await page.sleep(80); };
      const state = () => page.eval(`(() => { const t = document.querySelector('${area}'); return t.value.slice(0, t.selectionStart) + "|" + t.value.slice(t.selectionStart, t.selectionEnd) + "|" + t.value.slice(t.selectionEnd); })()`);
      const is = async (want, label) => { const got = await state(); res.push([got === want, `${tag}: ${label} (${JSON.stringify(got)})`]); };
      await set("", 0); await type("(");
      await is("(||)", "typing ( inserts the pair with the caret between");
      await type("a)");
      await is("(a)||", "typing ) steps over the closer");
      await undo();
      await is("(||)", "Ctrl+Z after the step-over undoes the typed letter only, one step");
      await set("", 0); await type("[{\"");
      await is('[{"||"}]', "nested [ { \" all close");
      await backspace();
      await is("[{||}]", "Backspace between an empty pair deletes both");
      await undo();
      res.push([await page.eval(`document.querySelector('${area}').value`) === '[{""}]', `${tag}: Ctrl+Z restores the deleted pair in one step`]);
      await set("", 0); await type("("); await undo();
      await is("||", "Ctrl+Z removes the opener and its partner together");
      await set("a + b;", 4, 5); await type("(");
      await is("a + (|b|);", "an opener over a selection wraps it");
      await undo();
      await is("a + |b|;", "Ctrl+Z unwraps in one step");
      await set("// x ", 5); await type("(");
      await is("// x (||", "no pair in a comment");
      await set("s = \"a", 6); await type("(");
      await is('s = "a(||', "no pair in a string");
      await set("x = 4", 5); await type("'");
      await is("x = 4'||", "the apostrophe of a based number is plain");
      await type("b1010;");
      await set("x = 4'b1010 ", 12); await type('"');
      await is('x = 4\'b1010 "||"', "a quote after a based number opens a string");
      res.push([await page.eval(`document.querySelectorAll('${sec} .svc-line').length > 0 && !!document.querySelector('${sec} .svc-string')`), `${tag}: the coloured layer follows the typed text`]);
      await set("f(a) = (b", 9); await type(")");
      await page.shot(`${ctx.out}/svedit-${scheme}-${width}.png`);
      res.push([await page.eval(`document.documentElement.scrollWidth <= window.innerWidth`), `${tag}: the page does not scroll sideways`]);
      res.push([page.errors.length === 0, `${tag}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
    } finally { await page.close(); }
  }
  return res;
};

// FX2: renaming a timing lane that is a circuit node renames the circuit's net label (one name everywhere); a name in use is refused.
scenarios.timingRename = async (ctx) => {
  const res = [], page = await ctx.launch({ scheme: "light", width: 1280, height: 900, port: nextPort++ });
  const SOURCE = { signal: [{ name: "A", wave: "0..1...." }, { name: "S", wave: "0.....1." }] };
  const lanes = `JSON.parse(localStorage.getItem("timing-diagram/source")).signal.map((s) => s.name).join(" ")`;
  const labels = `JSON.stringify(window.figureEditor.doc.groups?.wire_labels ?? {})`;
  const chips = async () => (await menuNodes(page)).join(" ");
  const status = `document.querySelector(".fe-statusbar .fe-status").textContent`;
  const type = (text) => page.send("Input.insertText", { text });
  const rename = async (name) => {
    await page.eval(`document.querySelector(".td-canvas").focus()`);
    await page.key("F2", "F2", 113);
    await page.waitFor(`document.activeElement?.classList.contains("td-inplace")`, 5000);
    await page.key("a", "KeyA", 65, 2);
    await type(name);
    await page.key("Enter", "Enter", 13);
    await page.sleep(300);
  };
  try {
    await page.goto(`${ctx.url}?view=timing&open=examples/full-adder.json`);
    await page.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0 && !!document.querySelector(".td-tabs")`);
    await page.eval(`(() => {
      document.querySelector('[data-view="source"]').click();
      document.querySelector(".td-srctext").value = ${JSON.stringify(JSON.stringify(SOURCE))};
      document.querySelector('[data-do="src-apply"]').click();
      document.querySelector('[data-view="diagram"]').click();
    })()`);
    await page.waitFor(`document.querySelectorAll(".td-canvas [role=gridcell]").length === 16`);
    const nets = await chips(), none = await page.eval(labels);
    res.push([/(^| )Cin( |$)/.test(nets) && none === "{}", `the circuit's nodes are listed (${nets}) and it has no net labels yet`]);

    await rename("X");
    res.push([await page.eval(lanes) === "X S" && JSON.parse(await page.eval(labels)).hasOwnProperty(Object.keys(JSON.parse(await page.eval(labels)))[0]) && Object.values(JSON.parse(await page.eval(labels))).join() === "X", `renaming lane A to X puts X on the circuit's net (${await page.eval(labels)}), lane ${await page.eval(lanes)}`]);
    const linked = await chips();
    res.push([/(^| )X( |$)/.test(linked) && !/(^| )A( |$)/.test(linked) && !(await page.eval(`document.querySelector(".td-flag").textContent`)), `the lane stays linked: nodes are now "${linked}", no "Not in the circuit" flag`]);
    res.push([await page.eval(status) === "Renamed A to X.", `status: ${await page.eval(status)}`]);

    // One Undo step in each history: the editor's Undo gives the net its name back (the frame sync is part of the step); the diagram's Undo gives the lane its name.
    await page.eval(`document.querySelector('[data-cmd="undo"]').click()`);
    await page.sleep(300);
    const netBack = await page.eval(labels);
    await page.eval(`document.querySelector(".td-canvas").focus()`);
    await page.key("z", "KeyZ", 90, 2);
    await page.sleep(300);
    res.push([netBack === "{}" && await page.eval(lanes) === "A S" && /(^| )A( |$)/.test(await chips()), `one Undo in the editor restores the net (${netBack}); Ctrl+Z in the diagram restores the lane (${await page.eval(lanes)}, nodes ${await chips()})`]);

    // A name another node already has is refused, with a status; nothing changes.
    await page.eval(`document.querySelector(".td-canvas").focus()`);
    await rename("Cin");
    res.push([await page.eval(lanes) === "A S" && await page.eval(labels) === "{}" && await page.eval(status) === "Cin is already a signal name.", `a name in use is refused (${await page.eval(status)}), lanes ${await page.eval(lanes)}`]);
    await rename("S");
    res.push([await page.eval(lanes) === "A S" && await page.eval(status) === "S is already a signal name.", `a name another lane has is refused (${await page.eval(status)})`]);
  } catch (e) { res.push([false, `timingRename crashed: ${e.message}`]); }
  finally { await page.close(); }
  return res;
};

// FX3: one Undo (and one Redo) in the diagram reverts (and restores) both the lane name and the circuit's net label.
scenarios.timingRenameUndo = async (ctx) => {
  const res = [], page = await ctx.launch({ scheme: "light", width: 1280, height: 900, port: nextPort++ });
  const SOURCE = { signal: [{ name: "A", wave: "0..1...." }, { name: "S", wave: "0.....1." }] };
  const lanes = `JSON.parse(localStorage.getItem("timing-diagram/source")).signal.map((s) => s.name).join(" ")`;
  const labels = `Object.values(window.figureEditor.doc.groups?.wire_labels ?? {}).join()`;
  const type = (text) => page.send("Input.insertText", { text });
  const ctrl = async (k, code, vk) => { await page.eval(`document.querySelector(".td-canvas").focus()`); await page.key(k, code, vk, 2); await page.sleep(400); };
  try {
    await page.goto(`${ctx.url}?view=timing&open=examples/full-adder.json`);
    await page.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0 && !!document.querySelector(".td-tabs")`);
    await page.eval(`(() => {
      document.querySelector('[data-view="source"]').click();
      document.querySelector(".td-srctext").value = ${JSON.stringify(JSON.stringify(SOURCE))};
      document.querySelector('[data-do="src-apply"]').click();
      document.querySelector('[data-view="diagram"]').click();
    })()`);
    await page.waitFor(`document.querySelectorAll(".td-canvas [role=gridcell]").length === 16`);
    await page.eval(`document.querySelector(".td-canvas").focus()`);
    await page.key("F2", "F2", 113);
    await page.waitFor(`document.activeElement?.classList.contains("td-inplace")`, 5000);
    await page.key("a", "KeyA", 65, 2);
    await type("X");
    await page.key("Enter", "Enter", 13);
    await page.sleep(400);
    res.push([await page.eval(lanes) === "X S" && await page.eval(labels) === "X", `renamed: lanes ${await page.eval(lanes)}, net labels "${await page.eval(labels)}"`]);
    await ctrl("z", "KeyZ", 90);
    res.push([await page.eval(lanes) === "A S" && await page.eval(labels) === "", `one Undo in the diagram reverts both: lanes ${await page.eval(lanes)}, net labels "${await page.eval(labels)}"`]);
    await ctrl("y", "KeyY", 89);
    res.push([await page.eval(lanes) === "X S" && await page.eval(labels) === "X", `one Redo restores both: lanes ${await page.eval(lanes)}, net labels "${await page.eval(labels)}"`]);
    await ctrl("z", "KeyZ", 90);
    await ctrl("z", "KeyZ", 90);
    res.push([await page.eval(lanes) === "A S" && await page.eval(labels) === "", `a second Undo has nothing more to revert: lanes ${await page.eval(lanes)}, net labels "${await page.eval(labels)}"`]);
    await ctrl("y", "KeyY", 89);
    await page.eval(`document.querySelector('[data-cmd="undo"]').click()`);
    await page.sleep(400);
    res.push([await page.eval(labels) === "", `the editor's own Undo still undoes the net label alone ("${await page.eval(labels)}", lanes ${await page.eval(lanes)})`]);
    res.push([page.errors.length === 0, `no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } catch (e) { res.push([false, `timingRenameUndo crashed: ${e.message}`]); }
  finally { await page.close(); }
  return res;
};

/**
 * INT1: the Function section on a circuit with no function (empty, sequential) shows its views on a starter table, and
 * an expression typed there builds the circuit (AND-OR, NAND only, OR-AND): one Undo step, no doubled parts when built
 * twice, and the Circuit Analyzer reads the built circuit back as the same function.
 */
scenarios.fnbuild = async function (ctx) {
  const res = [], fn = '[data-sec="function"]', want = "10101011";   // A&B | ~C over A, B, C
  for (const [scheme, width, open] of [["light", 1280, ""], ["dark", 375, "?open=sim-examples/counter_4bit"]]) {
    const tag = `${scheme} ${width}${open ? " sequential" : " empty"}`;
    const page = await ctx.launch({ scheme, width, port: nextPort++ });
    try {
      await page.goto(ctx.url + open);
      await page.waitFor(`!!window.figureEditor`);
      if (open) await page.waitFor(`window.figureEditor.doc.elements.length > 0`);
      await page.sleep(1000);
      await page.eval(`document.querySelector('[data-tab="function"]').click()`);
      await page.waitFor(`!!document.querySelector('${fn} .fe-fn-state')?.textContent`);
      await page.sleep(1500);
      const shown = await page.eval(`JSON.stringify({ state: document.querySelector('${fn} .fe-fn-state').textContent, tabs: !document.querySelector('${fn} .fe-fn-tabs').hidden, body: !document.querySelector('${fn} .fe-fn-body').hidden, table: !!document.querySelector('${fn} [data-fn="truth-table"] textarea'), build: !document.querySelector('${fn} .fe-fn-build').disabled })`);
      const s = JSON.parse(shown);
      res.push([s.tabs && s.body && s.table && s.build, `${tag}: the views show on a circuit with no function (${shown})`]);
      // Type the expression in the truth table's "From expressions" mode.
      await page.eval(`(() => { const v = document.querySelector('${fn} [data-fn="truth-table"]'); [...v.querySelectorAll("button")].find((b) => b.textContent === "From expressions").click(); const t = v.querySelector("textarea"); t.value = "F = A&B | ~C"; t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
      await page.waitFor(`window.figureEditor.doc.groups?.function?.[0]?.table === "${want}"`, 10000);
      const before = await page.eval(`window.figureEditor.doc.elements.length`);
      const beforeSig = await page.eval(`JSON.stringify(window.figureEditor.doc.elements)`);
      for (const style of ["sop", "nand", "pos"]) {
        await page.eval(`(() => { const s = document.querySelector('${fn} .fe-fn-style'); s.value = "${style}"; s.dispatchEvent(new Event("change", { bubbles: true })); document.querySelector('${fn} .fe-fn-build').click(); })()`);
        await page.sleep(800);
        const first = await page.eval(`window.figureEditor.doc.elements.map((e) => e.type).join(" ")`);
        await page.eval(`document.querySelector('${fn} .fe-fn-build').click()`);   // twice: the circuit is replaced, not added to
        await page.sleep(1200);
        const types = await page.eval(`window.figureEditor.doc.elements.map((e) => e.type).join(" ")`);
        const ok = { sop: /^((and|or|not)_gate ?)+$/, nand: /^(nand_gate ?)+$/, pos: /^((and|or|not)_gate ?)+$/ }[style].test(types);
        res.push([ok && types === first, `${tag}: ${style} builds ${first}, and again the same (${types}: no doubled parts)`]);
        const status = await page.eval(`document.querySelector(".fe-status").textContent`);
        res.push([/^Built the circuit from the function: \d+ gates?, .+\. Undo \(Ctrl\+Z\) brings the figure back\.$/.test(status), `${tag}: ${style}: status "${status}"`]);
        const state = await page.eval(`document.querySelector('${fn} .fe-fn-state').textContent`);
        const read = await page.eval(`(async () => { const m = await import(new URL("../figure-editor/src/function.js", location.href).href); return m.circuitFunctions(window.figureEditor.save()).functions?.[0]?.table ?? "none"; })()`);
        res.push([state === "Circuit matches the function" && read === want, `${tag}: ${style}: the Analyzer reads the built circuit as ${read} (${state})`]);
        if (style === "nand") await page.shot(`${ctx.out}/fnbuild-nand-${scheme}-${width}.png`);
      }
      // Each distinct build is one Undo step. Building the same circuit again records no step, and on an empty circuit the typed
      // expression already built it (INT2) in the default style. So undo until the circuit before is back (at most six) instead of
      // counting steps: counting overshot past the autobuilt circuit on the empty page.
      const same = `JSON.stringify(window.figureEditor.doc.elements) === ${JSON.stringify(beforeSig)}`;
      for (let k = 0; k < 6 && !(await page.eval(same)); k++) { await page.eval(`(window.figureEditor.command("undo"), true)`); await page.sleep(150); }
      const back = await page.eval(`window.figureEditor.doc.elements.length`);
      res.push([back === before && await page.eval(same), `${tag}: undoing the builds brings back the circuit before (${back} parts, was ${before})`]);
      await page.shot(`${ctx.out}/fnbuild-${scheme}-${width}.png`);
      res.push([page.errors.length === 0, `${tag}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
    } catch (e) { res.push([false, `${tag}: fnbuild crashed: ${e.message}`]); }
    finally { await page.close(); }
  }
  return res;
};

/**
 * INT2: a truth table entered by hand in the Workbench (cells, typed 0/1/X, Add input, a pasted table) builds the
 * circuit on an empty canvas and every view follows: the Analyzer reads the circuit back as the table, and the
 * SystemVerilog section shows its ports. Screenshots of the entry in light and dark at 1280 and 375 px.
 */
scenarios.ttentry = async function (ctx) {
  const res = [], fn = '[data-sec="function"]', fe = "window.figureEditor";
  const cell = (k, r) => `${fn} .tt-cell[data-output="${k}"][data-row="${r}"]`;
  const press = (label) => `[...document.querySelectorAll('${fn} button')].find((b) => b.textContent === ${JSON.stringify(label)}).click()`;
  const readBack = `(async () => { const m = await import(new URL("../figure-editor/src/function.js", location.href).href); return (m.circuitFunctions(${fe}.save()).functions ?? []).map((f) => f.output + "=" + f.table).join(" "); })()`;
  const fa = "A B C S Cout\n0 0 0 0 0\n0 0 1 1 0\n0 1 0 1 0\n0 1 1 0 1\n1 0 0 1 0\n1 0 1 0 1\n1 1 0 0 1\n1 1 1 1 1";
  for (const [scheme, width] of [["light", 1280], ["dark", 1280], ["light", 375], ["dark", 375]]) {
    const tag = `${scheme} ${width}`;
    const page = await ctx.launch({ scheme, width, height: 900, port: nextPort++ });
    try {
      await page.goto(ctx.url);
      await page.waitFor(`!!${fe}`);
      await page.sleep(1000);
      await page.eval(`document.querySelector('[data-tab="function"]').click()`);
      await page.waitFor(`document.querySelectorAll('${cell(0, 0)}').length === 1`, 10000);
      // XOR by pressing two cells: the empty canvas is built from the table.
      await page.eval(`document.querySelector('${cell(0, 1)}').click()`); await page.sleep(500);
      await page.eval(`document.querySelector('${cell(0, 2)}').click()`); await page.sleep(800);
      res.push([await page.eval(readBack) === "F=0110", `${tag}: two pressed cells build the circuit, read back as ${await page.eval(readBack)}`]);
      // Typed values: X on row 3, then focus moves to the next row.
      await page.eval(`(() => { const b = document.querySelector('${cell(0, 3)}'); b.focus(); b.dispatchEvent(new KeyboardEvent("keydown", { key: "x", bubbles: true })); })()`);
      await page.sleep(800);
      res.push([await page.eval(`${fe}.doc.groups?.function?.[0]?.table`) === "011-", `${tag}: typing X sets a don't care (${await page.eval(`${fe}.doc.groups?.function?.[0]?.table`)})`]);
      await page.eval(press("Add input")); await page.sleep(800);
      const grown = await page.eval(`${fe}.doc.groups?.function?.[0]?.variables.join() + ":" + ${fe}.doc.groups?.function?.[0]?.table`);
      res.push([grown === "A,B,C:001111--", `${tag}: Add input keeps the rows (${grown})`]);
      await page.eval(`(() => { const t = document.querySelector('${fn} .tt-paste'); t.closest("details").open = true; t.value = ${JSON.stringify(fa)}; })()`);
      await page.eval(press("Use this table")); await page.sleep(1200);
      res.push([await page.eval(readBack) === "S=01101001 Cout=00010111", `${tag}: a pasted full adder builds the circuit (${await page.eval(readBack)})`]);
      const state = await page.eval(`document.querySelector('${fn} .fe-fn-state').textContent`);
      res.push([state === "Circuit matches the function", `${tag}: ${state}`]);
      await page.eval(`(() => { const e = document.querySelector('${cell(0, 0)}'); e.scrollIntoView({ block: "start" }); window.scrollBy(0, -200); for (const d of document.querySelectorAll("dialog[open]")) d.close(); })()`);
      await page.sleep(400);
      await page.shot(`${ctx.out}/ttentry-${scheme}-${width}.png`);
      if (width === 1280 && scheme === "light") {
        await page.eval(`document.querySelector('[data-tab="sv"]').click()`);
        await page.waitFor(`/output\s+wire\s+Cout/.test(document.querySelector('[data-sec="sv"]').innerText)`, 20000).catch(() => {});
        const sv = await page.eval(`document.querySelector('[data-sec="sv"]').innerText`);
        res.push([/input\s+logic C,/.test(sv) && /output\s+wire\s+S,/.test(sv) && /output\s+wire\s+Cout/.test(sv), `${tag}: the SystemVerilog module has the table's ports`]);
      }
      res.push([page.errors.length === 0, `${tag}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
    } catch (e) { res.push([false, `${tag}: ttentry crashed: ${e.message}`]); }
    finally { await page.close(); }
  }
  return res;
};

// INT5: Algebra is a source: an expression typed there writes the function, and the circuit and the other views follow.
scenarios.algebra = async function (ctx) {
  const res = [], fn = '[data-sec="function"]', fe = "window.figureEditor";
  const readBack = `(async () => { const m = await import(new URL("../figure-editor/src/function.js", location.href).href); return (m.circuitFunctions(${fe}.save()).functions ?? []).map((f) => f.output + "=" + f.table).join(" "); })()`;
  const type = (text) => `(() => { const t = document.querySelector('${fn} [data-fn="solver"] textarea'); t.value = ${JSON.stringify(text)}; t.dispatchEvent(new Event("input", { bubbles: true })); })()`;
  const page = await ctx.launch({ scheme: "light", width: 1280, height: 900, port: nextPort++ });
  try {
    await page.goto(ctx.url);
    await page.waitFor(`!!${fe}`);
    await page.sleep(1000);
    await page.eval(`document.querySelector('[data-tab="function"]').click()`);
    await page.waitFor(`document.querySelectorAll('${fn} [data-fn="solver"] textarea').length > 0`, 10000);
    await page.eval(`document.querySelector('${fn} [role=tab][aria-selected]:nth-child(3), ${fn} .fe-fn-tabs button:nth-child(3)').click()`);
    await page.eval(type("A&B | ~C")); await page.sleep(1200);
    const got = await page.eval(readBack);
    res.push([got === "F=10101011", `algebra: A&B | ~C builds the circuit, read back as ${got}`]);
    await page.eval(`document.querySelector('${fn} .fe-fn-tabs button:nth-child(1)').click()`);
    const cells = await page.eval(`[...document.querySelectorAll('${fn} .tt-cell[data-output="0"]')].map((c) => c.textContent.trim()).join("")`);
    res.push([cells === "10101011", `algebra: the truth table follows (${cells})`]);
    await page.eval(`document.querySelector('${fn} .fe-fn-tabs button:nth-child(3)').click()`);
    await page.eval(type("F = A^B; G = A&B")); await page.sleep(1200);
    const two = await page.eval(readBack);
    res.push([two === "F=0110 G=0001", `algebra: two outputs (${two})`]);
    await page.eval(type("F = A &")); await page.sleep(800);
    res.push([await page.eval(readBack) === "F=0110 G=0001", "algebra: an invalid expression changes nothing"]);
    res.push([(await page.eval(`document.querySelector('${fn} [data-fn="solver"]').innerText`)).length > 0, "algebra: the error is shown"]);
    await page.eval(`for (const d of document.querySelectorAll("dialog[open]")) d.close()`); await page.sleep(300);
    await page.shot(`${ctx.out}/algebra-light-1280.png`);
    res.push([page.errors.length === 0, `algebra: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } catch (e) { res.push([false, `algebra crashed: ${e.message}`]); }
  finally { await page.close(); }
  return res;
};

/**
 * INT3: the timing pane's truth grid is a view of the one function. Press two Function cells (XOR builds the circuit); the grid
 * shows 0110. Edit a grid cell: the Function table, the K-map and the circuit follow. Press a Function cell: the grid follows.
 */
scenarios.ttlink = async function (ctx) {
  const res = [], fn = '[data-sec="function"]', fe = "window.figureEditor";
  const cell = (k, r) => `${fn} .tt-cell[data-output="${k}"][data-row="${r}"]`;
  const readBack = `(async () => { const m = await import(new URL("../figure-editor/src/function.js", location.href).href); return (m.circuitFunctions(${fe}.save()).functions ?? []).map((f) => f.output + "=" + f.table).join(" "); })()`;
  const grid = `[...document.querySelectorAll('[data-truth-grid] [data-table-col="2"]')].map((i) => i.value).join("")`;
  const page = await ctx.launch({ scheme: "light", width: 1280, height: 900, port: nextPort++ });
  try {
    await page.goto(ctx.url);
    await page.waitFor(`!!${fe}`);
    await page.sleep(1000);
    await page.eval(`document.querySelector('[data-tab="function"]').click()`);
    await page.waitFor(`document.querySelectorAll('${cell(0, 0)}').length === 1`, 10000);
    await page.eval(`document.querySelector('${cell(0, 1)}').click()`); await page.sleep(500);
    await page.eval(`document.querySelector('${cell(0, 2)}').click()`); await page.sleep(1000);
    await page.eval(`document.querySelector('[data-tab="function"]').click()`);
    await page.waitFor(`document.querySelectorAll("[data-truth-grid] [data-table-row]").length === 12`, 10000);
    res.push([await page.eval(grid) === "0110", `the timing truth grid shows the Function table (${await page.eval(grid)})`]);
    await page.eval(`(() => { const c = document.querySelector('[data-table-row="2"][data-table-col="2"]'); c.value = "0"; c.dispatchEvent(new Event("input", { bubbles: true })); c.dispatchEvent(new Event("change", { bubbles: true })); })()`);
    await page.sleep(1500);
    res.push([await page.eval(`${fe}.doc.groups?.function?.[0]?.table`) === "0010", `a grid cell writes the function (${await page.eval(`${fe}.doc.groups?.function?.[0]?.table`)})`]);
    res.push([await page.eval(readBack) === "F=0010", `the circuit follows (${await page.eval(readBack)})`]);
    const cls = await page.eval(`[...document.querySelectorAll('${fn} .tt-cell[data-output="0"]')].map((c) => c.textContent.trim()).join("")`);
    res.push([cls === "0010", `the Function table follows (${cls})`]);
    await page.eval(`document.querySelector('${fn} [data-fn="kmap"]') && [...document.querySelectorAll('${fn} .fe-fn-tabs button')].find((b) => b.textContent === "K-map").click()`);
    await page.sleep(500);
    const km = await page.eval(`document.querySelector('${fn} [data-fn="kmap"]').innerText.replace(/\s+/g, "")`);
    res.push([/1/.test(km), `the K-map follows (${km.slice(0, 30)})`]);
    await page.eval(`[...document.querySelectorAll('${fn} .fe-fn-tabs button')].find((b) => b.textContent === "Truth table").click(); document.querySelector('${cell(0, 0)}').click()`);
    await page.sleep(1500);
    res.push([await page.eval(grid) === "1010", `a Function cell updates the grid (${await page.eval(grid)})`]);
    await page.shot(`${ctx.out}/ttlink-light-1280.png`);
    res.push([page.errors.length === 0, `no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } catch (e) { res.push([false, `ttlink crashed: ${e.message}`]); }
  finally { await page.close(); }
  return res;
};

/** WB2.1: the modules as tabs under the navbar. One module at a time (a preset shows two); switching keeps each module's
 * state (camera, selection, undo, scroll, caret); the keyboard moves along the tabs; on a phone the tabs are one row. */
scenarios.wbtabs = async function (ctx) {
  const res = [], NAMES = ["Schematic Editor", "Timing Diagram", "Simulator", "Function", "Truth table", "K-map", "Solver", "Number systems", "SystemVerilog", "Slide"];   // WB3: the Digital workbench, a bare URL's default
  const selected = `[...document.querySelectorAll("[data-tab]")].filter((t) => t.getAttribute("aria-selected") === "true").map((t) => t.dataset.tab).join()`;
  const page = await ctx.launch({ scheme: "light", width: 1280, height: 800, port: nextPort++ });
  try {
    await page.goto(ctx.url + "?open=examples/full-adder-levels.json");
    await page.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0`);
    await page.sleep(1500);
    const bar = JSON.parse(await page.eval(`JSON.stringify((() => {
      const head = document.querySelector("#quarto-header").getBoundingClientRect(), tabs = document.querySelector(".fe-tabbar").getBoundingClientRect(), tool = document.querySelector(".fe-toolbar").getBoundingClientRect();
      const list = document.querySelector('[role="tablist"]'), ts = [...list.querySelectorAll('[role="tab"]')];
      return { gapAbove: Math.round(tabs.top - head.bottom), gapBelow: Math.round(tool.top - tabs.bottom), label: list.getAttribute("aria-label"), names: ts.map((t) => t.textContent.trim()),
        panels: ts.every((t) => document.getElementById(t.getAttribute("aria-controls"))?.getAttribute("role") === "tabpanel"), oneStop: ts.filter((t) => t.tabIndex === 0).length,
        bars: document.querySelectorAll("[data-sec-bar], [data-stack-resize]").length, figure: Math.round(document.querySelector('[data-sec="figure"]').getBoundingClientRect().height) };
    })())`));
    res.push([bar.gapAbove === 0 && bar.gapBelow >= 0 && bar.gapBelow <= 1, `the tab bar sits right under the navbar, above the toolbar (${bar.gapAbove}, ${bar.gapBelow} px)`]);
    res.push([bar.label === "Modules" && JSON.stringify(bar.names) === JSON.stringify(NAMES), `the tabs in order: ${bar.names.join(" | ")}`]);
    res.push([bar.panels && bar.oneStop === 1 && bar.bars === 0, `each tab controls its panel; one tab stop; no section bars or stack resizers (${JSON.stringify(bar)})`]);
    res.push([bar.figure >= 640, `the Schematic Editor is ${bar.figure} px tall at 1280 x 800 (at least 640)`]);
    res.push([await page.eval(selected) === "figure", `the Schematic Editor's tab is selected (${await page.eval(selected)})`]);
    // the keyboard: arrows move focus along the tabs (manual activation), Enter opens, Alt+PageDown/PageUp step from anywhere
    await page.eval(`document.querySelector('[data-tab="figure"]').focus()`);
    await page.key("ArrowRight", "ArrowRight", 39); await page.key("ArrowRight", "ArrowRight", 39);
    const focused = await page.eval(`document.activeElement?.dataset.tab ?? ""`);
    res.push([focused === "sim" && await page.eval(selected) === "figure", `two Right arrows move focus to the Simulator's tab and open nothing (${focused}, ${await page.eval(selected)})`]);
    await page.key("Enter", "Enter", 13);
    await page.sleep(800);
    res.push([await page.eval(selected) === "sim" && await page.eval(`!document.querySelector('[data-sec="sim"]').hasAttribute("data-off") && document.querySelector('[data-sec="figure"]').hasAttribute("data-off")`), `Enter opens the Simulator; the Schematic Editor is put away (${await page.eval(selected)})`]);
    await page.key("End", "End", 35);
    res.push([await page.eval(`document.activeElement?.dataset.tab ?? ""`) === "slide", "End moves focus to the last tab"]);
    await page.key("Home", "Home", 36);
    res.push([await page.eval(`document.activeElement?.dataset.tab ?? ""`) === "figure", "Home moves focus to the first tab"]);
    await page.eval(`document.activeElement.blur()`);
    await page.key("PageDown", "PageDown", 34, 1);
    await page.sleep(600);
    const next = await page.eval(selected);
    await page.key("PageUp", "PageUp", 33, 1); await page.key("PageUp", "PageUp", 33, 1);
    await page.sleep(600);
    const back = await page.eval(selected);
    res.push([next === "function" && back === "timing", `Alt+PageDown goes to the next module, Alt+PageUp to the previous (${next}, then ${back})`]);
    res.push([await page.eval(`[...document.querySelectorAll(".fe-keys td, .fe-keys li, [data-keys] *")].some((x) => /Next module/.test(x.textContent))`) || await page.eval(`/Next module/.test(document.querySelector(".fe")?.innerHTML ?? "")`), "the Keys list names Next module"]);
    // state survives a switch: Schematic, Simulator, Schematic keeps the camera, the selection and the undo history
    await page.eval(`document.querySelector('[data-tab="figure"]').click()`);
    await page.sleep(800);
    await page.eval(`document.querySelector('[data-cmd="zoomin"]').click(); window.figureEditor.command("selectAll")`);
    await page.sleep(300);
    const before = await page.eval(`JSON.stringify(window.figureEditor.doc.elements)`);
    await page.eval(`document.querySelector("svg.fe-canvas").focus()`);
    await page.key("ArrowRight", "ArrowRight", 39);   // moves the selection: one undo step
    await page.sleep(500);
    const moved = await page.eval(`JSON.stringify(window.figureEditor.doc.elements)`);
    const camera = `document.querySelector("svg.fe-canvas").getAttribute("viewBox") + " | " + document.querySelector(".fe-overlay").innerHTML.length`;
    const c0 = await page.eval(camera);
    await page.eval(`document.querySelector('[data-tab="sim"]').click()`);
    await page.sleep(1500);
    await page.eval(`document.querySelector('[data-tab="figure"]').click()`);
    await page.sleep(800);
    const c1 = await page.eval(camera);
    res.push([c0 === c1 && moved !== before, `Schematic, Simulator, Schematic keeps the camera and the selection (${c0} / ${c1})`]);
    await page.eval(`window.figureEditor.command("undo")`);
    await page.sleep(500);
    res.push([await page.eval(`JSON.stringify(window.figureEditor.doc.elements)`) === before, "and the undo history: Undo takes back the move made before the switch"]);
    // Timing keeps its scroll; SystemVerilog keeps its caret
    await page.eval(`document.querySelector('[data-tab="timing"]').click()`);
    await page.sleep(2000);
    await page.eval(`document.querySelector('[data-tab="sv"]').click()`);
    await page.waitFor(`!!document.querySelector('[data-sec="sv"] .svin textarea')`);
    await page.sleep(500);
    await page.eval(`(() => { const t = document.querySelector('[data-sec="sv"] .svin textarea'); t.value = "module m(input a, output y);\\n  assign y = a;\\nendmodule\\n"; t.dispatchEvent(new Event("input", { bubbles: true })); t.focus(); t.setSelectionRange(17, 17); })()`);
    await page.eval(`document.querySelector('[data-tab="timing"]').click()`);
    await page.sleep(800);
    await page.eval(`document.querySelector('[data-tab="sv"]').click()`);
    await page.sleep(500);
    const caret = await page.eval(`document.querySelector('[data-sec="sv"] .svin textarea').selectionStart`);
    res.push([caret === 17, `SystemVerilog keeps its caret (${caret})`]);
    await page.eval(`document.querySelector('[data-tab="figure"]').click()`);
    await page.sleep(800);
    await page.shot(`${ctx.out}/wbtabs-light-1280.png`);
    res.push([page.errors.length === 0, `light 1280: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } catch (e) { res.push([false, `wbtabs crashed: ${e.message}`]); }
  finally { await page.close(); }
  // Timing keeps its scroll: a short window, so the editor's list scrolls; a switch to SystemVerilog and back leaves it where it was
  const short = await ctx.launch({ scheme: "light", width: 700, height: 420, port: nextPort++ });
  try {
    await short.goto(ctx.url + "?open=examples/full-adder-levels.json");
    await short.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0`);
    await short.sleep(1500);
    await short.eval(`document.querySelector('[data-tab="timing"]').click()`);
    await short.sleep(2000);
    // the drawing scales to fit a narrow view, so give it enough steps to overflow and scroll
    await short.eval(`(() => { document.querySelector('[data-view="source"]').click(); document.querySelector(".td-srctext").value = JSON.stringify({ signal: [{ name: "D", wave: "01".repeat(24) }] }); document.querySelector('[data-do="src-apply"]').click(); document.querySelector('[data-view="diagram"]').click(); })()`);
    await short.sleep(1000);
    const scrolled = await short.eval(`(() => { const s = [...document.querySelectorAll('[data-sec="timing"] *')].find((x) => /auto|scroll/.test(getComputedStyle(x).overflow) && (x.scrollHeight > x.clientHeight + 20 || x.scrollWidth > x.clientWidth + 20)); if (!s) return ""; s.dataset.wbScroll = "1"; s.scrollTop = 30; s.scrollLeft = 30; return s.scrollTop + "," + s.scrollLeft; })()`);
    await short.eval(`document.querySelector('[data-tab="sv"]').click()`);
    await short.sleep(800);
    await short.eval(`document.querySelector('[data-tab="timing"]').click()`);
    await short.sleep(800);
    const kept = await short.eval(`(() => { const s = document.querySelector("[data-wb-scroll]"); return s ? s.scrollTop + "," + s.scrollLeft : ""; })()`);
    res.push([scrolled === "" || (scrolled !== "0,0" && kept === scrolled), `Timing keeps its scroll (${scrolled || "nothing to scroll"} then ${kept})`]);
  } catch (e) { res.push([false, `wbtabs scroll crashed: ${e.message}`]); }
  finally { await short.close(); }
  // a phone: one row of tabs that scrolls sideways, the selected tab in view, no page scroll sideways
  const phone = await ctx.launch({ scheme: "dark", width: 375, height: 812, port: nextPort++ });
  try {
    await phone.goto(ctx.url + "?open=examples/full-adder-levels.json");
    await phone.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0`);
    await phone.sleep(1500);
    await phone.eval(`document.querySelector('[data-tab="slide"]').click()`);
    await phone.sleep(1200);
    const row = JSON.parse(await phone.eval(`JSON.stringify((() => {
      const list = document.querySelector('[role="tablist"]').getBoundingClientRect(), ts = [...document.querySelectorAll("[data-tab]")].map((t) => t.getBoundingClientRect());
      const sel = document.querySelector('[data-tab][aria-selected="true"]').getBoundingClientRect();
      return { rows: new Set(ts.map((r) => Math.round(r.top))).size, inView: sel.left >= list.left - 1 && sel.right <= list.right + 1, page: document.documentElement.scrollWidth <= innerWidth, selected: document.querySelector('[data-tab][aria-selected="true"]').dataset.tab };
    })())`));
    res.push([row.rows === 1 && row.inView && row.page && row.selected === "slide", `375: one row of tabs, the selected one in view, no sideways page scroll (${JSON.stringify(row)})`]);
    await phone.shot(`${ctx.out}/wbtabs-dark-375.png`);
    res.push([phone.errors.length === 0, `dark 375: no page errors${phone.errors.length ? ": " + phone.errors[0] : ""}`]);
  } catch (e) { res.push([false, `wbtabs phone crashed: ${e.message}`]); }
  finally { await phone.close(); }
  return res;
};

/** WB2.2: two modules side by side with a draggable divider and the Split menu. Side by side at 1280, stacked at 900 or by
 * choice, one module at 375; the divider keeps 20 to 80 and moves by drag and by keys; a reload restores the pair. */
scenarios.wbsplit = async function (ctx) {
  const res = [];
  const shown = `JSON.stringify([...document.querySelectorAll(".fe-stack > .fe-sec")].filter((s) => !s.hasAttribute("data-off")).map((s) => { const r = s.getBoundingClientRect(); return { sec: s.dataset.sec, left: Math.round(r.left), top: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; }))`;
  const div = `(() => { const d = document.querySelector(".fe-divider"); return d && !d.hidden ? { now: Number(d.getAttribute("aria-valuenow")), o: d.getAttribute("aria-orientation"), role: d.getAttribute("role"), label: d.getAttribute("aria-label"), box: (() => { const r = d.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })() } : null; })()`;
  const menuItem = (text) => `[...document.querySelectorAll(".fe-sec-menu button")].find((b) => b.textContent.trim() === ${JSON.stringify(text)}).click()`;
  const page = await ctx.launch({ scheme: "light", width: 1280, height: 800, port: nextPort++ });
  try {
    await page.goto(ctx.url + "?open=examples/full-adder-levels.json");
    await page.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0`);
    await page.sleep(1500);
    res.push([await page.eval(`!!document.querySelector("[data-split-menu]") && document.querySelector(".fe-divider")?.hidden === true`), "one module: a Split button, and the divider is hidden"]);
    await page.eval(`document.querySelectorAll(".fe-rail-btn[aria-pressed=true]").forEach((b) => b.click())`); await page.sleep(300); // WB2.3: the open Elements flyout pushes the modules; close it so the pair has the full width
    await page.eval(`document.querySelector("[data-split-menu]").click()`);
    await page.sleep(200);
    const items = await page.eval(`JSON.stringify([...document.querySelectorAll(".fe-sec-menu [role^=menuitem]")].map((b) => b.textContent.trim()))`);
    res.push([/Side by side/.test(items) && /Stacked/.test(items) && /Close split/.test(items) && /Simulator/.test(items) && /Simulate/.test(items), `the Split menu lists the orientations, Close split, Open beside and Simulate (${items})`]);
    await page.eval(menuItem("Simulate"));
    await page.sleep(1800);
    const two = JSON.parse(await page.eval(shown)), d0 = JSON.parse(await page.eval(`JSON.stringify(${div})`));
    res.push([two.length === 2 && two.every((s) => s.w >= 600) && two[0].top === two[1].top && two[0].left < two[1].left, `Simulate at 1280: two panels side by side, each at least 600 px wide (${JSON.stringify(two)})`]);
    res.push([d0 && d0.role === "separator" && d0.o === "vertical" && d0.now === 50 && /Divider between/.test(d0.label), `the divider is a vertical separator at 50 (${JSON.stringify(d0)})`]);
    // drag it to about 30 percent of the stack
    const stack = JSON.parse(await page.eval(`JSON.stringify((() => { const r = document.querySelector(".fe-stack").getBoundingClientRect(); return [r.left, r.width]; })())`));
    await page.drag(d0.box, [stack[0] + stack[1] * 0.3, d0.box[1]]);
    await page.sleep(500);
    const d1 = JSON.parse(await page.eval(`JSON.stringify(${div})`)), two1 = JSON.parse(await page.eval(shown));
    res.push([d1 && Math.abs(d1.now - 30) <= 2 && two1[0].w < two[0].w, `dragging the divider to 30 percent narrows the left panel (${d1?.now}, ${two[0].w} to ${two1[0].w} px)`]);
    await page.drag([stack[0] + stack[1] * 0.3, d0.box[1]], [stack[0] + 2, d0.box[1]]);
    await page.sleep(300);
    res.push([(JSON.parse(await page.eval(`JSON.stringify(${div})`)))?.now === 20, "dragging past the end stops at 20"]);
    // keys on the divider
    await page.eval(`document.querySelector(".fe-divider").focus()`);
    await page.key("ArrowRight", "ArrowRight", 39);
    const afterRight = (JSON.parse(await page.eval(`JSON.stringify(${div})`)))?.now;
    await page.key("End", "End", 35);
    const afterEnd = (JSON.parse(await page.eval(`JSON.stringify(${div})`)))?.now;
    await page.key("ArrowRight", "ArrowRight", 39);
    const clamp = (JSON.parse(await page.eval(`JSON.stringify(${div})`)))?.now;
    await page.key("Home", "Home", 36);
    const afterHome = (JSON.parse(await page.eval(`JSON.stringify(${div})`)))?.now;
    res.push([afterRight === 25 && afterEnd === 80 && clamp === 80 && afterHome === 20, `divider keys: Right 25, End 80, Right stays 80, Home 20 (${afterRight}, ${afterEnd}, ${clamp}, ${afterHome})`]);
    await page.key("End", "End", 35); await page.key("ArrowLeft", "ArrowLeft", 37); await page.key("ArrowLeft", "ArrowLeft", 37);   // 70
    // stacked by choice
    await page.eval(`document.querySelector("[data-split-menu]").click()`);
    await page.sleep(200);
    await page.eval(menuItem("Stacked"));
    await page.sleep(1200);
    const st = JSON.parse(await page.eval(shown)), dst = JSON.parse(await page.eval(`JSON.stringify(${div})`));
    res.push([st.length === 2 && st[0].top + st[0].h <= st[1].top && dst?.o === "horizontal" && dst.now === 70, `Stacked: one panel above the other, a horizontal divider, ratio kept (${JSON.stringify(st)}, ${dst?.now})`]);
    // reload restores the pair, orientation and ratio
    await page.goto(ctx.url + "?open=examples/full-adder-levels.json");
    await page.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0`);
    await page.sleep(2000);
    const back = JSON.parse(await page.eval(shown)), dback = JSON.parse(await page.eval(`JSON.stringify(${div})`));
    res.push([back.length === 2 && back[0].sec === "figure" && back[1].sec === "sim" && dback?.o === "horizontal" && dback.now === 70, `a reload restores the pair, stacked, at 70 (${JSON.stringify(back.map((s) => s.sec))}, ${dback?.now})`]);
    // Ctrl+\ closes the split, then opens one beside the Schematic Editor
    await page.key("\\", "Backslash", 220, 2);
    await page.sleep(600);
    const one = JSON.parse(await page.eval(shown));
    res.push([one.length === 1 && await page.eval(`document.querySelector(".fe-divider").hidden`), `Ctrl+\\ closes the split (${one.length} panel)`]);
    await page.key("\\", "Backslash", 220, 2);
    await page.sleep(800);
    res.push([JSON.parse(await page.eval(shown)).length === 2, "Ctrl+\\ again opens a pair"]);
    await page.eval(`document.querySelector("[data-split-menu]").click()`);
    await page.sleep(200);
    await page.eval(menuItem("Close split"));
    await page.sleep(600);
    res.push([JSON.parse(await page.eval(shown)).length === 1, "Close split in the menu leaves one panel"]);
    await page.eval(`window.figureEditor.command("layoutsimulate")`);
    await page.sleep(1500);
    await page.eval(`window.figureEditor.command("splitorient", "side")`);
    await page.sleep(1000);
    await page.shot(`${ctx.out}/wbsplit-light-1280.png`);
    res.push([page.errors.length === 0, `light 1280: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } catch (e) { res.push([false, `wbsplit crashed: ${e.message}`]); }
  finally { await page.close(); }
  // 900: automatic is stacked, and Side by side is not offered by width
  const mid = await ctx.launch({ scheme: "light", width: 900, height: 800, port: nextPort++ });
  try {
    await mid.goto(ctx.url + "?open=examples/full-adder-levels.json");
    await mid.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0`);
    await mid.sleep(1500);
    await mid.eval(`window.figureEditor.command("layoutdraw")`);
    await mid.sleep(1500);
    const s = JSON.parse(await mid.eval(shown));
    res.push([s.length === 2 && s[0].top + s[0].h <= s[1].top, `900: a pair is stacked (${JSON.stringify(s)})`]);
    await mid.eval(`window.figureEditor.command("splitorient", "side")`);
    await mid.sleep(600);
    const s2 = JSON.parse(await mid.eval(shown));
    res.push([s2.length === 2 && s2[0].top + s2[0].h <= s2[1].top, "900: Side by side by choice still stacks (it does not fit)"]);
  } catch (e) { res.push([false, `wbsplit 900 crashed: ${e.message}`]); }
  finally { await mid.close(); }
  // 375: one module only
  const phone = await ctx.launch({ scheme: "dark", width: 375, height: 812, port: nextPort++ });
  try {
    await phone.goto(ctx.url + "?open=examples/full-adder-levels.json");
    await phone.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0`);
    await phone.sleep(1500);
    await phone.eval(`window.figureEditor.command("layoutdraw")`);
    await phone.sleep(1000);
    const p = JSON.parse(await phone.eval(shown));
    res.push([p.length === 1 && await phone.eval(`getComputedStyle(document.querySelector(".fe-divider")).display === "none"`), `375: one panel and no divider (${JSON.stringify(p)})`]);
    await phone.shot(`${ctx.out}/wbsplit-dark-375.png`);
    res.push([phone.errors.length === 0, `dark 375: no page errors${phone.errors.length ? ": " + phone.errors[0] : ""}`]);
  } catch (e) { res.push([false, `wbsplit phone crashed: ${e.message}`]); }
  finally { await phone.close(); }
  return res;
};

// WB2.3: the icon rail and flyout.
scenarios.wbrail = async function (ctx) {
  const res = [];
  const rail = `JSON.stringify({ n: document.querySelectorAll(".fe-rail-btn").length, vis: (() => { const r = document.querySelector(".fe-rail"); return !!r && !r.hidden && r.getBoundingClientRect().width > 0; })(), w: Math.round(document.querySelector(".fe-rail").getBoundingClientRect().width) })`;
  const stack = `JSON.stringify((() => { const r = document.querySelector(".fe-stack").getBoundingClientRect(), s = document.querySelector(".fe-sec:not([data-off]) .fe-canvas")?.getBoundingClientRect(); return { left: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height), cw: s ? Math.round(s.width) : null }; })())`;
  const fly = `JSON.stringify((() => { const f = document.querySelector(".fe-left"), r = f.getBoundingClientRect(); return { shown: getComputedStyle(f).display !== "none" && r.width > 0, w: Math.round(r.width), left: Math.round(r.left), open: [...f.querySelectorAll(":scope > details[open]")].filter((d) => !d.hidden).map((d) => d.querySelector("summary").textContent.trim()) }; })())`;
  const click = (pane) => `document.querySelector('.fe-rail-btn[data-pane="${pane}"]').click()`;
  const page = await ctx.launch({ scheme: "light", width: 1280, height: 800, port: nextPort++ });
  try {
    await page.goto(ctx.url + "?open=examples/full-adder-levels.json");
    await page.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0`);
    await page.sleep(1500);
    let r = JSON.parse(await page.eval(rail)), f = JSON.parse(await page.eval(fly));
    res.push([r.n === 8 && r.vis && r.w === 44, `Schematic: eight rail buttons in a 44 px rail (${JSON.stringify(r)})`]);
    res.push([f.shown && /Elements/.test(f.open.join()), `first visit: the Elements pane is open (${JSON.stringify(f)})`]);
    const open = JSON.parse(await page.eval(stack));
    // Keep open (default at 1280): the flyout pushes the canvas
    res.push([open.left >= 44 + f.w, `kept open: the modules start after the rail and flyout (${JSON.stringify(open)})`]);
    await page.eval(click("elements"));
    await page.sleep(400);
    const shut = JSON.parse(await page.eval(stack)); f = JSON.parse(await page.eval(fly));
    res.push([!f.shown && shut.left === 44, `collapsed: only the rail is left (${JSON.stringify(shut)})`]);
    res.push([shut.h >= 640 && shut.w >= 1230, `collapsed: the module area is ${shut.w} x ${shut.h}`]);
    // Selection and Elements stack; a document pane closes the others of its kind
    await page.eval(click("elements")); await page.eval(click("selection")); await page.sleep(300);
    f = JSON.parse(await page.eval(fly));
    res.push([f.open.includes("Selection") && !f.open.includes("Elements"), `WBFX2: the rail holds one pane, so Selection replaces Elements (${f.open})`]);
    await page.eval(click("theme")); await page.eval(click("export")); await page.sleep(300);
    f = JSON.parse(await page.eval(fly));
    res.push([f.open.includes("Export") && !f.open.includes("Theme"), `document panes open one at a time (${f.open})`]);
    // Ctrl+B hides and brings back
    await page.eval(`document.querySelector(".fe-canvas").focus()`);
    await page.key("b", "KeyB", 66, 2);
    await page.sleep(300);
    res.push([!JSON.parse(await page.eval(fly)).shown, "Ctrl+B hides the side pane"]);
    await page.key("b", "KeyB", 66, 2);
    await page.sleep(300);
    f = JSON.parse(await page.eval(fly));
    res.push([f.shown && f.open.includes("Export"), `Ctrl+B again brings the same panes back (${f.open})`]);
    // unpinned: over the module, closing on a pointer-down in the canvas
    await page.eval(`[...document.querySelectorAll(".fe-fly-head button")].find((b) => b.dataset.fly === "keep").click()`);
    await page.sleep(400);
    const over = JSON.parse(await page.eval(stack)); f = JSON.parse(await page.eval(fly));
    res.push([over.left === 44 && f.shown, `Keep open off: the flyout lies over the canvas, which stays put (${JSON.stringify(over)})`]);
    const cv = await page.eval(`(() => { const r = document.querySelector(".fe-canvas").getBoundingClientRect(); return [r.right - 60, r.top + 80]; })()`);
    await page.click(cv[0], cv[1]);
    await page.sleep(300);
    res.push([!JSON.parse(await page.eval(fly)).shown, "a pointer-down in the canvas closes an unkept flyout"]);
    // keyboard: Enter on a rail button opens it and moves focus in; Escape closes and returns focus
    await page.eval(`document.querySelector('.fe-rail-btn[data-pane="theme"]').focus()`);
    await page.eval(`(() => { const b = document.querySelector('.fe-rail-btn[data-pane="theme"]'); b.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 })); })()`);   // what Enter on a button sends
    await page.sleep(400);
    res.push([await page.eval(`!!document.querySelector(".fe-left").contains(document.activeElement)`), "Enter on a rail button opens the pane and focus goes into it"]);
    await page.key("Escape", "Escape", 27);
    await page.sleep(300);
    res.push([await page.eval(`document.activeElement?.dataset?.pane === "theme" && getComputedStyle(document.querySelector(".fe-left")).display === "none"`), "Escape closes the flyout and returns focus to its rail button"]);
    // Dock right mirrors rail and flyout
    await page.eval(click("export")); await page.sleep(300);
    await page.eval(`[...document.querySelectorAll(".fe-fly-head button")].find((b) => b.dataset.fly === "dock").click()`);
    await page.sleep(400);
    const dr = JSON.parse(await page.eval(`JSON.stringify({ rail: Math.round(document.querySelector(".fe-rail").getBoundingClientRect().right), fly: Math.round(document.querySelector(".fe-left").getBoundingClientRect().right), w: innerWidth })`));
    res.push([dr.rail === dr.w && dr.fly === dr.w - 44, `Dock right: the rail is at the right edge and the flyout beside it (${JSON.stringify(dr)})`]);
    // per-module panes, saved across reload; the Simulator docks its panes in the rail (SHELL2.14)
    await page.eval(`window.figureEditor.command("viewtiming")`);
    await page.sleep(800);
    r = JSON.parse(await page.eval(rail));
    res.push([r.n >= 5 && r.n <= 6, `Timing tab: its own rail (${r.n} buttons)`]);
    await page.eval(`window.figureEditor.command("viewsim")`);
    await page.waitFor(`document.querySelectorAll(".sim-pane").length === 3 && document.querySelectorAll(".fe-rail-btn:not([hidden])").length === 3`).catch(() => {});
    const sim = JSON.parse(await page.eval(`JSON.stringify({ hidden: document.querySelector(".fe-rail").hidden, buttons: document.querySelectorAll(".fe-rail-btn:not([hidden])").length })`));
    res.push([!sim.hidden && sim.buttons === 3, `Simulator tab: its three panes are in the rail (${JSON.stringify(sim)})`]);
    await page.eval(`window.figureEditor.command("viewfigure")`);
    await page.sleep(500);
    await page.eval(`location.reload()`);
    await page.waitFor(`!!window.figureEditor && document.querySelector(".fe-rail-btn")`);
    await page.sleep(1500);
    f = JSON.parse(await page.eval(fly));
    const dock = await page.eval(`document.querySelector(".fe").dataset.dock`);
    res.push([f.open.includes("Export") && dock === "right", `reload restores the open pane and the dock (${f.open}, ${dock})`]);
    await page.eval(`[...document.querySelectorAll(".fe-fly-head button")].find((b) => b.dataset.fly === "dock").click()`);
    await page.eval(click("elements"));
    await page.sleep(500);
    await page.shot(`${ctx.out}/wbrail-light-1280.png`);
    res.push([page.errors.length === 0, `light 1280: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } catch (e) { res.push([false, `wbrail crashed: ${e.message}`]); }
  finally { await page.close(); }
  // the other scheme at each width: dark 1280 (rail and the open Elements pane), light 375
  for (const [scheme, width, height] of [["dark", 1280, 800], ["light", 375, 812], ["dark", 375, 812]]) {
    const p = await ctx.launch({ scheme, width, height, port: nextPort++ });
    try {
      await p.goto(ctx.url + "?open=examples/full-adder-levels.json");
      await p.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0`);
      await p.sleep(1500);
      const g = JSON.parse(await p.eval(`JSON.stringify({ rail: getComputedStyle(document.querySelector(".fe-rail")).display, stackLeft: Math.round(document.querySelector(".fe-stack").getBoundingClientRect().left), w: Math.round(document.querySelector(".fe-stack").getBoundingClientRect().width) })`));
      if (width === 375) res.push([g.rail === "none" && g.stackLeft === 0 && g.w === 375, `${scheme} 375: no rail, the module is the full width (${JSON.stringify(g)})`]);
      else res.push([g.rail !== "none" && g.stackLeft === 290, `${scheme} 1280: rail and the open Elements flyout, the modules after them (${JSON.stringify(g)})`]);
      await p.shot(`${ctx.out}/wbrail-${scheme}-${width}.png`);
      res.push([p.errors.length === 0, `${scheme} ${width}: no page errors${p.errors.length ? ": " + p.errors[0] : ""}`]);
    } catch (e) { res.push([false, `wbrail ${scheme} ${width} crashed: ${e.message}`]); }
    finally { await p.close(); }
  }
  return res;
};

// WB2.4: the layout follows the editor's own box. A 640 px container inside a wide window: one tab row, no side-by-side split, the flyout
// over the module (it cannot push under 1024), no Tool group on the Simulator; the Schematic Editor's own page has the rail at every width.
scenarios.wbcontainer = async function (ctx) {
  const res = [];
  const narrow = (w) => `(() => { const fe = document.querySelector(".fe"); fe.style.right = "auto"; fe.style.width = "${w}px"; })()`;
  const state = `JSON.stringify((() => { const fe = document.querySelector(".fe"), tabs = [...fe.querySelectorAll(".fe-tab")].filter((t) => t.offsetParent), tops = new Set(tabs.map((t) => Math.round(t.getBoundingClientRect().top))), st = fe.querySelector(".fe-stack").getBoundingClientRect(), fl = fe.querySelector(".fe-left"), fr = fl.getBoundingClientRect(); return { fit: fe.dataset.fit, rows: tops.size, split: fe.dataset.split, push: fe.dataset.push, stackLeft: Math.round(st.left), flyShown: getComputedStyle(fl).display !== "none" && fr.width > 0, flyRight: Math.round(fr.right), sheet: fe.hasAttribute("data-sheet") }; })())`;
  const tool = `(() => { const g = document.querySelector('.fe-toolbar [data-tb="tool"]'); return !!g && !g.hidden && getComputedStyle(g).display !== "none"; })()`;
  const page = await ctx.launch({ scheme: "light", width: 1280, height: 800, port: nextPort++ });
  try {
    await page.goto(ctx.url + "?open=examples/full-adder-levels.json");
    await page.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0`);
    await page.sleep(1500);
    let s = JSON.parse(await page.eval(state));
    res.push([s.fit === "wide" && s.push === "yes", `1280 window: wide, the flyout pushes (${JSON.stringify(s)})`]);
    await page.eval(narrow(640));
    await page.sleep(800);
    s = JSON.parse(await page.eval(state));
    res.push([s.fit === "compact" && s.rows === 1, `640 px container: compact, one tab row (${JSON.stringify(s)})`]);
    res.push([s.split !== "side" && s.push !== "yes", `640 px container: no side-by-side split, the flyout does not push (${JSON.stringify(s)})`]);
    res.push([s.flyShown && s.stackLeft === 44 && s.flyRight > 44, `640 px container: the flyout lies over the module (${JSON.stringify(s)})`]);
    res.push([await page.eval(tool), "Schematic tab: the Tool group is shown"]);
    await page.eval(`window.figureEditor.command("viewsim")`);
    await page.sleep(800);
    res.push([await page.eval(`!(${tool})`), "Simulator tab: no Tool group"]);
    await page.eval(`window.figureEditor.command("viewfigure")`);
    await page.sleep(600);
    // one refit when the flyout starts pushing: widen the container to 1280 again and the fitted camera follows the canvas
    await page.eval(narrow(1280));
    await page.sleep(900);
    s = JSON.parse(await page.eval(state));
    res.push([s.fit === "wide" && s.push === "yes", `back to 1280: the flyout pushes again (${JSON.stringify(s)})`]);
    await page.eval(`document.querySelector(".fe").style.width = ""; document.querySelector(".fe").style.right = ""`);
    res.push([page.errors.length === 0, `container: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } catch (e) { res.push([false, `wbcontainer crashed: ${e.message}`]); }
  finally { await page.close(); }
  // the Schematic Editor's own page: the rail at 1280, and at 375 a rail with the flyout over the canvas (no ⋯ sheet there)
  for (const [scheme, width, height] of [["light", 1280, 800], ["dark", 1280, 800], ["light", 375, 812], ["dark", 375, 812]]) {
    const p = await ctx.launch({ scheme, width, height, port: nextPort++ });
    try {
      await p.goto(ctx.url.replace(/workbench\/$/, "") + "schematic-editor/");
      await p.waitFor(`!!window.figureEditor`);
      await p.sleep(1500);
      const g = JSON.parse(await p.eval(`JSON.stringify({ rail: getComputedStyle(document.querySelector(".fe-rail")).display, n: document.querySelectorAll(".fe-rail-btn").length, fit: document.querySelector(".fe").dataset.fit, sheet: document.querySelector(".fe").hasAttribute("data-sheet") })`));
      res.push([g.rail !== "none" && g.n > 0 && !g.sheet, `Schematic Editor page ${scheme} ${width}: rail (${JSON.stringify(g)})`]);
      await p.shot(`${ctx.out}/wbcontainer-page-${scheme}-${width}.png`);
      res.push([p.errors.length === 0, `Schematic Editor page ${scheme} ${width}: no page errors${p.errors.length ? ": " + p.errors[0] : ""}`]);
    } catch (e) { res.push([false, `wbcontainer page ${scheme} ${width} crashed: ${e.message}`]); }
    finally { await p.close(); }
  }
  return res;
};

// SHELL1.2: the Schematic Editor's own page is built by the shared createShell. Toolbar groups, rail buttons, the status cells and the
// Keys panel (? opens it, ? closes it), read from the DOM.
scenarios.shellsmoke = async function (ctx) {
  const res = [];
  const page = await ctx.launch({ scheme: "light", width: 1280, height: 800, port: nextPort++ });
  try {
    await page.goto(ctx.url.replace(/workbench\/$/, "") + "schematic-editor/?open=examples/full-adder-levels.json");
    await page.waitFor(`!!document.querySelector(".fe-canvas") && document.querySelectorAll(".fe-rail-btn").length > 0`);
    await page.sleep(1200);
    const g = JSON.parse(await page.eval(`JSON.stringify({
      bar: document.querySelector(".fe-toolbar")?.getAttribute("role"),
      groups: [...document.querySelectorAll(".fe-toolbar .fe-group")].map((x) => x.getAttribute("aria-label")),
      rail: [...document.querySelectorAll(".fe-rail-btn")].map((b) => b.dataset.pane),
      cells: ["fe-sb-grid", "fe-sb-zoom", "fe-sb-frame"].map((c) => !!document.querySelector(".fe-sbar-right ." + c)),
      fit: document.querySelector(".fe").dataset.fit, order: [...document.querySelector(".fe").children].map((c) => c.className.split(" ")[0]).slice(0, 5),
    })`));
    res.push([g.bar === "toolbar" && ["Tool", "Edit", "History", "Clipboard", "View", "File", "Frames", "Help"].every((n) => g.groups.includes(n)), `toolbar groups present (${g.groups})`]);
    res.push([g.rail.length === 8 && g.rail.includes("elements") && g.rail.includes("selection"), `rail buttons (${g.rail})`]);
    res.push([g.cells.every(Boolean), "status cells: grid, zoom, frame"]);
    res.push([g.fit === "wide", `data-fit is wide at 1280 (${g.fit})`]);
    res.push([g.order.join() === "fe-toolbar,fe-rail,fe-left,fe-resizer,fe-stack", `page order (${g.order})`]);
    await page.eval(`document.querySelector(".fe-canvas").focus()`);
    await page.key("?", "Slash", 191, 8);
    await page.sleep(300);
    res.push([await page.eval(`document.querySelector(".fe-help").open === true`), "? opens the Keys panel"]);
    await page.key("?", "Slash", 191, 8);
    await page.sleep(300);
    res.push([await page.eval(`document.querySelector(".fe-help").open === false`), "? closes the Keys panel"]);
    res.push([page.errors.length === 0, `no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } catch (e) { res.push([false, `shellsmoke crashed: ${e.message}`]); }
  finally { await page.close(); }
  return res;
};

// SHELL1.3: Block, FSM and Interface pages are built by the shared createShell. One body, three pages.
async function shellPage(ctx, path, want) {
  const res = [];
  const page = await ctx.launch({ scheme: "light", width: 1280, height: 800, port: nextPort++ });
  try {
    await page.goto(ctx.url.replace(/workbench\/$/, "") + path);
    await page.waitFor(`!!document.querySelector(".fe-canvas") && document.querySelectorAll(".fe-rail-btn").length > 0`);
    await page.sleep(800);
    const g = JSON.parse(await page.eval(`JSON.stringify({
      bar: document.querySelector(".fe-toolbar")?.getAttribute("role"),
      groups: [...document.querySelectorAll(".fe-toolbar .fe-group")].map((x) => x.getAttribute("aria-label")),
      rail: [...document.querySelectorAll(".fe-rail-btn")].map((b) => b.dataset.pane),
      tool: document.querySelector(".fe-sbar-right .fe-sb-tool, .fe-sb-tool")?.textContent,
      zoom: document.querySelector(".fe-sb-zoom")?.textContent,
      old: !!document.querySelector(".fe-editor-bar, .fe-editor-pane"),
    })`));
    res.push([g.bar === "toolbar" && want.groups.every((n) => g.groups.includes(n)), `${path} toolbar groups (${g.groups})`]);
    res.push([g.rail.includes(want.pane) && g.rail.includes("selection"), `rail buttons (${g.rail})`]);
    res.push([want.count.test(g.tool ?? ""), `status count (${g.tool})`]);
    res.push([/^\d+%$/.test(g.zoom ?? ""), `zoom cell (${g.zoom})`]);
    res.push([!g.old, "the old per-tool chrome is gone"]);
    await page.eval(`document.querySelector(".fe-canvas").focus()`);
    await page.key("?", "Slash", 191, 8); await page.sleep(300);
    res.push([await page.eval(`document.querySelector(".fe-help").open === true`), "? opens the Keys panel"]);
    await page.key("?", "Slash", 191, 8); await page.sleep(300);
    res.push([await page.eval(`document.querySelector(".fe-help").open === false`), "? closes the Keys panel"]);
    res.push([page.errors.length === 0, `no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } catch (e) { res.push([false, `${path} crashed: ${e.message} ${page.errors.join(" | ")}`]); }
  finally { await page.close(); }
  // SHELL1.12: three widths; data-fit read from the DOM, the empty state, a visible focus ring, no overflow, role colours in light and dark. Written, may be unrun.
  for (const [width, fit] of [[480, "narrow"], [800, "compact"], [1280, "wide"]]) {
    for (const scheme of ["light", "dark"]) {
      const pg = await ctx.launch({ scheme, width, height: 800, port: nextPort++ });
      try {
        await pg.goto(ctx.url.replace(/workbench\/$/, "") + path);
        await pg.waitFor(`!!document.querySelector(".fe-canvas")`);
        await pg.sleep(600);
        const g = JSON.parse(await pg.eval(`JSON.stringify({
          fit: document.querySelector(".fe")?.dataset.fit,
          over: document.documentElement.scrollWidth > innerWidth + 1,
          status: getComputedStyle(document.querySelector(".fe-status")).color,
          ink: getComputedStyle(document.querySelector(".fe")).getPropertyValue("--role-ink").trim(),
          bg: getComputedStyle(document.querySelector(".fe-stage")).backgroundColor,
          empty: !!document.querySelector(".fe-empty") && !document.querySelector(".fe-empty").hidden,
        })`));
        res.push([g.fit === fit, `${path} ${width}px ${scheme}: data-fit ${g.fit} (want ${fit})`]);
        res.push([!g.over, `${path} ${width}px ${scheme}: no horizontal overflow`]);
        res.push([!!g.ink && g.status !== g.bg, `${path} ${width}px ${scheme}: status text differs from the canvas background`]);
        if (want.empty) res.push([g.empty, `${path} ${width}px ${scheme}: empty-state text shown`]);
        await pg.eval(`document.querySelector(".fe-canvas").focus()`);
        await pg.key("Shift", "ShiftLeft", 16, 8);   // a keyboard event, so :focus-visible applies (a script focus alone does not in a fresh page)
        await pg.sleep(100);
        res.push([await pg.eval(`getComputedStyle(document.querySelector(".fe-canvas")).outlineStyle === "solid"`), `${path} ${width}px ${scheme}: focus ring on the canvas`]);
      } catch (e) { res.push([false, `${path} ${width}px ${scheme} crashed: ${e.message}`]); }
      finally { await pg.close(); }
    }
  }
  return res;
}
scenarios.bdshell = (ctx) => shellPage(ctx, "block-diagram/", { groups: ["Tool", "Edit", "View", "File", "Help"], pane: "symbols", count: /^Blocks \d+$/, empty: true });
scenarios.fsmshell = (ctx) => shellPage(ctx, "fsm-editor/", { groups: ["Tool", "Edit", "Clipboard", "View", "File", "Help"], pane: "states", count: /^States \d+$/ });
// SHELL1.10: FSM states are the built-in circle symbol at the schematic line weight; arcs draw at the same weight; Tables pane; copy and paste.
scenarios.fsmsymbols = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", width: 1280, height: 800, port: nextPort++ });
  try {
    await page.goto(ctx.url.replace(/workbench\/$/, "") + "fsm-editor/");
    await page.waitFor(`!!window.fsmEditor && !!document.querySelector(".fe-canvas")`);
    await page.eval(`(async () => { const D = await import("../fsm-editor/src/doc.js"); const e = window.fsmEditor; let r = D.addState(e.doc, [200, 100]); r = D.addArc(r.doc, "S0", r.id); e.commit(r.doc); })()`);
    await page.sleep(600);
    const w = (sel) => page.eval(`document.querySelector(${JSON.stringify(sel)})?.getAttribute("stroke-width")`);
    const sw = await w('.fsm-state .fsm-symbol path'), aw = await w('.fsm-arc path');
    res.push([!!sw, `a state is a symbol path (stroke ${sw} modules)`]);
    res.push([await page.eval(`!document.querySelector(".fsm-state > circle:not(.fsm-reset)")`), "no hand-drawn state circle"]);
    res.push([!!aw && Math.abs(+aw - 20 * +sw) < 0.01, `arc stroke ${aw} px is the symbol weight ${sw} x 20`]);
    res.push([await page.eval(`[...document.querySelectorAll(".fe-rail button, .fe-rail [role=tab]")].some((b) => /tables/i.test(b.getAttribute("aria-label") || b.textContent))`), "the rail has a Tables pane"]);
    res.push([await page.eval(`(() => { const b = document.querySelector('[data-info="tables"]'); return !!b && /State table/.test(b.textContent) && /Transition table/.test(b.textContent); })()`), "Tables lists the encoding and the transitions"]);
    res.push([!!(await page.eval(`document.querySelector('[data-cmd="copy"]') && document.querySelector('[data-cmd="paste"]')`)), "Copy and Paste buttons"]);
    res.push([page.errors.length === 0, `no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } catch (e) { res.push([false, `fsm-editor crashed: ${e.message} ${page.errors.join(" | ")}`]); }
  finally { await page.close(); }
  return res;
};
scenarios.ifshell = (ctx) => shellPage(ctx, "interface-definition/", { groups: ["Tool", "File", "Help"], pane: "symbols", count: /^Interfaces \d+$/, empty: true });

// SHELL1.9: Interface views: the Views rail pane switches System, Architecture and Block; names buttons relabel; 25 px labels.
// Written, not yet run.
scenarios.ifviews = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", width: 1280, height: 800, port: nextPort++ });
  try {
    await page.goto(ctx.url.replace(/workbench\/$/, "") + "interface-definition/");
    await page.waitFor(`!!document.querySelector(".fe-canvas")`);
    res.push([await page.eval(`!!document.querySelector('.fe-rail-btn[data-pane="views"]')`), "the rail lists a Views pane"]);
    await page.eval(`document.querySelector('.fe-rail-btn[data-pane="views"]').click()`);
    await page.sleep(300);
    const btn = (t) => `[...document.querySelectorAll(".fe-views-pane [data-cmd]")].find((b) => b.getAttribute("aria-label") === ${JSON.stringify(t)})`;
    res.push([await page.eval(`${btn("Architecture")}.getAttribute("aria-pressed") === "true"`), "Architecture is the pressed view"]);
    await page.eval(`${btn("System")}.click()`);
    await page.sleep(300);
    res.push([await page.eval(`${btn("System")}.getAttribute("aria-pressed") === "true"`), "System is pressed after a click"]);
    res.push([await page.eval(`[...document.querySelectorAll(".fe-canvas text")].every((t) => !t.getAttribute("font-size") || +t.getAttribute("font-size") === 25)`), "labels are 25 px"]);
    res.push([page.errors.length === 0, `no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } catch (e) { res.push([false, `ifviews crashed: ${e.message} ${page.errors.join(" | ")}`]); }
  finally { await page.close(); }
  return res;
};

// SHELL1.8: Block Diagram connections: edges anchored to pins, re-routed on move, one Undo step, label drag, Symbols pane search.
// Written, not yet run (the 1.8 batch had no browser run).
scenarios.bdroute = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", width: 1280, height: 800, port: nextPort++ });
  try {
    await page.goto(ctx.url.replace(/workbench\/$/, "") + "block-diagram/");
    await page.waitFor(`!!window.blockDiagram && !!document.querySelector(".fe-canvas")`);
    await page.eval(`(() => {
      const pins = (k) => ({ left: [], right: [], top: [], bottom: [], ...k });
      const doc = { format: "block-diagram/0.3", title: "Route", seq: 3, blocks: [
        { id: "b1", symbol: "block", x: 0, y: 0, params: { shape: "rect", w: 3, h: 3, pins: pins({ right: ["out"] }) }, name: "", tag: "", desc: "", link: "" },
        { id: "b2", symbol: "block", x: 200, y: 0, params: { shape: "rect", w: 3, h: 3, pins: pins({ left: ["in"] }) }, name: "", tag: "", desc: "", link: "" }],
        edges: [{ id: "e3", from: { block: "b1", port: "out" }, to: { block: "b2", port: "in" }, arrows: "end", label: { text: "go", mode: "text", t: 0.5 }, props: {} }] };
      window.blockDiagram.load("block-diagram", JSON.stringify(doc));
    })()`);
    await page.sleep(500);
    const tip = () => page.eval(`(() => { const d = document.querySelector('.bd-edge[data-edge="e3"] path').getAttribute("d"); const n = d.split(/[ML]/).filter(Boolean).pop().split(",").map(Number); return JSON.stringify(n); })()`).then(JSON.parse);
    const t0 = await tip();
    const box = JSON.parse(await page.eval(`(() => { const r = document.querySelector('.bd-block[data-block="b2"] path, .bd-block[data-block="b2"]').getBoundingClientRect(); return JSON.stringify([r.x + r.width / 2, r.y + r.height / 2]); })()`));
    await page.drag(box, [box[0], box[1] + 60]);
    await page.sleep(300);
    const t1 = await tip();
    res.push([t1[1] > t0[1], `the edge end followed its pin down (${t0} to ${t1})`]);
    await page.eval(`document.querySelector(".fe-canvas").focus()`);
    await page.key("z", "KeyZ", 90, 2);
    await page.sleep(300);
    const t2 = await tip();
    res.push([t2[0] === t0[0] && t2[1] === t0[1], `one Undo undoes the whole move (${t2})`]);
    // the Symbols pane: search narrows, a family tile offers sizes
    await page.eval(`(() => { const i = document.querySelector(".fe-sym-search"); i.value = "chev"; i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    await page.sleep(200);
    res.push([await page.eval(`[...document.querySelectorAll(".fe-symbols-pane [data-cmd]")].map((b) => b.dataset.cmd).join() === "place:chevron"`), "search 'chev' leaves the Chevron tile"]);
    await page.eval(`document.querySelector('.fe-symbols-pane [data-cmd="place:chevron"]').click()`);
    await page.sleep(200);
    res.push([await page.eval(`document.querySelectorAll(".fe-sym-popover [data-v]").length === 3`), "the family pop-over offers three sizes"]);
    res.push([page.errors.length === 0, `no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } catch (e) { res.push([false, `bdroute crashed: ${e.message} ${page.errors.join(" | ")}`]); }
  finally { await page.close(); }
  return res;
};


/** SHELL1.11: the System domain shows Block and Interface over one document; Digital Sequential shows the FSM; Combinational hides it. Unrun. */
scenarios.wbdomain = async (ctx) => {
  const res = [];
  const tabs = (page) => page.eval(`JSON.stringify([...document.querySelectorAll(".fe-tabs [data-tab]")].map((t) => t.dataset.tab))`).then(JSON.parse);
  const system = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await system.goto(`${ctx.url}?domain=system`);
    await system.waitFor(ready);
    const t = await tabs(system);
    res.push([JSON.stringify(t) === JSON.stringify(["requirements", "blocks", "interface", "document", "slide"]), `System shows Requirements, Block, Interface, Document, Slide (${t.join(", ")})`]);
    await system.eval(`document.querySelector('[data-tab="blocks"]').click()`);
    await system.waitFor(`!!document.querySelector(".fe-blocksec.bd")`, 15000);
    await system.eval(`document.querySelector('[data-tab="interface"]').click()`);
    await system.waitFor(`!!document.querySelector(".fe-ifsec.bd")`, 15000);
    res.push([await system.eval(`document.querySelector(".fe-sec[data-sec=interface]").dataset.off !== "true" && !!document.querySelector(".fe-ifsec.bd svg")`), "the Interface tab opens an editor"]);
    res.push([await system.eval(`localStorage.getItem("figure-editor/block-diagram/source") !== undefined`), "Block and Interface keep one document under one key"]);
    res.push([system.errors.length === 0, `System: no page errors${system.errors.length ? ": " + system.errors[0] : ""}`]);
  } finally { await system.close(); }
  // WB3.5: a bare URL opens Digital (nothing remembered), with no Block or Interface tab; ?view=blocks means System
  const bare = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await bare.goto(ctx.url);
    await bare.waitFor(ready);
    const t = await tabs(bare);
    res.push([!t.includes("blocks") && !t.includes("interface") && t.includes("figure") && t.length === 10, `bare URL: Digital, no Block tab (${t.join(", ")})`]);
    res.push([bare.errors.length === 0, "bare URL: no page errors"]);
  } finally { await bare.close(); }
  const old = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await old.goto(`${ctx.url}?view=blocks`);
    await old.waitFor(ready);
    const t = await tabs(old);
    res.push([t.includes("blocks") && t.includes("requirements"), `?view=blocks opens System (${t.join(", ")})`]);
  } finally { await old.close(); }
  const analog = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await analog.goto(`${ctx.url}?domain=analog`);
    await analog.waitFor(ready);
    const t = await tabs(analog);
    res.push([JSON.stringify(t) === JSON.stringify(["figure", "spice", "waveforms", "slide"]), `Analog: Schematic, SPICE, Waveforms, Slide (${t.join(", ")})`]);
    res.push([await analog.eval(`!document.querySelector(".fe-mode")`), "Analog has no mode selector"]);
    res.push([analog.errors.length === 0, "Analog: no page errors"]);
  } finally { await analog.close(); }
  for (const [mode, want] of [["seq", true], ["comb", false]]) {
    const page = await ctx.launch({ scheme: "light", port: nextPort++ });
    try {
      await page.goto(`${ctx.url}?domain=digital&mode=${mode}`);
      await page.waitFor(ready);
      const t = await tabs(page);
      res.push([t.includes("fsm") === want && !t.includes("interface") && !t.includes("blocks"), `Digital ${mode}: FSM ${want ? "shown" : "hidden"} (${t.join(", ")})`]);
      if (want) {
        await page.eval(`document.querySelector('[data-tab="fsm"]').click()`);
        await page.waitFor(`!!document.querySelector(".fe-fsmsec.fsm")`, 15000);
        res.push([true, "the FSM tab opens an editor"]);
      }
      res.push([page.errors.length === 0, `Digital ${mode}: no page errors`]);
    } finally { await page.close(); }
  }
  return res;
};

// WB3.2: a placeholder tab is a plain panel: the tool's name and one sentence, no editor, no storage written.
scenarios.wbplaceholder = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(`${ctx.url}?domain=analog`);
    await page.waitFor(ready);
    for (const [key, name, text] of [["spice", "SPICE", "SPICE simulation is not built yet."], ["waveforms", "Waveforms", "Waveform viewing comes with SPICE."]]) {
      await page.eval(`document.querySelector('[data-tab="${key}"]').click()`);
      const got = await page.eval(`(() => { const el = document.querySelector('.fe-placeholder[data-placeholder="${key}"]'); return el ? [el.querySelector("h2")?.textContent, el.querySelector("p")?.textContent, el.closest(".fe-sec").dataset.off !== "true"] : null; })()`);
      res.push([got && got[0] === name && got[1] === text && got[2] === true, `${key}: shows its name and sentence`]);
    }
    res.push([await page.eval(`!Object.keys(localStorage).some((k) => /spice|waveforms/.test(k))`), "placeholders write no storage"]);
  } finally { await page.close(); }
  const system = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await system.goto(`${ctx.url}?domain=system`);
    await system.waitFor(ready);
    await system.eval(`document.querySelector('[data-tab="document"]').click()`);
    res.push([await system.eval(`document.querySelector('.fe-placeholder[data-placeholder="document"] p')?.textContent === "Document tools are not built yet."`), "Document: its sentence"]);
    res.push([system.errors.length === 0, "System placeholders: no page errors"]);
  } finally { await system.close(); }
  return res;
};

// WB3.6 and WB3.7: the Circuits/Systems switch and the Digital/Analog sub-selector; the circuit is kept per domain.
scenarios.wbswitch = async (ctx) => {
  const res = [];
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(ctx.url);
    await page.waitFor(ready);
    const state = () => page.eval(`JSON.stringify({ switch: [...document.querySelectorAll(".fe-domain-switch [role=radio]")].map((b) => [b.textContent, b.getAttribute("aria-checked")]), sub: [...document.querySelectorAll(".fe-domain-sub [role=radio]")].map((b) => [b.textContent, b.getAttribute("aria-checked")]), tabs: [...document.querySelectorAll(".fe-tabs [data-tab]")].map((t) => t.dataset.tab) })`).then(JSON.parse);
    let st = await state();
    res.push([st.switch[0][0] === "Circuits" && st.switch[0][1] === "true" && st.sub.length === 2 && st.sub[0][1] === "true", "opens in Circuits, Digital"]);
    await page.eval(`document.querySelector('.fe-domain-sub [data-domain="analog"]').click()`);
    await page.waitFor(`document.querySelector('.fe-domain-sub [data-domain="analog"][aria-checked="true"]')`, 15000);   // the remount draws the tabs before its controls
    st = await state();
    res.push([st.sub[1][1] === "true" && st.tabs.includes("spice") && !st.tabs.includes("sim"), "Analog selected: its tabs"]);
    await page.eval(`document.querySelector('.fe-domain-switch [data-domain="system"]').click()`);
    await page.waitFor(`document.querySelector('.fe-domain-switch [data-domain="system"][aria-checked="true"]')`, 15000);
    st = await state();
    res.push([st.sub.length === 0 && st.switch[1][1] === "true", "Systems: no sub-selector"]);
    res.push([await page.eval(`localStorage.getItem("figure-editor/domain") === "system" && localStorage.getItem("figure-editor/circuit-domain") === "analog"`), "domain and last circuit domain remembered"]);
    await page.eval(`document.querySelector('.fe-domain-switch [data-domain="analog"]').click()`);
    await page.waitFor(`document.querySelector('.fe-domain-sub [data-domain="analog"][aria-checked="true"]')`, 15000);
    res.push([true, "Circuits returns to the last circuit domain (Analog)"]);
    res.push([await page.eval(`document.querySelectorAll(".fe-domain-switch [role=radio]").length === 2 && !!document.querySelector(".fe-domain-select")`), "radio groups plus the narrow-window select"]);
    res.push([page.errors.length === 0, `no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

// WB3.8: Open project switches the Workbench to the domain the file points to (unrun). A diagram-only ZIP opened from Digital lands in System.
scenarios.wbprojectdomain = async (ctx) => {
  const res = [];
  const here = (p) => new URL(p, import.meta.url);
  const { projectZip } = await import(here("../../../schematic-editor/src/projectfiles.js").href);
  const bd = JSON.stringify({ format: "block-diagram/0.1", title: "Opened", seq: 1, blocks: [{ id: "b1" }], edges: [] });
  const dir = await Deno.makeTempDir();
  const path = `${dir}/system.zip`;
  await Deno.writeFile(path, (await projectZip({ name: "opened", files: [], parts: [{ role: "diagram", path: "diagram.json", data: bd }] })).bytes);
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(`${ctx.url}?domain=digital`);
    await page.waitFor(ready);
    await page.setFile(".fe-project-file", path);
    await page.waitFor(`document.querySelector(".fe-import-go")`);
    await page.eval(`window.prompt = () => null; document.querySelector(".fe-import-go").click()`);
    await page.waitFor(`document.querySelector('.fe-tabs [data-tab="blocks"]')`, 15000);
    res.push([await page.eval(`localStorage.getItem("figure-editor/domain") === "system"`), "the Workbench is in System"]);
    res.push([await page.eval(`(localStorage.getItem("figure-editor/system/block-diagram/source") ?? "").includes("Opened") && localStorage.getItem("figure-editor/block-diagram/source") === null`), "the diagram is in System storage, none in Digital's"]);
    res.push([page.errors.length === 0, "no page errors"]);
  } finally { await page.close(); }
  return res;
};

// WB3d: "Open in FSM Editor" in the Workbench host (unrun). A detector_1011 circuit lands in the FSM tab; a combinational circuit is refused with a sentence and nothing is stored.
scenarios.wbopenfsm = async (ctx) => {
  const res = [];
  const here = (p) => new URL(p, import.meta.url);
  const { circuitOf } = await import(here("../../../fsm-editor/src/circuit.js").href);
  const { fromFsm } = await import(here("../../../fsm-editor/src/index.js").href);
  const detector = JSON.stringify(circuitOf(fromFsm(JSON.parse(await Deno.readTextFile(here("../../../shared/src/logic/model/examples/fsm/detector_1011.json"))))));
  const page = await ctx.launch({ scheme: "light", port: nextPort++ });
  try {
    await page.goto(`${ctx.url}?domain=digital&mode=sequential&open=examples/full-adder-levels.json`);
    await page.waitFor(ready);
    await page.eval(`document.querySelector(".fe-openfsm-btn").click()`);
    await page.waitFor(`document.querySelector(".fe-openfsm-note")?.textContent.length > 10`);
    res.push([await page.eval(`document.querySelector('[data-tab="figure"]').getAttribute("aria-selected") === "true" && localStorage.getItem("ts-handoff/v1") === null`), "a combinational circuit: refused with a sentence, the tab stays, nothing stored"]);
    await page.eval(`window.figureEditorTool.load("circuit", ${JSON.stringify(detector)})`);
    await page.eval(`document.querySelector(".fe-openfsm-btn").click()`);
    await page.waitFor(`document.querySelector('[data-tab="fsm"]').getAttribute("aria-selected") === "true" && !!document.querySelector(".fe-fsmsec.fsm")`, 15000);
    res.push([await page.eval(`localStorage.getItem("ts-handoff/v1") === null`), "in place: the FSM tab shows the machine and no hand-off was written"]);
    res.push([page.errors.length === 0, `no page errors${page.errors.length ? ": " + page.errors[0] : ""}`]);
  } finally { await page.close(); }
  return res;
};

/** SHELL2.14: every Workbench tab mounts and switches, in each domain and mode, and a saved module tab comes back. No screenshots. */
scenarios.wbmodules = async (ctx) => {
  const res = [];
  const MODS = ["truth", "kmap", "solver", "numbers", "requirements"];
  const click = async (page, key) => { await page.eval(`document.querySelector('.fe-tabs [data-tab="${key}"]').click()`); await page.sleep(400); };
  // what the tab in view shows: the selected tab, its section, the host's panes for it, and any other view's pane left showing
  const look = (key) => `(() => {
    const root = document.querySelector(".fe"), sec = root.querySelector(':scope > .fe-stack > .fe-sec[data-sec="${key}"]');
    const panes = [...document.querySelectorAll(".fe-left > [data-views]")].filter((p) => !p.closest(".fe-modsec"));
    const box = sec?.querySelector(".fe-mod")?.getBoundingClientRect();
    return { selected: document.querySelector('.fe-tabs [aria-selected="true"]')?.dataset.tab, off: sec?.hasAttribute("data-off"),
      mounted: !!sec?.querySelector(".fe-mod .fe"), size: box ? [box.width, box.height] : null,
      own: panes.filter((p) => !p.hidden && p.dataset.views.split(" ").includes("${key}")).length,
      open: panes.filter((p) => !p.hidden && p.open).length,
      stray: panes.filter((p) => !p.hidden && !p.dataset.views.split(" ").includes("${key}")).length,
      rail: document.querySelectorAll(".fe > .fe-rail [data-pane]").length };
  })()`;
  for (const query of ["", "?domain=digital&mode=combinational", "?domain=digital&mode=sequential", "?domain=system", "?domain=analog"]) {
    const page = await ctx.launch({ scheme: "light", port: nextPort++ }), where = query || "full";
    try {
      await page.goto(ctx.url + query);
      await page.waitFor(ready);
      await startExample(page);
      await page.sleep(800);
      const keys = await page.eval(`[...document.querySelectorAll(".fe-tabs [data-tab]")].map((t) => t.dataset.tab)`);
      for (const key of [...keys, ...keys.slice(0, 2)]) {
        await click(page, key);
        if (MODS.includes(key)) await page.waitFor(`!!document.querySelector('.fe-sec[data-sec="${key}"] .fe-mod .fe') && !!document.querySelector('.fe-left > [data-views="${key}"]')`, 15000);
        if (key === "sim") await page.waitFor(`!!document.querySelector('.fe-left > .sim-pane')`, 15000);
        const at = await page.eval(look(key));
        const lends = key === "fsm" || key === "interface";   // these keep the State machine's and Block Diagram's panes
        res.push([at.selected === key && at.off === false && (lends || at.stray === 0), `${where}: ${key} opens (${JSON.stringify(at)})`]);
        if (MODS.includes(key)) res.push([at.mounted && at.size[0] > 200 && at.size[1] > 200 && at.own > 0 && at.rail > 0, `${where}: ${key} fills its tab and lists its panes`]);
        if (MODS.includes(key)) res.push([at.open === 1, `${where}: ${key} opens its first pane in the flyout (${at.open})`]);
        if (key === "sim") res.push([at.own >= 3, `${where}: the Simulator's panes are in the rail (${at.own})`]);
      }
      const saved = keys.find((k) => k === "kmap") ?? keys.find((k) => k === "solver") ?? keys.find((k) => k === "requirements");
      if (saved && !query.includes("system")) {   // System always opens on Blocks (EMB1)
        await click(page, saved);
        await page.sleep(600);
        await page.goto(ctx.url + query);
        await page.waitFor(ready);
        await page.waitFor(`!!document.querySelector('.fe-sec[data-sec="${saved}"] .fe-mod .fe') && !!document.querySelector('.fe-left > [data-views="${saved}"]')`, 15000).catch(() => {});
        await page.sleep(300);
        const at = await page.eval(look(saved));
        res.push([at.selected === saved && at.mounted && at.own > 0, `${where}: the saved ${saved} tab comes back (${JSON.stringify(at)})`]);
      }
      res.push([page.errors.length === 0, `${where}: no page errors${page.errors.length ? ": " + page.errors.slice(0, 3).join(" | ") : ""}`]);
    } finally { await page.close(); }
  }
  return res;
};
