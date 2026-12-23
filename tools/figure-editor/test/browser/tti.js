// Time-to-interactive probe for the Workbench (PERF2). Headless Chrome, no screenshots.
//
//   quarto render tools/workbench/index.qmd
//   quarto run --allow-all tools/figure-editor/test/browser/tti.js [--site <dir>] [--port <n>]
//
// Reports the performance marks 'pack:ready' (symbol pack loaded) and 'ui:interactive' (tabs and shell wired) in ms
// from navigation start, and exits non-zero unless 'ui:interactive' was recorded.

import { launch, serve } from "./cdp.js";

const args = Deno.args;
const opt = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback; };
const site = opt("--site", "_site"), port = Number(opt("--port", 4179));
const server = serve(site, port);
let failed = 0;
try {
  const page = await launch({ port: port + 100, width: 1366, height: 768 });
  try {
    await page.goto(`http://127.0.0.1:${port}/tools/workbench/`);
    await page.waitFor(`performance.getEntriesByName("ui:interactive").length > 0`, 60000).catch(() => {});
    const marks = await page.eval(`JSON.stringify({
      pack: (performance.getEntriesByName("pack:ready")[0] ?? {}).startTime ?? null,
      ui: (performance.getEntriesByName("ui:interactive")[0] ?? {}).startTime ?? null,
      tabs: document.querySelectorAll(".fe-tab").length
    })`);
    const m = JSON.parse(marks);
    const r = (v) => (v == null ? "not recorded" : `${Math.round(v)} ms`);
    console.log(`pack:ready      ${r(m.pack)}`);
    console.log(`ui:interactive  ${r(m.ui)}`);
    const ok = m.ui != null;
    console.log(`${ok ? "PASS" : "FAIL"}  ui:interactive recorded`);
    if (!ok) failed++;
    const errs = page.errors.filter((e) => !/favicon/.test(e));
    console.log(`${errs.length ? "FAIL" : "PASS"}  no page errors (${errs.length})`);
    if (errs.length) failed++;
  } finally { await page.close(); }
} catch (e) { console.log(`FAIL  probe crashed: ${e.stack ?? e.message}`); failed++; }
await server.shutdown();
Deno.exit(failed ? 1 : 0);
