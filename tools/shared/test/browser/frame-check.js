// Browser check for the page frame (E2.3): on a tool page and on every toy, the offset below the navbar (--ui-top) equals the
// navbar's measured bottom edge, and the full-window root sits exactly there, at 1280 and 375 px. Embedded toys (?embed=1, no navbar) sit at 0.
// Also takes the light and dark screenshots when given --out.
//
//   quarto render
//   quarto run tools/shared/test/browser/frame-check.js [--site _site] [--out <dir>] [--port 4189]
// (run with --allow flags that quarto run already grants). Exits non-zero if any check fails.

import { launch, serve } from "../../../figure-editor/test/browser/cdp.js";

const opt = (n, d) => { const i = Deno.args.indexOf(n); return i >= 0 ? Deno.args[i + 1] : d; };
const site = opt("--site", "_site"), out = opt("--out", null), port = Number(opt("--port", 4189));
if (out) await Deno.mkdir(out, { recursive: true });
const server = serve(site, port);

// [page, the full-window root, wait until drawn]
const PAGES = [
  ["tools/workbench/", ".fe", ".fe-toolbar"], ["tools/schematic-editor/", ".fe", ".fe-toolbar"], ["tools/timing-diagram/", ".fe", ".fe-toolbar"],
  ["toys/conway.html", ".gol", "#pauseBtn"], ["toys/orbit-loom.html", ".orbit-loom", ".loom-shell"],
  ["toys/harmonic-loom.html", ".harmonic-loom", ".studio-layout"], ["toys/still-point.html", ".still-point", ".still-header"],
];
let failed = 0;
const check = (ok, msg) => { console.log(`${ok ? "PASS" : "FAIL"}  ${msg}`); if (!ok) failed++; };

const measure = `((root) => {
  const nav = document.querySelector("#quarto-header"), r = document.querySelector(root);
  const b = nav ? nav.getBoundingClientRect().bottom : 0;
  return { navBottom: Math.round(b), prop: document.documentElement.style.getPropertyValue("--ui-top"),
    top: r ? Math.round(r.getBoundingClientRect().top) : null, navbarMin: nav ? parseFloat(getComputedStyle(nav.querySelector(".navbar")).minHeight) : null };
})`;

for (const [width, height] of [[1280, 800], [375, 812]]) {
  for (const scheme of ["light", "dark"]) {
    const page = await launch({ port: 9351, width, height, scheme });
    try {
      for (const [path, root, ready] of PAGES) {
        if (scheme === "dark" && !out) continue;   // the offset does not depend on the colours; dark is for the screenshots
        await page.goto(`http://127.0.0.1:${port}/${path}`);
        await page.waitFor(`document.querySelector(${JSON.stringify(ready)}) && document.documentElement.style.getPropertyValue("--ui-top") !== ""`);
        await page.sleep(400);
        const m = await page.eval(`${measure}(${JSON.stringify(root)})`);
        check(m.prop === `${m.navBottom}px` && m.top === m.navBottom && m.navBottom > 0, `${path} at ${width}: --ui-top ${m.prop}, navbar bottom ${m.navBottom}, root top ${m.top}`);
        if (width >= 992) check(m.navBottom === 48, `${path} at ${width}: the navbar is the compact 48 px (${m.navBottom})`);
        if (out) await page.shot(`${out}/${path.replace(/\W+/g, "-")}${width}-${scheme}.png`);
      }
    } finally { await page.close(); }
  }
}

// Embedded: Playbench holds Conway and Resonance Studio in frames; with no navbar their roots sit at 0.
{
  const page = await launch({ port: 9352, width: 1280, height: 800 });
  try {
    await page.goto(`http://127.0.0.1:${port}/toys/playbench.html`);
    await page.waitFor(`(() => { const f = document.querySelector("#lifeFrame")?.contentDocument; return f?.querySelector(".gol") && f.documentElement.style.getPropertyValue("--ui-top") !== ""; })()`);
    await page.sleep(500);
    const r = await page.eval(`(() => {
      const f = (id, sel) => { const d = document.querySelector(id).contentDocument; return { prop: d.documentElement.style.getPropertyValue("--ui-top"), top: Math.round(d.querySelector(sel).getBoundingClientRect().top), nav: getComputedStyle(d.querySelector("#quarto-header")).display }; };
      return { life: f("#lifeFrame", ".gol"), studio: f("#studioFrame", ".harmonic-loom") };
    })()`);
    for (const [k, v] of Object.entries(r)) check(v.prop === "0px" && v.top === 0 && v.nav === "none", `playbench ${k} frame: navbar hidden, --ui-top ${v.prop}, root top ${v.top}`);
    if (out) await page.shot(`${out}/toys-playbench-1280-light.png`);
  } finally { await page.close(); }
}
// A tool page opened with ?embed: no navbar, the editor at the window's top.
{
  const page = await launch({ port: 9353, width: 1280, height: 800 });
  try {
    await page.goto(`http://127.0.0.1:${port}/tools/schematic-editor/?embed`);
    await page.waitFor(`document.querySelector(".fe-toolbar") && document.documentElement.style.getPropertyValue("--ui-top") !== ""`);
    const m = await page.eval(`${measure}(".fe")`);
    check(m.prop === "0px" && m.top === 0, `schematic-editor ?embed: --ui-top ${m.prop}, root top ${m.top}`);
  } finally { await page.close(); }
}
await server.shutdown();
console.log(failed ? `\n${failed} check(s) FAILED` : "\nAll frame checks passed");
Deno.exit(failed ? 1 : 0);
