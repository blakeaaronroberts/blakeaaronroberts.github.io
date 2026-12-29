// SHELL2.11: the K-map page wears the Tier B chrome.
import { installDom } from "../../../requirements/test/dom.js";
import { checkChrome, checkEmbed } from "../../../shared/src/logic/chrome-check.js";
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

Deno.test({ name: "K-map: chrome, panes and export", sanitizeOps: false, sanitizeResources: false }, async () => {
  const { root, tool } = await page({ chrome: true });
  checkChrome(root, assert);
  assert(tool.panes().length === 2, "panes exposed");
  tool.destroy();
});

Deno.test({ name: "K-map: an embed is cut off", sanitizeOps: false, sanitizeResources: false }, async () => {
  const { root, tool, keys } = await page({ chrome: true, embedded: true });
  checkEmbed(root, assert, keys);
  tool.destroy();
});

Deno.test({ name: "K-map: hosted mount keeps the plain toolbar", sanitizeOps: false, sanitizeResources: false }, async () => {
  const { root, tool } = await page({});
  assert(!root.querySelector(".fe") && root.querySelector(".ts-toolbar"), "plain");
  tool.destroy();
});

// BUG6: the copy controls sit in the shell, and the LaTeX choice is one row with its buttons.
const quiet = { sanitizeOps: false, sanitizeResources: false };
Deno.test({ name: "K-map: copy and export sit in the Results pane", ...quiet }, async () => {
  const { root, tool } = await page({ chrome: true });
  assert(root.querySelector(".lg-results .an-export .km-latex select"), "in the Results pane");
  assert(!root.querySelector(".an-results .an-export"), "not under the map");
  assert(!root.querySelector(".km-ctl select"), "the LaTeX choice is not a stacked field");
  assert(tool.app.exports().some((i) => i.id === "expression"), "the same files are offered to a host");
  tool.destroy();
});

Deno.test({ name: "K-map: a host may say where copy and export go; without one they follow the map", ...quiet }, async () => {
  const slot = (await page({})).root.ownerDocument.createElement("div");
  const hosted = await page({ exportSlot: slot });
  assert(slot.querySelector(".an-export") && !hosted.root.querySelector(".an-export"), "in the slot");
  hosted.tool.destroy();
  assert(!slot.querySelector(".an-export"), "destroy empties the slot");
  const plain = await page({});
  assert(plain.root.querySelector(".an-results .an-export"), "under the map");
  plain.tool.destroy();
});

// STAB2 (check 28): the only text inside a cell's button is its value, and the button's name says that value.
Deno.test({ name: "K-map: a cell's name holds the text it shows, X included", ...quiet }, async () => {
  const { root, tool } = await page({ chrome: true });
  globalThis.document.querySelectorAll = (sel) => root.querySelectorAll(sel);   // a press puts the focus back on its cell
  const cells = () => root.querySelectorAll(".km-cell");
  const check = (cell, value) => {
    const shown = cell.querySelectorAll("text").map((t) => t.textContent), name = cell.getAttribute("aria-label");
    assert(shown.length === 1 && shown[0] === value, `one text, ${value}: ${shown}`);
    assert(name.includes(`: ${value}`), `name says ${value}: ${name}`);
  };
  assert(cells().length > 0, "cells");
  for (const value of ["1", "X", "0"]) { cells()[0].fire("click"); check(cells()[0], value); }
  const numbers = root.querySelectorAll(".km-svg .km-minterm");
  assert(numbers.length === cells().length && numbers.every((n) => n.getAttribute("aria-hidden") === "true"), "minterm numbers stay on the map, outside the buttons");
  tool.destroy();
});
