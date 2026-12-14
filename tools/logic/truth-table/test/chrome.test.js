// SHELL2.11a: the truth table page wears the Tier B chrome.
import { installDom } from "../../../requirements/test/dom.js";
import { checkChrome, checkEmbed } from "../../../shared/src/logic/chrome-check.js";
import { filesProvider } from "../../../shared/src/logic/chrome.js";
import { mount } from "../src/index.js";

const assert = (x, m) => { if (!x) throw new Error(m); };
const schemaUrl = new URL("../../../shared/src/logic/model/schema/function.schema.json", import.meta.url).href;
const page = async (options) => {
  const { root, win } = installDom();
  const keys = [];
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (k) => (keys.push(k), null), setItem: (k) => keys.push(k) } });
  globalThis.window = Object.assign(win, { MathJax: { typesetPromise: () => Promise.resolve(), typesetClear() {}, startup: { promise: Promise.resolve() } } });
  const tool = await mount(root, { schemaUrl, ...options });
  return { root, tool, keys };
};

Deno.test({ name: "truth table: chrome, panes and export", sanitizeOps: false, sanitizeResources: false }, async () => {
  const { root, tool } = await page({ chrome: true });
  checkChrome(root, assert);
  assert(tool.panes().length === 2, "panes exposed");
  tool.destroy();
});

Deno.test({ name: "truth table: an embed is cut off", sanitizeOps: false, sanitizeResources: false }, async () => {
  const { root, tool, keys } = await page({ chrome: true, embedded: true });
  checkEmbed(root, assert, keys);
  tool.destroy();
});

Deno.test({ name: "truth table: hosted mount keeps the plain toolbar", sanitizeOps: false, sanitizeResources: false }, async () => {
  const { root, tool } = await page({});
  assert(!root.querySelector(".fe") && root.querySelector(".ts-toolbar"), "plain");
  tool.destroy();
});

Deno.test("the Export window's file list: ticked files download, one that cannot be made says why", () => {
  const saved = [];
  const p = filesProvider(() => [
    { id: "a", label: "A", files: () => [{ name: "a.txt", text: "x" }] },
    { id: "b", label: "B", files: () => { throw new Error("no schema"); } },
  ], (n) => saved.push(n));
  p.begin();
  const items = p.describe().items;
  assert(items[0].checked && items[1].disabled && items[1].why === "no schema", "items");
  assert(p.files("data", { items: ["a", "b"] }).files[0].path === "a.txt", "files");
  p.run("data", { items: ["a", "b"] });
  assert(saved.join() === "a.txt", "downloaded");
});

// BUG6: the copy controls sit in the shell, not under the table.
const withTable = () => new URLSearchParams("expr=F = AB");
const quiet = { sanitizeOps: false, sanitizeResources: false };
Deno.test({ name: "truth table: copy and export sit in the Results pane", ...quiet }, async () => {
  const { root, tool } = await page({ chrome: true, params: withTable() });
  assert(root.querySelector(".lg-results .an-export button"), "in the Results pane");
  assert(!root.querySelector(".an-results .an-export"), "not under the table");
  assert(!root.querySelector(".an-results .an-bar"), "the Enter rows tab replaces Edit as rows");
  assert(tool.app.exports().some((i) => i.id === "csv"), "the same files are offered to a host");
  tool.destroy();
});

Deno.test({ name: "truth table: a host may say where copy and export go; without one they follow the table", ...quiet }, async () => {
  const slot = (await page({})).root.ownerDocument.createElement("div");
  const hosted = await page({ params: withTable(), exportSlot: slot });
  assert(slot.querySelector(".an-export") && !hosted.root.querySelector(".an-export"), "in the slot");
  hosted.tool.destroy();
  assert(!slot.querySelector(".an-export"), "destroy empties the slot");
  const plain = await page({ params: withTable() });
  assert(plain.root.querySelector(".an-results .an-export"), "under the table");
  plain.tool.destroy();
});
