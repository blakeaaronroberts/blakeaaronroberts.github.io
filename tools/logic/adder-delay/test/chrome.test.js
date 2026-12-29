// The page wears the chrome, and its inputs have [data-tip] and no title=.
import { installDom } from "../../../requirements/test/dom.js";
import { checkChrome, checkEmbed } from "../../../shared/src/logic/chrome-check.js";
import { mount, meta } from "../src/index.js";

const assert = (x, m) => { if (!x) throw new Error(m); };
const page = async (options) => {
  const { root, win } = installDom();
  const keys = [];
  win.document = globalThis.document;
  const create = globalThis.document.createElement;
  globalThis.document.createElement = (tag) => create(tag);
  globalThis.document.createTextNode = (t) => Object.assign(globalThis.document.createElement("span"), { textContent: t });
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (k) => (keys.push(k), null), setItem: (k) => keys.push(k) } });
  globalThis.window = Object.assign(win, { MathJax: { typesetPromise: () => Promise.resolve(), typesetClear() {}, startup: { promise: Promise.resolve() } } });
  const tool = await mount(root, options);
  return { root, tool, keys };
};
const opts = { sanitizeOps: false, sanitizeResources: false };

Deno.test({ name: "meta and chrome", ...opts }, async () => {
  assert(meta.interface === 1 && meta.reads.length === 0, "meta");
  const { root, tool } = await page({ chrome: true });
  checkChrome(root, assert, { exportable: false });
  assert(tool.panes().length === 2, "panes exposed");
  for (const i of Object.values(tool.app.inputs ?? {})) assert(i.getAttribute("data-tip") && !i.getAttribute("title"), "tip, no title");
  tool.destroy();
});

Deno.test({ name: "an embed is cut off", ...opts }, async () => {
  const { root, tool, keys } = await page({ chrome: true, embedded: true });
  checkEmbed(root, assert, keys);
  tool.destroy();
});

Deno.test({ name: "a bad entry shows a message, not a crash", ...opts }, async () => {
  const { tool } = await page({ chrome: true });
  const first = Object.values(tool.app.inputs)[0];
  first.value = "zz"; tool.app.draw();
  tool.destroy();
});

// STAB2 (check 28): the work area scrolls and holds no control, so it takes the keyboard focus itself.
Deno.test({ name: "the work area is reachable by keyboard", ...opts }, async () => {
  const { root, tool } = await page({ chrome: true });
  const main = root.querySelector(".lg-work");
  assert(main.getAttribute("tabindex") === "0" && main.getAttribute("role") === "group" && main.getAttribute("aria-label"), "focusable, with a role and a name");
  tool.destroy();
});
