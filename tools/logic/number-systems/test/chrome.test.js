// SHELL2.11: the number systems page wears the Tier B chrome.
import { installDom } from "../../../requirements/test/dom.js";
import { checkChrome, checkEmbed } from "../../../shared/src/logic/chrome-check.js";
import { mount } from "../src/index.js";

const assert = (x, m) => { if (!x) throw new Error(m); };
const schemaUrl = new URL("../../../shared/src/logic/model/schema/function.schema.json", import.meta.url).href;
const page = async (options) => {
  const { root, win } = installDom();
  const keys = [];
  win.document = globalThis.document;
  // the views read a select's value: the chosen option's, else the first's
  const create = globalThis.document.createElement;
  globalThis.document.createElement = (tag) => {
    const e = create(tag);
    if (tag === "select") { let v; Object.defineProperty(e, "value", { get: () => v ?? (e.children.find((o) => o.selected) ?? e.children[0])?.value ?? "", set: (x) => { v = x; }, configurable: true }); }
    return e;
  };
  globalThis.document.createTextNode = (t) => Object.assign(globalThis.document.createElement("span"), { textContent: t });
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (k) => (keys.push(k), null), setItem: (k) => keys.push(k) } });
  globalThis.window = Object.assign(win, { MathJax: { typesetPromise: () => Promise.resolve(), typesetClear() {}, startup: { promise: Promise.resolve() } } });
  const tool = await mount(root, { schemaUrl, ...options });
  return { root, tool, keys };
};

Deno.test({ name: "number systems: chrome and panes", sanitizeOps: false, sanitizeResources: false }, async () => {
  const { root, tool } = await page({ chrome: true });
  checkChrome(root, assert, { exportable: false });
  assert(tool.panes().length === 2, "panes exposed");
  tool.destroy();
});

Deno.test({ name: "number systems: an embed is cut off", sanitizeOps: false, sanitizeResources: false }, async () => {
  const { root, tool, keys } = await page({ chrome: true, embedded: true });
  checkEmbed(root, assert, keys);
  tool.destroy();
});

Deno.test({ name: "number systems: hosted mount keeps the plain toolbar", sanitizeOps: false, sanitizeResources: false }, async () => {
  const { root, tool } = await page({});
  assert(!root.querySelector(".fe") && root.querySelector(".ts-toolbar"), "plain");
  tool.destroy();
});
