// Checks 40 to 50 (CHECKS1): BUG4 to BUG8, BUG10, RAIL2, TM7, DG2 and SHELL2, merged without a try in a browser. checks.js adds them to its list.
// Not covered: BUG35, BUG36, BUG37, SL1, SL2d, SYS1, BETA1. Export of each tool is in checks 1 to 29.
// A check asserts what the batch asked for (docs/batches/<ID>.md), not what the code does today: a failure here is a finding.
import { ready, tab } from "./lib.js";

export const mergedChecks = ({ ADDER, OWN, fillIn, each, one, read, wait, rail, list, diagrams }) => {
  const sec = (key) => `.fe-sec[data-sec="${key}"]`;
  const WB = ["workbench", "tools/workbench/" + ADDER];
  const eq = (s) => "?expr=" + encodeURIComponent(s);
  /** One part of a check: if it stops, that is a failure and the parts after it still run. */
  const step = async (t, what, fn) => { try { await fn(); } catch (e) { t.ok(false, `${what}: stopped: ${e.message.split("\n")[0].slice(0, 140)}`); } };
  /** Ask again until the answer is yes, for at most 10 s: saving and starting take longer on a busy machine. */
  const until = async (page, fn, ms = 10000) => { for (const from = Date.now(); ;) { const x = await fn(); if (x || Date.now() - from > ms) return x; await wait(page, 300); } };
  const openPane = async (page, key) => { const b = page.locator(`${rail(key)}:visible`).first(); if ((await b.getAttribute("aria-pressed")) !== "true") { await b.click(); await wait(page, 600); } };
  /** Names of the controls a visitor sees inside `root`. */
  const names = (page, root = "body") => read(page, (q) => [...document.querySelectorAll(q)].filter((e) => e === document.body || __t.seen(e)).flatMap((e) => __t.controls(e)).filter((e) => e.checkVisibility({ visibilityProperty: true })).map((e) => __t.name(e).replace(/\s+/g, " ")), root);
  const stored = (page, key) => page.evaluate((k) => localStorage.getItem(k), key);
  const errors = (t, page, id) => t.ok(!page.errors.length, `${id}: no page errors${page.errors.length ? ": " + page.errors[0].slice(0, 160) : ""}`);
  /** Keep what the page copies, instead of using the clipboard of this machine. */
  const catchCopies = (page) => page.evaluate(() => { window.__copied = null; Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (s) => { window.__copied = s; }, write: async (items) => { window.__copied = await (await items[0].getType("text/plain")).text(); } } }); });
  const pick = async (page, root, now, want) => { await page.locator(`${root} .ui-select[aria-label*="${now}"]:visible`).first().click(); await wait(page, 300); await page.locator(`${root} .ui-select-list:visible > li`).filter({ hasText: want }).first().click(); await wait(page, 900); };
  const VIEWS = ["Truth table", "Karnaugh map", "Circuit", "Algebra steps"];
  const PARAM = { "Truth table": "truth-table", "Karnaugh map": "kmap", Circuit: "circuit", "Algebra steps": "steps" };
  const MID = "F = A'B'C'D + A'B'CD' + A'BC'D' + A'BCD + AB'C'D' + AB'CD + ABC'D + ABCD'";
  const LONG = "Y = A'B'C'D'E'F' + A'B'CD'EF + A'BC'DE'F + A'BCDEF' + AB'C'D'EF + AB'CDE'F' + ABC'D'E'F + ABCDEF + A'B'C'DEF' + AB'C'DE'F + ABCD'E'F'";

  /** The FSM editor on its own page and in its Workbench tab. */
  const machines = (t, fn) => each(t, async (page, id) => {
    const inTab = id !== "fsm-editor", root = inTab ? sec("fsm") + " " : "";
    if (inTab) { await tab(page, "fsm"); await page.waitForSelector(`${root}svg.fe-canvas`, { timeout: 20000 }); await wait(page, 1200); }
    await fn(page, id, root); errors(t, page, id);
  }, { pages: [["fsm-editor", "tools/fsm-editor/"], ["workbench, State Machine tab", WB[1]]] });
  const pressTool = async (page, cmd) => { await page.click(`.fe-toolbar [data-cmd="${cmd}"]:visible`); await wait(page); };
  const states = (page, root) => page.evaluate((root) => [...document.querySelectorAll(`${root}svg.fe-canvas .fsm-state`)].map((e) => { const b = (n) => { const r = n.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom, cx: (r.left + r.right) / 2, cy: (r.top + r.bottom) / 2 }; }, s = e.querySelector(".fsm-symbol"), l = [...e.querySelectorAll(".fsm-line")].map(b); return { id: e.dataset.state, ...b(s), text: l.length ? { cx: (Math.min(...l.map((x) => x.x)) + Math.max(...l.map((x) => x.r))) / 2, cy: (Math.min(...l.map((x) => x.y)) + Math.max(...l.map((x) => x.b))) / 2 } : null }; }), root);
  const placeState = async (page, root, fx, fy) => {
    await openPane(page, "states");
    await page.click('[data-cmd="state"]:visible'); const c = await page.locator(`${root}svg.fe-canvas`).boundingBox(); await page.mouse.click(c.x + c.width * fx, c.y + c.height * fy); await wait(page); await page.keyboard.press("Escape"); await wait(page);
  };
  const dotted = (page, root) => page.evaluate((root) => { const s = document.querySelector(`${root}svg.fe-canvas`); return /radial-gradient/.test(getComputedStyle(s).backgroundImage) || !!s.querySelector("pattern circle"); }, root);
  /** Click one port, move, click another, as a wire is drawn: the line that follows the pointer, and how many arcs there are after. */
  const clickClick = async (page, root, a, b, arcs) => {
    const line = () => page.evaluate((root) => { const l = document.querySelector(`${root}svg.fe-canvas .fe-rubber`); return l ? l.outerHTML : null; }, root);
    await page.mouse.move(...a); await wait(page, 150); await page.mouse.down(); await page.mouse.up(); await page.mouse.move((a[0] + b[0]) / 2, a[1] + 60, { steps: 6 }); await wait(page, 150); const mid = await line();
    await page.mouse.move((a[0] + b[0]) / 2 + 30, a[1] + 90, { steps: 4 }); await wait(page, 150); const moved = await line();
    await page.mouse.move(...b, { steps: 6 }); await wait(page, 150); await page.mouse.down(); await page.mouse.up(); await wait(page, 500);
    return { follows: !!mid && !!moved && mid !== moved, arcs: await arcs() };
  };

  /** The Timing Diagram on its own page and in its Workbench tab, showing `source`. */
  const timing = async (page, source, key = "timing-diagram/source") => { await page.evaluate(([k, s]) => localStorage.setItem(k, s), [key, JSON.stringify(source)]); await page.reload(); await ready(page); await wait(page, 800); };
  const drawing = (page) => read(page, () => { const v = [...document.querySelectorAll(".td-view")].find(__t.seen), s = v?.querySelector(".td-drawing svg"); return v && s ? { view: __t.box(v), svg: __t.box(s), texts: [...s.querySelectorAll("text")].map((x) => ({ text: x.textContent, size: Number(x.getAttribute("font-size") ?? NaN) })) } : null; });
  const fits = (d) => !!d && d.svg.w > 20 && d.svg.x >= d.view.x - 1 && d.svg.r <= d.view.r + 1 && d.svg.y >= d.view.y - 1 && d.svg.b <= d.view.b + 1;
  const boxes = (d) => (d ? `drawing ${Math.round(d.svg.w)}x${Math.round(d.svg.h)}, bottom ${Math.round(d.svg.b)}; view bottom ${Math.round(d.view.b)}` : "nothing drawn");

  /** The Doc Generator outline editor, on its own page. */
  const outline = async (page) => { await page.click('[data-fk="mode"]'); await wait(page); };
  const titles = (page) => page.evaluate(() => [...document.querySelectorAll('[data-fk^="title:"]')].map((e) => [e.dataset.fk.slice(6), e.value]));
  const type = async (page, fk, value) => { const f = page.locator(`[data-fk="${fk}"]`); await f.fill(value); await f.press("Tab"); await wait(page); };
  const hit = async (page, fk) => { await page.locator(`[data-fk="${fk}"]`).click(); await wait(page); };
  const has = (page, text) => page.evaluate((s) => document.querySelector("main").innerText.toLowerCase().includes(s.toLowerCase()), text);

  return {
    40: ["Workbench: one workbench without mode buttons; State Machine, Function Lab and Number Systems are tabs; the embed code opens in the window (BUG4)", (t) => each(t, async (page, id) => {
      const gone = /^(draw|analy[sz]e|digital|analog|combinational|sequential)$|open in (the )?(fsm|state machine)/i, found = [];
      for (const key of ["figure", "sim", "timing", "fsm"]) { await tab(page, key); await wait(page, 1200); found.push(...(await names(page)).filter((n) => gone.test(n)).map((n) => `"${n}" on ${key}`)); }
      t.ok(!found.length, `${id}: removed controls ${found.length ? "still shown: " + list(found) : "are not shown"}`);
      for (const [key, want] of [["fsm", "svg.fe-canvas"], ["function", "button"]]) {
        await tab(page, key); await wait(page, 1500);
        const s = await read(page, ([q, want]) => { const e = document.querySelector(q); if (!e || !__t.seen(e)) return null; const c = [...e.querySelectorAll(want)].filter((x) => __t.seen(x)); return { inside: __t.inside(e), n: c.length, wide: e.scrollWidth - e.clientWidth }; }, [sec(key), want]);
        t.ok(!!s && s.inside && s.n > 0 && s.wide <= 1, `${id}: the ${key} tab ${s ? `is ${s.inside ? "" : "not "}inside the window, with ${s.n} ${want}, ${Math.max(0, s.wide)} px too wide` : "shows nothing"}`);
      }
      await step(t, `${id}: Number Systems tab`, async () => {
        await tab(page, "numbers"); await wait(page, 1500); await openPane(page, "inputs");
        const s = await read(page, () => { const f = [...document.querySelectorAll(".fe-left")].find(__t.seen), e = document.querySelector('.fe-sec[data-sec="numbers"]'); return { n: f ? [...f.querySelectorAll("input, textarea")].filter((x) => __t.seen(x) && __t.inside(x) && __t.hit(x)).length : 0, inside: __t.inside(e), wide: e.scrollWidth - e.clientWidth }; });
        t.ok(s.n > 0 && s.inside && s.wide <= 1, `${id}: the numbers tab has ${s.n} inputs a visitor can reach, ${s.inside ? "inside" : "outside"} the window, ${Math.max(0, s.wide)} px too wide`);
      });
      await tab(page, "figure"); await page.locator(".fe-embedcode-btn:visible").click(); await wait(page, 600);
      const pop = await read(page, () => { const p = document.querySelector(".fe-embedcode-pop"), x = p?.querySelector("textarea"); return p && __t.seen(p) ? { inside: __t.inside(p), hit: !!x && __t.hit(x), text: x?.value ?? "" } : null; });
      t.ok(!!pop && pop.inside && pop.hit && /^<iframe [^>]*src="[^"]+embed/.test(pop.text), `${id}: embed code ${pop ? `${pop.inside ? "inside" : "outside"} the window, ${pop.hit ? "uncovered" : "covered"}: ${pop.text.slice(0, 70)}` : "does not open"}`);
      errors(t, page, id);
    }, { pages: [WB] })],

    41: ["Workbench split mode: the layouts open two tools, keep every left-rail control, stack and close (BUG4)", (t) => each(t, async (page, id) => {
      const panes = () => read(page, () => [...document.querySelectorAll(".fe-rail [data-pane]")].filter((b) => __t.seen(b) && __t.inside(b)).map((b) => b.dataset.pane));
      const parts = () => read(page, () => [...document.querySelectorAll(".fe-stack > .fe-sec")].filter((e) => !e.parentElement.closest(".fe-sec") && __t.seen(e)).map((e) => ({ key: e.dataset.sec, inside: __t.inside(e), ...__t.box(e) })));
      const menu = async (text) => { await page.locator("[data-split-menu]:visible").first().click(); await wait(page, 300); await page.locator(".fe-sec-menu:visible").getByText(text, { exact: true }).first().click(); await wait(page, 1500); };
      const before = await panes();
      for (const [name, key] of [["Schematic Editor + Timing Diagram", "timing"], ["Schematic Editor + Function Lab", "function"], ["Schematic Editor + Simulator", "sim"], ["Schematic Editor + State Machine", "fsm"]]) {
        await menu(name); const s = await parts(), p = await panes(), lost = before.filter((k) => !p.includes(k)), wanted = key === "function" ? ["calculate"] : OWN[key], missing = wanted.filter((k) => !p.includes(k));
        const apart = s.length === 2 && (s[0].r <= s[1].x + 1 || s[1].r <= s[0].x + 1 || s[0].b <= s[1].y + 1 || s[1].b <= s[0].y + 1);
        t.ok(apart && s.every((x) => x.inside) && s.some((x) => x.key === "figure") && s.some((x) => x.key === key), `${id}: ${name} shows ${s.map((x) => x.key).join(" and ") || "nothing"}${apart ? "" : ", overlapping"}`);
        t.ok(!lost.length, `${id}: ${name}: ${lost.length ? "rail lost " + lost.join(", ") : `all ${before.length} rail controls of the Schematic Editor kept`}`);
        t.ok(!missing.length, `${id}: ${name}: ${missing.length ? "rail has no " + missing.join(", ") : `the second tool's rail controls are there (${wanted.join(", ")})`}`);
      }
      await menu("Stacked"); let s = await parts(); t.ok(s.length === 2 && Math.abs(s[0].x - s[1].x) < 2 && Math.abs(s[0].y - s[1].y) > 40, `${id}: Stacked puts one tool under the other`);
      await menu("Side by side"); s = await parts(); t.ok(s.length === 2 && Math.abs(s[0].y - s[1].y) < 2 && Math.abs(s[0].x - s[1].x) > 40, `${id}: Side by side puts one beside the other`);
      await menu("Close split"); s = await parts(); t.ok(s.length === 1, `${id}: Close split leaves ${s.length} tool`);
      errors(t, page, id);
    }, { pages: [WB] })],

    42: ["Function Lab: one function drives every view, its name is in the steps, long expressions wrap, substeps start closed (BUG5)", async (t) => {
      await one(t, "function-lab", async (page, id) => {
        const input = page.locator(".an-editor").first(), rows = () => page.evaluate(() => [...document.querySelectorAll(".fl-view:not([hidden]) table")].map((x) => x.querySelectorAll("tbody tr").length));
        const enter = async (s) => { await input.fill(s); await input.press("Tab"); await wait(page, 1500); }; await openPane(page, "inputs");
        await enter("G = AB + C"); const three = Math.max(0, ...(await rows())); await enter("G = AB"); const two = Math.max(0, ...(await rows())); t.ok(three === 8 && two === 4, `${id}: truth table rows ${three} for three variables, ${two} for two (want 8, 4)`);
        let now = "Truth table";
        for (const v of VIEWS.slice(1)) {
          await pick(page, ".fe-toolbar", now, v); now = v; await wait(page, 1200);
          const s = await read(page, () => { const w = [...document.querySelectorAll(".fl-view")].filter(__t.seen), v = w[0], count = (q) => v?.querySelectorAll(q).length ?? 0; return { n: w.length, input: document.querySelector(".an-editor").value, cells: count(".km-cell"), ones: [...(v?.querySelectorAll(".km-cell") ?? [])].filter((c) => c.textContent.trim() === "1").length, rows: count(".an-table tbody tr"), steps: count(".sv-steps > li"), first: [...(v?.querySelectorAll(".sv-steps > li:first-child mjx-math") ?? [])].map((m) => m.getAttribute("data-latex")).join(" ") }; });
          const [good, got] = v === "Karnaugh map" ? [s.cells === 4 && s.ones === 1, `${s.cells} cells, ${s.ones} of them 1 (want 4, 1)`] : v === "Circuit" ? [s.rows === 4, `a table of ${s.rows} rows (want 4)`] : [s.steps > 0 && /^G = A ?\\?,? ?B$/.test(s.first), `${s.steps} steps, from ${s.first || "nothing"}`];
          t.ok(s.n === 1 && s.input === "G = AB" && good, `${id}: ${v} of "${s.input}": ${got}`);
          if (v === "Circuit") { await page.waitForSelector(".fl-drawing img", { timeout: 10000 }).catch(() => {}); const w = await read(page, () => { const d = document.querySelector(".fl-drawing"); return { drawn: [...d.querySelectorAll("img")].some((x) => __t.box(x).w > 60), says: d.innerText.trim().slice(0, 110) || [...document.querySelectorAll(".fl-view:not([hidden]) .an-error")].map((e) => e.textContent).join(" ").slice(0, 110) }; }); t.ok(w.drawn, `${id}: Circuit ${w.drawn ? "is drawn" : `is not drawn: ${w.says}`}`); }
        }
        errors(t, page, id);
      });
      for (const [expr, name] of [["G = A'BC + AB'C + ABC' + ABC", "G"], ["A'BC + AB'C + ABC' + ABC", "F"]]) await one(t, "function-lab", async (page, id) => {
        await wait(page, 1500); const m = await page.evaluate(() => [...document.querySelectorAll(".sv-steps > li")].map((l) => [...l.querySelectorAll("mjx-math")].map((x) => x.getAttribute("data-latex") ?? "").join(" ").replace(/\s+/g, " ").trim()));
        const bad = m.filter((s) => !s.startsWith(`${name} =`)); t.ok(m.length > 1 && !bad.length, `${id}: "${expr}": ${m.length} steps, ${bad.length ? `${bad.length} do not start with "${name} =": ${bad[0].slice(0, 60)}` : `each starts with "${name} ="`}`);
        const subs = await page.evaluate(() => [...document.querySelectorAll("details.sv-subs")].map((d) => d.open)); t.ok(subs.length > 0 && subs.every((o) => !o), `${id}: ${subs.length} group of substeps, ${subs.filter(Boolean).length} open at first`);
        await catchCopies(page); const copy = async () => { await page.getByRole("button", { name: "Copy steps" }).first().click(); await wait(page, 600); return (await page.evaluate(() => window.__copied)) ?? ""; };
        const box = page.getByLabel("Include substeps").first(); await box.setChecked(false); await wait(page, 400); const without = await copy(); await box.setChecked(true); await wait(page, 400); const full = await copy();
        t.ok(without.length > 0 && full.length > without.length, `${id}: Copy steps gives ${without.length} characters, ${full.length} with "Include substeps"`);
      }, { query: eq(expr) + "&view=steps" });
      const wraps = async (page, id, what, v, width) => {
        await page.waitForSelector(".fl-view:not([hidden]) mjx-c", { timeout: 15000 }).catch(() => {});   // MathJax is late on a loaded machine
        const s = await read(page, () => { const right = Math.min(innerWidth, ...[...document.querySelectorAll(".fe-stack")].filter(__t.seen).map((e) => __t.box(e).r)), all = [...document.querySelectorAll(".fl-view:not([hidden]) mjx-c")].filter((e) => __t.box(e).w > 0), scrolls = (e) => { for (let n = e.closest("table"); n; n = n.parentElement) if (/auto|scroll/.test(getComputedStyle(n).overflowX)) return true; return false; }, out = all.filter((e) => __t.box(e).r > right + 1 && !scrolls(e)); return { all: all.length, n: out.length, past: Math.round(Math.max(0, ...out.map((e) => __t.box(e).r - right))), page: document.documentElement.scrollWidth - innerWidth }; });
        t.ok(s.all > 0 && !s.n && s.page <= 1, `${id}: ${v} at ${width} px, ${what}: ${!s.all ? "no maths drawn" : s.n ? `${s.n} of ${s.all} signs run ${s.past} px past the edge` : `all ${s.all} signs stay inside`}${s.page > 1 ? `; the page is ${s.page} px too wide` : ""}`);
      };
      for (const width of [1280, 700]) for (const v of VIEWS) await one(t, "function-lab", async (page, id) => { await wait(page, 2000); await wraps(page, id, "8 terms of 4 variables", v, width); }, { width, query: eq(MID) + "&view=" + PARAM[v] });
      let answers = false;
      await each(t, async (page, id) => {
        await page.goto(`${t.base}tools/logic/function-lab/${eq(LONG)}&view=steps`, { waitUntil: "commit" }); const from = Date.now();
        while (!answers && Date.now() - from < 20000) { await wait(page, 1000).catch(() => {}); answers = await Promise.race([page.evaluate(() => !!document.querySelector(".sv-steps > li")).catch(() => false), new Promise((r) => setTimeout(r, 3000, false))]); }
        t.ok(answers, `${id}: 11 terms of 6 variables: ${answers ? `steps after ${Math.round((Date.now() - from) / 1000)} s` : "the page does not answer for 20 s"}`);
      }, { pages: [["function-lab", "tools/logic/function-lab/"]] });
      if (!answers) t.skip("function-lab: wrapping of 11 terms of 6 variables: not reached, the page does not answer");
      else for (const v of VIEWS) await one(t, "function-lab", async (page, id) => {
        await wait(page, 2000);
        if (v !== "Karnaugh map") return wraps(page, id, "11 terms of 6 variables", v, 1280);
        // A K-map takes at most 4 inputs, so this view shows a message and no maths.
        const said = await read(page, () => /takes up to 4 inputs/.test(document.querySelector(".fl-view:not([hidden])")?.textContent ?? ""));
        t.ok(said, `${id}: ${v}, 11 terms of 6 variables: ${said ? "says why there is no map" : "no message about the 4-input limit"}`);
      }, { query: eq(LONG) + "&view=" + PARAM[v] });
    }],

    43: ["Function Lab matches in the Workbench, has no Timing controls, keeps copy and export in the shell; Number Systems inputs are named (BUG6, BUG10)", async (t) => {
      const body = {};
      await each(t, async (page, id) => {
        const inTab = id === "workbench"; if (inTab) await tab(page, "function"); await wait(page, 2000);
        const root = inTab ? sec("function") : ".fe-stack"; body[id] = await names(page, root);
        const td = await read(page, () => [...document.querySelectorAll('[data-signal-menu], [data-view="source"], [data-view="diagram"], .td-canvas-bar, .td-drawing, [data-pane="timing-controls"]')].filter((e) => __t.seen(e)).length);
        t.ok(td === 0, `${id}: ${td} Timing Diagram controls under the Function Lab`);
        const loose = (await names(page, root)).filter((n) => /^(copy|download|export|save)\b/i.test(n) && !/^(copy output as latex|export output)$/i.test(n)); t.ok(!loose.length, `${id}: ${loose.length ? `${loose.length} copy or export buttons in the tool, not in the shell: ${list(loose)}` : "copy and export are in the shell"}`);
      }, { pages: [["function-lab", "tools/logic/function-lab/" + eq("F = AB + C")], WB] });
      const wb = body.workbench ?? [], miss = [["truth table", /truth table/i], ["Karnaugh map", /k-?map|karnaugh/i], ["algebra steps", /algebra/i], ["circuit", /^circuit$/i]].filter(([, r]) => !wb.some((n) => r.test(n))).map(([n]) => n);
      t.ok(wb.length > 0 && !miss.length, `workbench: the Function Lab tab ${miss.length ? "has no " + miss.join(", ") : "offers the four views of the page"}`);
      await each(t, async (page, id) => {
        if (id === "workbench") { await tab(page, "numbers"); await wait(page, 1500); } await openPane(page, "inputs");
        const bare = await read(page, (q) => [...document.querySelectorAll(`.fe-left, ${q}`)].filter(__t.seen).flatMap((r) => [...r.querySelectorAll("input, select, textarea, button")]).filter((e) => __t.seen(e) && !__t.name(e) && !e.placeholder).map((e) => e.outerHTML.slice(0, 70)), id === "workbench" ? sec("numbers") : ".fe-stack");
        t.ok(!bare.length, `${id}: Number Systems: ${bare.length ? `${bare.length} controls have no name: ${list(bare, 2)}` : "every control is named"}`); errors(t, page, id);
      }, { pages: [["number-systems", "tools/logic/number-systems/"], WB] });
    }],

    44: ["Function Lab replaces three navbar links, the old addresses still open, old analog circuits are kept (BUG10)", async (t) => {
      await one(t, "function-lab", async (page, id) => {
        const links = await page.evaluate(() => [...document.querySelectorAll(".navbar a")].map((a) => new URL(a.href).pathname)), old = links.filter((l) => /logic\/(truth-table|kmap|analyze)\//.test(l));
        t.ok(links.some((l) => l.endsWith("/logic/function-lab/")) && !old.length, `${id}: navbar ${links.some((l) => l.endsWith("/logic/function-lab/")) ? "links Function Lab" : "has no Function Lab"}${old.length ? "; still links " + old.join(", ") : ", none of the three it replaces"}`);
      }, { query: eq("F = AB + C") });
      await each(t, async (page, id) => { const n = await names(page, ".fe"); t.ok(n.length > 3 && !page.errors.length, `${id}: the old address opens a tool with ${n.length} controls${page.errors.length ? ", error " + page.errors[0].slice(0, 100) : ""}`); }, { pages: ["truth-table", "kmap", "analyze"].map((k) => [k, `tools/logic/${k}/`]) });
      await each(t, async (page, id) => {
        const text = (name) => page.evaluate((name) => { const d = JSON.parse(localStorage.getItem("figure-editor/autosave") ?? "null") ?? JSON.parse(JSON.stringify(window.figureEditor.doc)); d.id = name; return JSON.stringify(d); }, name);
        const analog = await text("old-analog"), listed = await text("old-saved"), mine = await text("mine");
        const start = async (current) => { await page.evaluate(([a, l, m]) => { for (const k of Object.keys(localStorage)) if (k.startsWith("figure-editor/")) localStorage.removeItem(k); localStorage.setItem("figure-editor/analog/autosave", a); localStorage.setItem("figure-editor/analog/saves", JSON.stringify([{ id: "old-saved", saved: "2026-12-01T00:00:00.000Z", text: l }])); if (m) localStorage.setItem("figure-editor/autosave", m); }, [analog, listed, current]); };
        for (const [what, current] of [["with work open", mine], ["with nothing open", null]]) {
          // The open page writes its autosave when it is left, so the old storage is put in place from a page without a tool.
          await page.goto(t.base + "home.html"); await start(current); await page.goto(t.base + "tools/workbench/"); await ready(page); await wait(page, 1500);
          const s = await page.evaluate(() => ({ now: JSON.parse(localStorage.getItem("figure-editor/autosave") ?? "{}").id, saves: JSON.parse(localStorage.getItem("figure-editor/saves") ?? "[]").map((x) => x.id), old: !!localStorage.getItem("figure-editor/analog/autosave") }));
          t.ok(s.now === (current ? "mine" : "old-analog") && s.saves.includes("old-saved") && (!current || s.saves.some((x) => x.startsWith("old-analog"))) && s.old, `${id}, ${what}: current circuit "${s.now}", saved list ${s.saves.join(", ") || "empty"}, old copy ${s.old ? "kept" : "gone"}`);
        }
      }, { pages: [WB] });
    }],

    45: ["Block Diagram and State Machine: dotted background, centred text, arrows drawn click by click like a wire (BUG7)", async (t) => {
      await diagrams(t, async (d, id) => {
        const root = id === "block-diagram" ? "" : sec("blocks") + " "; t.ok(await dotted(d.page, root), `${id}: the background is dotted`);
        await d.page.locator('.fe-empty [data-cmd="starter"]:visible').click(); await wait(d.page, 800); const e = await d.drawn(), off = e.names.map((n) => Math.min(...e.blocks.map((b) => Math.max(Math.abs(n.cx - b.cx), Math.abs(n.cy - b.cy)))));
        t.ok(off.length === 4 && off.every((x) => x <= 4), `${id}: ${off.length} block names, ${off.map((x) => x.toFixed(1)).join(", ")} px off centre`);
        await d.page.keyboard.press("Control+Z"); await wait(d.page); await d.place(0.3); await d.place(0.7); const s = await d.drawn();
        await d.press("connect"); const [a, b] = s.blocks, r = await clickClick(d.page, root, [a.r - 1, a.cy], [b.x + 1, b.cy], async () => (await d.drawn()).arrows.length);
        t.ok(r.follows && r.arcs === 1, `${id}: click, move, click: the line ${r.follows ? "follows" : "does not follow"} the pointer, ${r.arcs} arrow drawn`);
      });
      await machines(t, async (page, id, root) => {
        t.ok(await dotted(page, root), `${id}: the background is dotted`);
        while ((await states(page, root)).length < 2) { const n = (await states(page, root)).length; await placeState(page, root, n ? 0.75 : 0.3, 0.6); if ((await states(page, root)).length === n) break; }
        const s = await states(page, root), off = s.map((x) => (x.text ? Math.max(Math.abs(x.text.cx - x.cx), Math.abs(x.text.cy - x.cy) / 2) : NaN)); t.ok(s.length >= 2 && off.every((x) => x <= 3), `${id}: state names are ${off.map((x) => x.toFixed(1)).join(" and ")} px off centre`);
        if (s.length < 2) return;
        if (!(await page.locator('[data-cmd="arc"]:visible').count())) { t.ok(false, `${id}: no Arc button in view, so an arc cannot be started`); return; }
        await pressTool(page, "arc"); const arcs = () => page.evaluate((root) => new Set([...document.querySelectorAll(`${root}svg.fe-canvas .fsm-arc`)].map((e) => e.dataset.arc)).size, root), n = await arcs(), [a, b] = [...s].sort((x, y) => x.x - y.x);
        const r = await clickClick(page, root, [a.r - 1, a.cy], [b.x + 1, b.cy], arcs); t.ok(r.follows && r.arcs === n + 1, `${id}: click, move, click: the line ${r.follows ? "follows" : "does not follow"} the pointer, arcs ${n} then ${r.arcs}`);
      });
    }],

    46: ["Slides: editing on the slide changes the Markdown and the other way round, with undo, view buttons and slide buttons (BUG8)", (t) => one(t, "slides", async (page, id) => {
      const source = () => page.locator("textarea.slides-source").inputValue(), frame = async () => (await page.$("iframe.slides-preview")).contentFrame(), slides = () => page.locator(".slides-list [data-index]").count();
      for (const [mode, src, view] of [["source", true, false], ["slides", false, true], ["both", true, true]]) { await page.click(`[data-mode="${mode}"]`); await wait(page, 500); const [a, b] = await read(page, () => ["textarea.slides-source", "iframe.slides-preview"].map((q) => { const e = document.querySelector(q); return __t.seen(e) && __t.inside(e); })); t.ok(a === src && b === view, `${id}: ${mode} view shows Markdown ${a}, slides ${b}`); }
      const deck = "# First\n\nPlain words here.\n\n---\n\n# Second\n\nMore words.\n", box = page.locator("textarea.slides-source");
      const begun = await source(); t.ok(begun.includes("Full adder"), `${id}: the Markdown box holds the deck on the slides at the start (${begun.length} characters)`);
      await box.fill(deck); await wait(page, 1500);
      const shown = await (await frame()).evaluate(() => document.body.textContent); t.ok(/Plain words here/.test(shown) && /More words/.test(shown) && (await slides()) === 2, `${id}: typing Markdown updates the slides (${await slides()} slides, want 2)`);
      const start = await source(), words = /Plain words/.test(shown) ? "Plain words here." : "Fig. 1. Circuit, full-adder."; let after = start;
      const press = async (cmd) => { await page.locator(`[data-cmd="${cmd}"]:visible`).first().click(); await wait(page, 600); };
      await step(t, `${id}: editing on the slide`, async () => {
        await page.locator(".slides-list [data-index]").first().click(); await wait(page, 500);
        const para = (await frame()).locator('[data-md-kind="paragraph"]').filter({ hasText: words }).first(); await para.click(); await wait(page); t.ok(await page.locator('[data-format="bold"]').isEnabled(), `${id}: a click on a paragraph turns the Bold button on`);
        const editing = await (await frame()).locator(".md-edit").count(); t.ok(editing === 1, `${id}: the paragraph can be typed in on the slide`);
        await page.keyboard.press("End"); await page.keyboard.type(" Added."); await wait(page, 600); await (await frame()).locator('[data-md-kind="heading"]').first().click(); await wait(page, 600);
        const onSlide = await (await frame()).evaluate(() => document.body.textContent.includes("Added.")); after = await source();
        t.ok(onSlide && after === start.replace(words, `${words} Added.`) && after !== start, `${id}: the words are ${onSlide ? "" : "not "}on the slide; the Markdown box ${after === start ? "did not change" : `has ${after.length - start.length} more characters`}`);
      });
      await step(t, `${id}: Undo`, async () => { await press("undo"); const onSlide = await (await frame()).evaluate(() => document.body.textContent.includes("Added.")), undone = await source(); t.ok(!onSlide && undone === start && after !== start, `${id}: one Undo ${onSlide ? "leaves" : "removes"} the words on the slide; the Markdown box ${undone === start && after !== start ? "is back" : "did not follow"}`); });
      await step(t, `${id}: Redo`, async () => { await press("redo"); t.ok(after !== start && (await source()) === after, `${id}: Redo ${after !== start && (await source()) === after ? "brings the change back" : "does not bring the change back in the Markdown box"}`); });
      await step(t, `${id}: slide buttons`, async () => {
        await openPane(page, "slides"); const heads = async () => (await page.locator(".slides-list [data-index]").allTextContents()).join(","), n = await slides(), at = await heads(), [a, b, ...rest] = at.split(","), order = (...x) => [...x, ...rest].join(",");
        await page.locator(".slides-list [data-index]").first().click(); await wait(page);
        const seen = []; for (const op of ["down", "up", "duplicate", "delete", "new", "delete"]) { await page.click(`button[data-slide="${op}"]`); await wait(page, 700); seen.push([op, await heads()]); }
        const want = [order(b, a), at, order(a, a, b), at, null, at], bad = seen.filter(([, h], i) => (want[i] === null ? h.split(",").length !== n + 1 : h !== want[i])); t.ok(!bad.length, `${id}: slide buttons from ${at}: ${bad.length ? "wrong after " + bad.map(([op, h]) => `${op} (${h})`).join("; ") : "down, up, duplicate, delete, new, delete all right"}`);
      });
      errors(t, page, id);
    })],

    47: ["State Machine menus in the top bar change the machine; Timing and Source are icons (RAIL2)", async (t) => {
      await machines(t, async (page, id, root) => {
        const label = (what) => page.evaluate((what) => { const b = [...document.querySelectorAll(".fe-toolbar .ui-select")].find((e) => (e.getAttribute("aria-label") ?? e.textContent).startsWith(what) && e.checkVisibility()); return b ? (b.getAttribute("aria-label") || "") + "|" + b.textContent.trim() : null; }, what);
        const machine = () => page.evaluate(() => { const k = Object.keys(localStorage).find((k) => k.endsWith("fsm-editor/fsm")); return k ? JSON.parse(localStorage.getItem(k)).machine : null; });
        for (let i = 0; i < 2 && (await states(page, root)).length < 2; i++) await placeState(page, root, 0.75, 0.6);
        for (const [what, to, value] of [["Type", "Mealy", (m) => m?.kind === "mealy"], ["Reset state", "S1", (m) => m?.reset === "S1"], ["Encoding", "One-hot", (m) => m?.encoding?.type === "one_hot"]]) await step(t, `${id}: ${what} menu`, async () => {
          const was = await label(what); if (!was) { t.ok(false, `${id}: no ${what} menu in the top bar`); return; }
          await page.locator(`.fe-toolbar .ui-select[aria-label^="${what}"]:visible`).first().click(); await wait(page, 300); await page.locator(".fe-toolbar .ui-select-list:visible > li").filter({ hasText: to }).first().click();
          const saved = await until(page, async () => value(await machine())), now = await label(what); t.ok(!was.includes(to) && now.includes(to) && saved, `${id}: ${what} goes from "${was.split("|")[0]}" to "${now.split("|")[0]}"; ${saved ? "saved" : "not saved in 10 s"}`);
        });
        const before = await Promise.all(["Type", "Reset state", "Encoding"].map(label)); await wait(page, 1000); await page.reload(); await ready(page); if (id === "workbench, State Machine tab") await tab(page, "fsm"); await page.waitForSelector(`${root}svg.fe-canvas`, { timeout: 20000 }); await wait(page, 1500);
        const after = await Promise.all(["Type", "Reset state", "Encoding"].map(label)), lost = before.filter((x, i) => x !== after[i]).map((x) => x?.split("|")[0]);
        if (before.some(Boolean)) t.ok(!lost.length, `${id}: ${lost.length ? "a reload loses " + lost.join(", ") : "a reload keeps the three choices"}`); else t.skip(`${id}: menus after a reload: not reached, there are no menus`);
        const side = []; for (const p of ["machine", "encoding"]) { await openPane(page, p); side.push(...await read(page, () => [...document.querySelectorAll(".fe-left select, .fe-left .ui-select")].filter((e) => __t.seen(e)).map(__t.name).filter((n) => /^(type|encoding|reset state)/i.test(n)))); }
        t.ok(!side.length, `${id}: ${side.length ? "the side panes still have " + side.join(", ") : "the side panes do not repeat them"}`);
      });
      await each(t, async (page, id) => {
        if (id === "workbench") { await tab(page, "timing"); await wait(page, 1500); }
        const b = await read(page, () => ["diagram", "source"].map((v) => { const e = [...document.querySelectorAll(`[data-view="${v}"]`)].find(__t.seen); return e && { icon: !!e.querySelector("svg"), words: __t.words(e), name: __t.name(e) }; }));
        t.ok(b.every((x) => x && x.icon && !x.words && x.name), `${id}: ${b.map((x) => (x ? `${x.name}: ${x.icon ? "icon" : "no icon"}${x.words ? `, words "${x.words}"` : ""}` : "missing")).join("; ")}`);
        const shown = () => read(page, () => [...document.querySelectorAll(".td-srctext")].some(__t.seen)); await page.locator('[data-view="source"]:visible').first().click(); await wait(page, 600); const on = await shown(); await page.locator('[data-view="diagram"]:visible').first().click(); await wait(page, 600); t.ok(on && !(await shown()), `${id}: Source shows the code, Diagram hides it`);
      }, { pages: [["timing-diagram", "tools/timing-diagram/"], WB] });
    }],

    48: ["Timing Diagram: always fits its view, has the agreed text sizes, counts from 0, says Cycles; Source looks like the code viewer (TM7)", async (t) => {
      const lanes = (n, steps) => ({ signal: Array.from({ length: n }, (_, i) => ({ name: `S${i}`, wave: "01".repeat(steps / 2) })), config: {} });
      await each(t, async (page, id) => {
        for (const [what, src] of [["2 signals, 8 steps", lanes(2, 8)], ["24 signals, 8 steps", lanes(24, 8)], ["3 signals, 80 steps", lanes(3, 80)], ["40 signals, 60 steps", lanes(40, 60)]]) { await timing(page, src); const d = await drawing(page); t.ok(fits(d), `${id}: ${what}: ${boxes(d)}`); }
        const rowsOf = async () => JSON.parse(await stored(page, "timing-diagram/source")).signal[0].wave.length; await timing(page, lanes(3, 20)); const n = await rowsOf(); for (let i = 0; i < 12; i++) await page.locator('[data-do="add-step"]:visible').first().click(); await wait(page, 1200);
        const d = await drawing(page), m = await rowsOf(); t.ok(m === n + 12 && fits(d), `${id}: ${n} steps, then ${m} after 12 clicks on Add step: ${boxes(d)}`);
      }, { pages: [["timing-diagram", "tools/timing-diagram/"]] });
      await one(t, "timing-diagram", async (page, id) => {
        const look = { headSize: "48", footSize: "18", arrowLabelSize: "24", tickSize: "18", dataSize: "24", lineWidth: "3" };
        await page.locator(`${rail("appearance")}:visible`).click(); await wait(page, 600);
        const got = await page.evaluate((keys) => Object.fromEntries(keys.map((k) => [k, document.querySelector(`[data-look="${k}"]`)?.value])), Object.keys(look)), bad = Object.keys(look).filter((k) => Number(got[k]) !== Number(look[k])); t.ok(!bad.length, `${id}: sizes ${Object.entries(got).map(([k, v]) => `${k} ${v}`).join(", ")}`);
        const legends = await page.evaluate(() => [...document.querySelectorAll(".fe-left legend")].filter((e) => e.checkVisibility()).map((e) => e.textContent.trim())); t.ok(/size/i.test(legends[0] ?? ""), `${id}: Appearance starts with "${legends[0]}"`);
        const src = { signal: [{ name: "A", wave: "01010101", node: ".a" }, { name: "B", wave: "0.1.0.1.", node: "...b" }, { name: "D", wave: "2.3.4.5.", data: ["x", "y", "z", "w"] }], edge: ["a~>b late"], head: { text: "Top", tick: 0 }, foot: { text: "Bottom" }, config: {} };
        await timing(page, src); const d = await drawing(page), size = (s) => d?.texts.find((x) => x.text.trim() === s)?.size;
        t.ok(size("Top") === 48 && size("Bottom") === 18 && size("late") === 24 && size("x") === 24 && size("0") === 18, `${id}: drawn sizes: top title ${size("Top")}, bottom title ${size("Bottom")}, arrow label ${size("late")}, data ${size("x")}, step number ${size("0")}`);
        const back = await page.evaluate(() => { const s = document.querySelector(".td-drawing svg"), l = [...s.querySelectorAll("text")].find((x) => x.textContent.trim() === "late"); if (!l) return null; const b = l.getBoundingClientRect(); return [...s.querySelectorAll("rect")].filter((r) => { const q = r.getBoundingClientRect(), f = getComputedStyle(r); return q.width < 4 * b.width && q.left <= b.left + 2 && q.right >= b.right - 2 && q.top <= b.top + b.height / 2 && q.bottom >= b.top + b.height / 2 && f.fill !== "none" && f.fillOpacity !== "0" && !/, 0\)$/.test(f.fill); }).length; }); t.ok(back === 0, `${id}: the arrow label has ${back === null ? "no text" : back ? "a filled box behind it" : "a clear background"}`);
        await timing(page, { signal: src.signal.slice(0, 2), config: {} }); await page.evaluate(() => { const p = document.querySelector('.fe-rail [data-pane="appearance"]'); if (p.getAttribute("aria-pressed") !== "true") p.click(); }); await wait(page, 600);
        const start = page.locator('.fe-left input[data-key="tick"]:visible').first(), hint = await start.evaluate((e) => e.value || e.placeholder), every = page.locator('.fe-left input[data-key="every"]:visible').first(); await start.fill("0"); await start.press("Tab"); await wait(page, 600); await every.fill("0.5"); await every.press("Tab"); await wait(page, 900);
        // TM7 asks for steps below 1 only if WaveDrom has them; not judged here, the line prints what is drawn.
        const nums = (await drawing(page)).texts.map((x) => x.text.trim()).filter((s) => /^\d+(\.\d+)?$/.test(s)); t.ok(hint === "0" && nums[0] === "0", `${id}: numbering offers ${hint || "nothing"} as the start; every 0.5 draws ${list(nums, 5)}`);
        await page.locator('[data-view="source"]:visible').click(); await wait(page, 600); const code = await page.evaluate(() => { const e = document.querySelector(".td-code-editor"), a = document.querySelector(".td-line-numbers"), s = getComputedStyle(document.querySelector(".td-srctext")); return { lines: a?.textContent.trim().split(/\s+/).length ?? 0, mono: /mono/i.test(s.fontFamily), box: !!e }; }); t.ok(code.box && code.mono && code.lines > 1, `${id}: Source has ${code.lines} line numbers, ${code.mono ? "code" : "plain"} type`);
        errors(t, page, id);
      });
      await each(t, async (page, id) => {
        const found = new Set(), look = async (where) => { for (const n of [...await names(page), ...await read(page, () => [...document.querySelectorAll("legend, summary, h2, h3, h4, label, [data-tip]")].filter(__t.seen).map((e) => (e.dataset.tip ? e.dataset.tip : e.textContent).trim().slice(0, 80)))]) if (/\bframes?\b/i.test(n)) found.add(`"${n.slice(0, 40)}" (${where})`); };
        for (const key of id === "workbench" ? ["figure", "timing", "function", "sv"] : ["page"]) { if (key !== "page") { await tab(page, key); await wait(page, 1200); } await look(key); for (const p of ["frames", "node-levels"]) { const b = page.locator(`${rail(p)}:visible`).first(); if (await b.count()) { await b.click(); await wait(page, 500); await look(`${key}, ${p}`); } } }
        t.ok(!found.size, `${id}: ${found.size ? `still says Frames: ${list([...found])}` : "says Cycles, never Frames"}`);
      }, { pages: [["timing-diagram", "tools/timing-diagram/"], ["schematic-editor", "tools/schematic-editor/" + ADDER], WB] });
    }],

    49: ["Doc Generator outline: rename, add, move, nest and remove sections, restore their text, save, reload, export and import (DG2)", (t) => one(t, "doc-generator", async (page, id) => {
      const order = async () => (await titles(page)).map(([k]) => k), name = async (k) => (await titles(page)).find(([x]) => x === k)?.[1];
      await page.locator('textarea[data-sec="description"]').fill("Kept words."); await wait(page, 600); await outline(page); const first = await order(); t.ok(first.length > 5, `${id}: Edit outline lists ${first.length} sections`);
      await type(page, "title:description", "Overview"); t.ok((await name("description")) === "Overview", `${id}: a section is renamed to "${await name("description")}"`);
      await hit(page, "add-end"); const added = (await order()).filter((k) => !first.includes(k)); t.ok(added.length === 1, `${id}: Add section adds ${added.length}`); if (added.length) await type(page, `title:${added[0]}`, "Risks");
      if (added.length) { const at = (await order()).indexOf(added[0]); await hit(page, `up:${added[0]}`); const up = (await order()).indexOf(added[0]); t.ok(up < at, `${id}: Up moves it from place ${at + 1} to ${up + 1}`);
        await hit(page, `in:${added[0]}`); const nested = (await order()).find((k) => k.endsWith("/" + added[0])); t.ok(!!nested, `${id}: nesting puts it under ${nested ? nested.split("/")[0] : "nothing"}`); if (nested) { await hit(page, `out:${nested}`); t.ok((await order()).includes(added[0]), `${id}: and back out again`); } }
      await wait(page, 1200); await page.reload(); await ready(page); if (!(await page.locator('[data-fk^="title:"]').count())) await outline(page); t.ok((await name("description")) === "Overview" && (await titles(page)).some(([, v]) => v === "Risks"), `${id}: the outline is still there after a reload`);
      await hit(page, "remove:description"); t.ok(!(await order()).includes("description") && await has(page, "Removed text") && await has(page, "Kept words."), `${id}: a removed section keeps its text under Removed text`);
      const into = page.locator('[data-fk="restore:0"]'); if (await into.count()) { await into.click(); await wait(page, 600); if (!(await page.locator("textarea[data-sec]").count())) await outline(page); const home = await page.evaluate(() => [...document.querySelectorAll("textarea[data-sec]")].filter((e) => e.value.includes("Kept words.")).map((e) => e.dataset.sec)); t.ok(home.length === 1, `${id}: Restore puts the text in ${home.join(", ") || "no section"}`); } else t.ok(false, `${id}: no Restore button`);
      if (!(await page.locator('[data-fk="lib-save"]').count())) await outline(page); await type(page, "name", "Lab report"); await hit(page, "lib-save"); t.ok(await has(page, "Lab report"), `${id}: Save to my outlines ${await has(page, "Outline saved") ? "says so" : "gives no message"}`);
      const [file] = await Promise.all([page.waitForEvent("download"), page.click('[data-fk="lib-download"]')]), buffer = (await import("node:fs")).readFileSync(await file.path()), mine = await titles(page);
      await hit(page, "reset"); const reset = await order(); t.ok(reset.includes("description") && !(await titles(page)).some(([, v]) => v === "Risks"), `${id}: Reset to default gives the ${reset.length} sections back`);
      const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.click('[data-fk="imp-open"]')]); await chooser.setFiles({ name: file.suggestedFilename(), mimeType: "application/json", buffer }); await wait(page, 1000);
      const go = page.locator('main button:visible').filter({ hasText: /^(Import|Use this outline|Use|Apply|Add to my outlines)\b/ }).filter({ hasNotText: "file" }).first(); if (await go.count()) { await go.click(); await wait(page, 900); }
      if (!(await page.locator('[data-fk^="title:"]').count())) await outline(page); const now = await titles(page); t.ok(JSON.stringify(now) === JSON.stringify(mine), `${id}: importing ${file.suggestedFilename()} gives ${now.length} sections, ${mine.length} were exported`);
      errors(t, page, id);
    })],

    50: ["Six tools keep their work after a reload; an embed keeps its own copy and links nowhere; four modules open in the Workbench (SHELL2)", async (t) => {
      const FILL = {
        requirements: async (page) => { await page.fill('[data-role="customer-input"]', "Runs from a battery."); await page.click('[data-role="customer-add"]'); },
        "interface-definition": (page) => fillIn(page, "interface-definition"),
        "doc-generator": async (page) => { await page.locator('textarea[data-sec="description"]').fill("Runs from a battery."); },
        "block-diagram": async (page) => { await page.click(rail("symbols")); await wait(page, 600); await page.click('[data-cmd="place:box"]:visible'); const c = await page.locator("svg.fe-canvas").boundingBox(); await page.mouse.click(c.x + c.width / 2, c.y + c.height / 2); await page.keyboard.press("Escape"); },
        "fsm-editor": async (page) => { await placeState(page, "", 0.75, 0.6); },
        "timing-diagram": async (page) => { await page.click("[data-signal-menu]"); await wait(page, 300); await page.click('[data-add="spacer"], [data-signal="spacer"], .td-signal-menu :text("Spacer")'); },
      };
      const shows = (page, id) => page.evaluate((id) => ({ requirements: () => [...document.querySelectorAll("main *")].some((e) => !e.children.length && String(e.value ?? e.textContent).includes("Runs from a battery.")), "doc-generator": () => document.querySelector('textarea[data-sec="description"]')?.value === "Runs from a battery.", "block-diagram": () => document.querySelectorAll(".bd-block").length === 1, "fsm-editor": () => document.querySelectorAll(".fsm-state").length > 1, "interface-definition": () => [...document.querySelectorAll("#if-app *")].some((e) => (e.value ?? (e.children.length ? "" : e.textContent)) === "Block"), "timing-diagram": () => { const k = Object.keys(localStorage).find((k) => k.endsWith("timing-diagram/source")); return !!k && JSON.parse(localStorage.getItem(k)).signal.length === 1 && !document.querySelector(".fe-empty:not([hidden])")?.checkVisibility(); } })[id](), id);
      for (const query of ["", "?embed"]) await each(t, async (page, id) => {
        const keys = () => page.evaluate(() => Object.keys(localStorage).filter((k) => !/^(quarto|ts-palette)/.test(k))), before = await keys(); await FILL[id](page); const fresh = async () => (await keys()).filter((k) => !before.includes(k)); await until(page, async () => (await fresh()).some((k) => !k.includes("fe-rail/"))); await wait(page, 1000); const all = await fresh(), made = all.filter((k) => !k.includes("fe-rail/")), where = `${id}${query}`;
        t.ok(await shows(page, id), `${where}: the work is there before the reload`);
        if (query) { const out = all.filter((k) => !k.startsWith("embed/")); t.ok(made.length > 0 && !out.length, `${where}: ${out.length ? "writes the site's own copy: " + list(out) : `keeps its own copy (${list(made, 2) || "nothing saved"})`}`); }
        await page.reload(); await ready(page); const kept = made.length > 0 && await until(page, () => shows(page, id)); t.ok(kept, `${where}: the work is ${kept ? "" : "not "}there after a reload`);
        if (query) { const links = await read(page, () => [...document.querySelectorAll("a[href]")].filter((a) => __t.seen(a) && a.target !== "_blank" && !(a.getAttribute("href") ?? "").startsWith("#")).map((a) => a.getAttribute("href"))), leave = (await names(page)).filter((n) => /open in|send to/i.test(n)); t.ok(!links.length && !leave.length, `${where}: ${links.length || leave.length ? "leads away: " + list([...links, ...leave]) : "no link or button leads to another tool"}`); }
        errors(t, page, where);
      }, { pages: Object.keys(FILL).map((k) => [k, `tools/${k}/${query}`]) });
      await each(t, async (page, id) => {
        for (const key of ["requirements", "interface", "blocks", "document"]) { await tab(page, key); await wait(page, 1500); const s = await read(page, (q) => { const e = document.querySelector(q); return { seen: !!e && __t.seen(e), n: e ? __t.controls(e).length + e.querySelectorAll("svg.fe-canvas").length : 0, panes: [...document.querySelectorAll(".fe-rail [data-pane]")].filter(__t.seen).length }; }, sec(key)); t.ok(s.seen && s.n > 0 && (s.panes > 0 || key === "document"), `${id}: the ${key} tab shows ${s.n} controls and ${s.panes} rail panes`); }
        errors(t, page, id);
      }, { pages: [WB] });
    }],
  // UXFB1a (Blake, 2026-12-30): a slim icon strip on the left, a slim top bar, and a docked pane sized to its tool, on the other side.
  82: ["Shell: icon strip at most 32 px wide on the left, top bar at most 44 px high, pane 160 to 320 px on the right, no clipped tabs", (t) => each(t, async (page, id) => {
    await step(t, `${id}: open a rail pane`, async () => { const b = page.locator(".fe-rail [data-pane]:visible").first(); if (await b.count()) { await b.click(); await wait(page, 600); } });
    const l = await read(page, () => { const box = (q) => { const e = document.querySelector(q); return e && __t.seen(e) ? e.getBoundingClientRect() : null; };
      const rail = box(".fe-rail"), pane = box(".fe-left"), bar = box(".fe-toolbar"), tabs = document.querySelector(".fe-tabs");
      return { rail: rail && [rail.x, rail.width], pane: pane && [pane.x, pane.width], bar: bar && bar.height, tabs: tabs ? tabs.scrollWidth - tabs.clientWidth : 0, mid: innerWidth / 2 }; });
    if (l.rail) t.ok(l.rail[1] <= 32 && l.rail[0] < l.mid, `${id}: icon strip ${Math.round(l.rail[1])} px at x ${Math.round(l.rail[0])}`);
    if (l.pane) t.ok(l.pane[1] >= 160 && l.pane[1] <= 320 && l.pane[0] > l.mid, `${id}: pane ${Math.round(l.pane[1])} px at x ${Math.round(l.pane[0])}`);
    if (l.bar) t.ok(l.bar <= 44, `${id}: top bar ${Math.round(l.bar)} px high (limit 44)`);
    t.ok(l.tabs <= 1, `${id}: tabs overflow by ${l.tabs} px`);
    errors(t, page, id);
  })],
  };
};
