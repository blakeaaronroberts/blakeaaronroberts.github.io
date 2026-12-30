// SLIDESBUG: in real Chrome, typing in the Markdown box changes the slides, and Export lists its files however early it is opened.
//   quarto render, then: node tools/slides/test/browser/typing.mjs [site folder]     (needs `npm ci --ignore-scripts` in scripts/browser)
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { chrome, open, serve } from "../../../../scripts/browser/lib.js";

const server = await serve(process.argv[2] ?? fileURLToPath(new URL("../../../../_site", import.meta.url))), browser = await chrome();
const url = `${server.base}tools/slides/`, BOX = "textarea.slides-source";
let bad = 0;
const ok = (pass, message) => { if (!pass) bad++; console.log(`${pass ? "PASS" : "FAIL"}  ${message}`); };
const deck = (page) => page.evaluate(() => ({
  list: [...document.querySelectorAll(".slides-list > li")].map((li) => li.textContent.trim()),
  drawn: [...document.querySelector("iframe.slides-preview").contentDocument.querySelectorAll("h1")].map((h) => h.textContent.trim()),
  css: document.querySelector("[data-theme-css]").value,
}));
async function exported(page) {
  const waiting = page.waitForEvent("download", { timeout: 20000 }).catch(() => null);
  await page.waitForFunction(() => document.querySelectorAll(".fe-xw-pick").length > 0, null, { timeout: 20000 });
  await page.click(".fe-xw-go");
  const file = await waiting;
  if (!file) throw new Error("no file was downloaded");
  return { name: file.suggestedFilename(), text: fs.readFileSync(await file.path(), "utf8") };
}
async function run(name, options, fn) {
  let page;
  try { page = await open(browser, url, options); await fn(page); ok(!page.errors.length, `${name}: no page errors ${page.errors.join("; ")}`); }
  catch (e) { ok(false, `${name}: ${e.message.split("\n")[0]}`); }
  finally { await page?.context().close(); }
}

await run("typing", {}, async (page) => {
  ok((await page.inputValue(BOX)).length > 0, "typing: the Markdown box holds the sample deck");
  ok((await deck(page)).css === "", "typing: the theme CSS box is empty");
  await page.click(BOX); await page.keyboard.press("Control+A");
  await page.keyboard.type("# Typed one\n\n---\n\n# Typed two");
  await page.waitForTimeout(1500);
  const now = await deck(page);
  ok(now.list.length === 2 && now.list[0].includes("Typed one"), `typing: slide list ${JSON.stringify(now.list)}`);
  ok(now.drawn.join() === "Typed one,Typed two", `typing: slides drawn ${JSON.stringify(now.drawn)}`);
  await page.keyboard.type(" and more"); await page.keyboard.press("Control+Enter");   // Export inside the typing pause
  const f = await exported(page);
  ok(f.text.includes("Typed two and more"), `typing: ${f.name} holds the last words typed`);
  await page.reload({ waitUntil: "load" }); await page.waitForTimeout(2500);
  ok((await page.inputValue(BOX)).includes("Typed two and more"), "typing: the draft is kept after a reload");
});
for (let i = 1; i <= 4; i++) await run(`early export ${i}`, { settle: false }, async (page) => {
  await page.waitForFunction(() => { const b = document.querySelector('[data-cmd="exportWindow"]'); b?.click(); b?.click(); return !!document.querySelector(".fe-xw")?.open; }, null, { timeout: 20000 });
  ok(await page.locator(".fe-xw").count() === 1, `early export ${i}: pressed twice, one window`);
  const drawing = await page.isDisabled("[data-print]"), f = await exported(page);
  ok(f.text.length > 0 && /<section/.test(f.text), `early export ${i}: opened ${drawing ? "while drawing" : "after drawing"}, ${f.name} ${f.text.length} characters`);
});
await browser.close(); server.close();
console.log(bad ? `${bad} failed` : "all passed");
process.exit(bad ? 1 : 0);
