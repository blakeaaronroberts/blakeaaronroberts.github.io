// Checks 100 to 106: TM5 (Workbench timing editor edit options), scenarios 1 to 6 of proposals/tm5-plan.md. 7 is checks 47, 48 and 70.
import { open, ready, tab } from "./lib.js";

export function tm5Checks({ one, wait, rail }) {
  const SRC = { signal: [{ name: "A", wave: "0101" }, { name: "B", wave: "0011" }] };
  const WB = "tools/workbench/";
  const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("timing-diagram/source") ?? "null"));
  const lanes = async (page) => ((await stored(page))?.signal ?? []).map((s) => (s.name ? `${s.name}:${s.wave}` : "-")).join();
  /** The Workbench's Timing tab showing `source`. */
  const dock = async (t, fn, { source = SRC, width = 1280 } = {}) => {
    let page;
    try {
      page = await open(t.browser, t.base + WB, { width, settle: false }); await ready(page);
      await page.evaluate((s) => { localStorage.setItem("timing-diagram/source", JSON.stringify(s)); localStorage.removeItem("figure-editor/autosave"); }, source);
      await page.reload(); await ready(page); await tab(page, "timing"); await wait(page, 800);
      await view(page, "source"); await page.locator(".td-srctext:visible").fill(JSON.stringify(source)); await press(page, '[data-do="src-apply"]'); await view(page, "diagram");
      await fn(page, "workbench, Timing tab");
      t.ok(!page.errors.length, `no page errors${page.errors.length ? ": " + page.errors[0] : ""}`);
    } catch (e) { t.ok(false, e.message.split("\n")[0].slice(0, 200)); }
    finally { await page?.context().close(); }
  };
  const view = async (page, key) => { await page.locator(`[data-view="${key}"]:visible`).first().click(); await wait(page, 500); };
  const press = async (page, sel) => { await page.locator(`${sel}:visible`).first().click(); await wait(page, 600); };
  const undo = async (page) => { await view(page, "diagram"); await press(page, '.td-canvas-bar [data-do="undo"]'); };
  /** A control in the Workbench's sidebar: open the Timing pane and its Appearance block first. */
  const side = async (page, act) => {
    const target = page.locator(`[data-do="${act}"]`).first();
    if (!(await target.isVisible())) await press(page, rail("timing-controls"));
    if (!(await target.isVisible())) await page.locator(".td-side-look > summary:visible").first().click();
    await target.click(); await wait(page, 800);
  };

  return {
    100: ["TM5: Workbench timing Source view has the five source buttons; a bad source changes nothing; a good one is one Undo step", (t) => dock(t, async (page, id) => {
      await view(page, "source");
      const shown = await page.evaluate(() => [...document.querySelectorAll(".td-source [data-do]")].filter((e) => e.checkVisibility()).map((e) => e.textContent.trim()));
      t.ok(["Use this source", "Upload source", "Clear", "Save source", "Copy"].every((x) => shown.includes(x)), `${id}: Source buttons ${shown.join(", ")}`);
      const box = page.locator(".td-srctext:visible"), before = await lanes(page);
      await box.fill("{ signal: [ "); await press(page, '[data-do="src-apply"]');
      const error = await page.evaluate(() => [...document.querySelectorAll("[data-error], .fe-status")].filter((e) => e.checkVisibility()).map((e) => e.textContent.trim()).filter(Boolean).join(" | "));
      t.ok((await lanes(page)) === before, `${id}: after bad JSON the diagram is ${await lanes(page)}`);
      t.ok(error.length > 0, `${id}: a message is visible: "${error.slice(0, 100)}"`);
      await box.fill(JSON.stringify({ signal: [{ name: "Z", wave: "1010" }] })); await press(page, '[data-do="src-apply"]');
      t.ok((await lanes(page)) === "Z:1010", `${id}: after Use this source the diagram is ${await lanes(page)}`);
      await undo(page);
      t.ok((await lanes(page)) === before, `${id}: one Undo gives ${await lanes(page)}`);
    })],
    101: ["TM5: + Spacer adds one empty lane and one Undo removes it", (t) => dock(t, async (page, id) => {
      await press(page, '.td-canvas-bar [data-do="add-spacer"]');
      t.ok((await lanes(page)) === "A:0101,B:0011,-", `${id}: after + Spacer ${await lanes(page)}`);
      await undo(page);
      t.ok((await lanes(page)) === "A:0101,B:0011", `${id}: after Undo ${await lanes(page)}`);
    })],
    102: ["TM5: Natural size and Fit change the drawing's width at 1280 px; at 375 px the page does not overflow", async (t) => {
      for (const width of [1280, 375]) await dock(t, async (page, id) => {
        const drawn = () => page.evaluate(() => { const s = document.querySelector(".td-drawing svg"); return { w: Math.round(Number(s.getAttribute("width"))), room: document.querySelector(".td-view").clientWidth, over: document.documentElement.scrollWidth - innerWidth }; });
        const first = await drawn();
        if (width < 500) {   // a phone has no rail, so no Natural size or Fit: the drawing scrolls in its own view, not the page
          t.ok(first.over <= 1, `${id}, ${width} px: page overflows by ${first.over} (drawing ${first.w}, room ${first.room})`);
          return;
        }
        await side(page, "natural"); const natural = await drawn();
        await side(page, "fit"); const fit = await drawn();
        t.ok(natural.w > fit.w, `${id}, ${width} px: Natural size draws ${natural.w} px, Fit ${fit.w} px (first ${first.w}, room ${fit.room})`);
        t.ok(fit.w <= fit.room + 1 && fit.over <= 1, `${id}, ${width} px: fitted drawing ${fit.w} in ${fit.room}; page overflows by ${fit.over}`);
      }, { width, source: { signal: [{ name: "A", wave: "01".repeat(30) }] } });
    }],
    103: ["TM5: Fit to slide sizes the diagram to the slide's timing region, or says there is none", (t) => dock(t, async (page, id) => {
      await side(page, "fit-slide");
      const said = await page.evaluate(() => [...document.querySelectorAll(".fe-status")].filter((e) => e.checkVisibility()).map((e) => e.textContent.trim()).join(" "));
      t.ok(/^(Sized to|The slide has no timing region)/.test(said), `${id}: "${said}"`);
    })],
    104: ["TM5: New asks first, empties the diagram only, and one Undo brings it back", (t) => dock(t, async (page, id) => {
      const asked = []; page.on("dialog", (d) => asked.push(d.message()));
      const figure = () => page.evaluate(() => { const d = window.figureEditor?.doc; return d ? JSON.stringify([d.elements, d.frames ?? d.groups?.frames ?? null]) : null; });
      const before = await lanes(page), drawing = await figure();
      await view(page, "source"); await press(page, '.td-source [data-do="new"]');
      t.ok(asked.length === 1, `${id}: ${asked.length} confirm: ${asked[0] ?? "none"}`);
      t.ok((await lanes(page)) === "" && (await figure()) === drawing, `${id}: after New the diagram is "${await lanes(page)}"; the figure is ${(await figure()) === drawing ? "unchanged" : "changed"}`);
      await undo(page);
      t.ok((await lanes(page)) === before, `${id}: one Undo gives ${await lanes(page)}`);
    })],
    105: ["TM5: Open trace draws a trace/0.1 file as one Undo step; a bad file changes nothing", (t) => dock(t, async (page, id) => {
      await view(page, "source");
      const load = async (name, text) => { const [c] = await Promise.all([page.waitForEvent("filechooser"), press(page, '.td-source [data-do="open-trace"]')]); await c.setFiles({ name, mimeType: "application/json", buffer: Buffer.from(text) }); await wait(page, 800); };
      const before = await lanes(page);
      await load("bad.json", '{"schema":"nope"}');
      t.ok((await lanes(page)) === before, `${id}: a bad file leaves ${await lanes(page)}`);
      await load("run.trace.json", JSON.stringify({ schema: "trace/0.1", signals: ["p", "q"], steps: [{ values: { p: 0, q: 1 } }, { values: { p: 1, q: 1 } }] }));
      t.ok((await lanes(page)) === "p:01,q:1.", `${id}: the trace draws ${await lanes(page)}`);
      await undo(page);
      t.ok((await lanes(page)) === before, `${id}: one Undo gives ${await lanes(page)}`);
    })],
    106: ["TM5: the Timing and SystemVerilog source boxes share font, size, line height and gutter", (t) => dock(t, async (page, id) => {
      const style = (box) => page.evaluate((box) => { const e = [...document.querySelectorAll(box)].find((x) => x.checkVisibility()); if (!e) return null; const s = getComputedStyle(e); return [s.fontFamily, s.fontSize, s.lineHeight].join(" / "); }, box);
      await view(page, "source");
      const timing = await style(".td-source textarea.code-entry"), tg = await style(".td-line-numbers");
      await tab(page, "sv"); await wait(page, 800);
      const sv = await style('[data-sec="sv"] textarea.code-entry, textarea.code-entry');
      t.ok(!!timing && timing === sv, `${id}: Timing ${timing}; SystemVerilog ${sv}; Timing gutter ${tg}`);
    })],
  };
}
