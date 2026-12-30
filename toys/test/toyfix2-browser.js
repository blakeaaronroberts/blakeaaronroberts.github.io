// Run after rendering, with scripts/browser's packages installed: node toys/test/toyfix2-browser.js
import { chrome, open, serve } from "../../scripts/browser/lib.js";

const server = await serve("_site"), browser = await chrome();
let failed = 0;
const ok = (c, m) => { console.log(`${c ? "PASS" : "FAIL"} ${m}`); if (!c) failed++; };
async function on(toy, run) {
  const page = await open(browser, `${server.base}toys/${toy}.html${toy === "aftercurrent" ? "?backend=cpu" : ""}`, { settle: false });
  try {
    await page.waitForTimeout(2500);
    await run(page);
    ok(!page.errors.length, `${toy}: no page errors ${page.errors.join("; ")}`);
  } catch (e) { ok(false, `${toy}: ${e.message.split("\n")[0]}`); } finally { await page.context().close(); }
}
const pagehide = (page) => page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true })));

try {
  await on("orbit-loom", async (page) => {
    const eq = () => page.evaluate(() => document.querySelector("#loomSvgDescription").textContent);
    ok(!(await page.isChecked("#loomMotion")), "10: reduced motion leaves drift off");
    const a = await eq(); await page.waitForTimeout(800);
    ok(a === await eq(), "10: pattern is still");
    await page.evaluate(() => document.querySelector("#loomReset").click());
    ok(!(await page.isChecked("#loomMotion")), "10: Reset keeps drift off");
  });
  await on("aftercurrent", async (page) => {
    await page.locator("#instruments").click();
    const summary = page.locator("#drawer summary:visible").nth(1);
    const open = () => summary.evaluate((s) => s.parentElement.open);
    const was = await open(), run = () => page.evaluate(() => [...document.querySelectorAll("#ac button")].map((b) => b.textContent).join("|"));
    const labels = await run();
    await summary.focus(); await page.keyboard.press("Space");
    ok((await open()) !== was && (await run()) === labels, "6: Space toggles the section and nothing else");
    const sound = page.locator("#audio");
    await sound.evaluate((b) => b.click()); await page.waitForTimeout(500);
    await pagehide(page);
    await sound.evaluate((b) => b.click()); await page.waitForTimeout(500);
    ok((await sound.textContent()) === "Disable sound", `7: sound works after pagehide (${await sound.textContent()})`);
  });
  await on("harmonic-loom", async (page) => {
    await page.evaluate(() => { window.played = 0; const p = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { window.played++; return p.apply(this, a); }; });
    const played = () => page.evaluate(() => window.played);
    await page.locator(".studio-pane .ui-select:visible").first().focus();
    await page.keyboard.press("q"); await page.waitForTimeout(500);
    ok((await played()) === 0, "11: a key on a dropdown plays no pad");
    await page.locator(".studio-pane input[type=range]:visible").first().focus();
    await page.keyboard.press("q"); await page.waitForTimeout(800);
    ok((await played()) > 0, "12: pad keys work with a slider focused");
  });
  await on("conway", async (page) => {
    const free = await page.evaluate(() => { const e = new KeyboardEvent("keydown", { key: "ArrowLeft", altKey: true, bubbles: true, cancelable: true }); document.querySelector("#gameCanvas").dispatchEvent(e); return !e.defaultPrevented; });
    ok(free, "15: Alt+Left is not swallowed");
    await page.evaluate(() => { window.real = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new DOMException("full", "QuotaExceededError"); }; });
    const notice = () => page.evaluate(() => !document.querySelector("#historyStorageNotice").hidden);
    await page.waitForTimeout(2500);
    ok(await notice(), "5: a failed write is reported");
    await page.evaluate(() => { Storage.prototype.setItem = window.real; });
    await page.waitForTimeout(2500);
    ok(!(await notice()), "5: history resumes once storage is free");
  });
  await on("still-point", async (page) => {
    await page.evaluate(() => { window.tones = 0; const p = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (...a) { window.tones++; return p.apply(this, a); }; });
    const tap = async () => { await page.locator("canvas").first().focus(); await page.keyboard.press("Enter"); await page.waitForTimeout(400); };
    const sound = page.getByRole("button", { name: /^Sound o/ });
    await sound.click(); await page.waitForTimeout(1500); await tap();
    await pagehide(page);
    const before = await page.evaluate(() => window.tones);
    await sound.click(); await page.waitForTimeout(300); await tap();
    ok((await page.evaluate(() => window.tones)) > before, "8: tones after pagehide");
  });
} finally { await browser.close(); server.close(); }
process.exit(failed ? 1 : 0);
