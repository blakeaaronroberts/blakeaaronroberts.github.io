// SL1.3: browser scenario for the Slides Edit drawer, in headless Chrome against the rendered _site folder.
// The SL1.2 DOM stub (../mount.test.js) cannot run the Workbench, so this covers: mount, attach a circuit, open the Edit
// drawer, edit, close it, destroy; no console errors, and no listener left on the page or its window.
//   quarto render            (whole site; a single-page render fails)
//   quarto run tools/slides/test/browser/check.js [--site <dir>] [--port <n>]
// Reuses the Figure Editor's cdp.js driver (read only). The Workbench needs MathJax from a CDN: offline, the drawer checks skip.

import { launch, serve } from "../../../figure-editor/test/browser/cdp.js";

const args = Deno.args, opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const site = opt("--site", "_site"), port = Number(opt("--port", 4187));
const server = serve(site, port);
const res = [], ok = (c, m) => res.push([!!c, m]);
const root = `http://127.0.0.1:${port}/tools/slides/`;

// Count add/remove on the page targets, labelled by whether a Slides script is anywhere in the call stack (first frames only: see check below).
const SPY = String.raw`(() => {
  if (window !== top) return;   // in the preview frame the spy kept its mouse listeners from working
  const live = new Map(), fns = new WeakMap(), add = EventTarget.prototype.addEventListener, rem = EventTarget.prototype.removeEventListener;
  const page = (t) => t === window || t === document || t === document.body || t === document.head || t === document.documentElement;
  const id = (t, type, fn, o) => (t === window ? "window" : t.nodeName) + "|" + type + "|" + (typeof o === "boolean" ? o : !!o?.capture) + "|" + String(fns.get(fn));
  EventTarget.prototype.addEventListener = function (type, fn, o) {
    const st = new Error().stack.split("\n")[2], own = st.includes("/tools/slides/src/"), other = /\/tools\/(figure-editor|schematic-editor|shared|timing|logic|block-diagram|fsm-editor|interface-definition)\//.test(st);
    if (page(this) && fn && (own || other)) { if (!fns.has(fn)) fns.set(fn, Symbol()); live.set(id(this, type, fn, o), (own ? "slides " : "workbench ") + (this === window ? "window" : this.nodeName) + " " + type); }
    return add.call(this, type, fn, o);
  };
  EventTarget.prototype.removeEventListener = function (type, fn, o) {
    if (page(this) && fn && fns.has(fn)) live.delete(id(this, type, fn, o));
    return rem.call(this, type, fn, o);
  };
  window.__live = () => [...live.values()];
})()`;

const page = await launch({ port: 9433, width: 1280, height: 900 });
try {
  await page.beforeLoad(SPY);
  await page.goto(root);
  await page.waitFor(`!!window.slidesTool && document.querySelector(".slides-status")?.textContent !== "Loading…"`);
  const base = await page.eval(`window.__live()`);
  ok(true, `mounted; page listeners from mount: ${base.length}`);

  // Attach the example circuit the sample deck names, so the Figures list offers "Edit figure".
  const example = await Deno.readTextFile(`${site}/tools/schematic-editor/examples/full-adder.json`);
  await page.eval(`window.slidesTool.app.attach("full-adder.json", ${JSON.stringify(example)})`);
  await page.waitFor(`document.querySelector("[data-edit]:not([hidden])")`);
  ok(true, "Figures list offers Edit figure for the attached circuit");

  await page.eval(`document.querySelector("[data-edit]:not([hidden])").click()`);
  const hidden = () => page.eval(`document.querySelector("[data-drawer]").hidden`);
  ok(!(await hidden()), "drawer opens");
  let mounted = true;
  try { await page.waitFor(`document.querySelector("[data-drawer-note]").textContent.startsWith("Changes reach") || !/^Loading/.test(document.querySelector("[data-drawer-note]").textContent)`, 60000); } catch { mounted = false; }
  const note = await page.eval(`document.querySelector("[data-drawer-note]").textContent`);
  if (!mounted || !note.startsWith("Changes reach")) {
    console.log(`SKIP  Workbench did not load in the drawer (CDN offline?): "${note}"`);
  } else {
    ok(true, "Workbench loaded in the drawer");
    const before = await page.eval(`document.querySelector(".slides-source").value`);
    // Edit: type into the deck while the drawer is open; the draft timer fires and the deck redraws.
    await page.eval(`(() => { const s = document.querySelector(".slides-source"); s.value += "\\n\\n---\\n\\n# Edited\\n"; s.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    await page.sleep(800);
    ok((await page.eval(`document.querySelector(".slides-source").value`)).includes("# Edited"), "deck edit with the drawer open");
  }

  await page.eval(`document.querySelector("[data-drawer-close]").click()`);
  ok(await hidden(), "drawer closes");
  await page.eval(`document.querySelector("[data-edit]:not([hidden])").click()`);
  await page.sleep(500);
  ok(!(await hidden()), "drawer reopens");

  // SL2d3b: the Theme pane builds a theme; Add box makes a free-position box with four on-slide handles.
  const themesBefore = await page.eval(`document.querySelector("[data-theme]").options.length`);
  await page.eval(`(() => { const p = document.querySelector("[data-build-pane]"); p.querySelector('[data-b="name"]').value = "scenario"; p.querySelector("[data-build-add]").click(); })()`);
  await page.sleep(300);
  ok((await page.eval(`document.querySelector("[data-theme]").options.length`)) === themesBefore + 1, "Theme pane adds a theme to the list");
  ok(await page.eval(`document.querySelector(".slides-source").value.includes("theme: scenario")`), "the deck uses the built theme");
  ok(await page.eval(`!document.querySelector("dialog[open]")`), "no modal dialog for the theme builder");
  await page.eval(`document.querySelector("[data-add-box]").click()`);
  await page.waitFor(`!document.querySelector("[data-print]").disabled`);   // drawn
  ok(await page.eval(`document.querySelector(".slides-source").value.includes('class="sbox"')`), "Add box writes a box");
  const pv = `document.querySelector("iframe.slides-preview").contentDocument`;
  ok(await page.eval(`(${pv}.querySelector(".sbox")?.getBoundingClientRect().width ?? 0) > 0`), "the new box shows on the slide in view");
  // A real press on the box.
  const at = await page.eval(`(() => { const f = document.querySelector("iframe.slides-preview"); f.scrollIntoView({ block: "center" }); const o = f.getBoundingClientRect(), r = ${pv}.querySelector(".sbox").getBoundingClientRect(); return [o.left + f.clientLeft + r.left + 5, o.top + f.clientTop + r.top + 5]; })()`);
  await page.click(...at);
  ok((await page.eval(`${pv}.querySelectorAll(".md-handle").length`)) === 4, "a selected box shows four handles");
  await page.eval(`window.slidesTool.destroy()`);
  await page.sleep(300);
  const left = await page.eval(`window.__live()`);
  const mine = left.filter((k) => k.startsWith("slides ")), theirs = left.filter((k) => !k.startsWith("slides "));
  ok(mine.length === 0, `no Slides listener left on the page or window after destroy (${mine.join(", ") || "none"})`);
  if (theirs.length) console.log(`NOTE  Workbench (figure-editor, no destroy in its interface) leaves ${theirs.length} on the page: ${theirs.join(", ")}`);
  ok(page.errors.length === 0, `no console errors (${page.errors.slice(0, 3).join(" | ")})`);
} catch (e) {
  ok(false, `crashed: ${e.stack ?? e.message}`);
} finally { await page.close(); await server.shutdown(); }

let failed = 0;
for (const [p, m] of res) { console.log(`${p ? "PASS" : "FAIL"}  ${m}`); if (!p) failed++; }
console.log(failed ? `\n${failed} check(s) FAILED` : "\nAll Slides browser checks passed");
Deno.exit(failed ? 1 : 0);
