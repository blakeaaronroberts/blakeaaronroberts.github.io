// BUG14: full-width work, mode switch, no internal-check or intro text, substeps in the Export window.
import { installDom } from "../../../requirements/test/dom.js";
import { filesProvider } from "../../../shared/src/logic/chrome.js";
import { mount } from "../src/index.js";
import { S } from "../src/strings.js";

const assert = (x, m) => { if (!x) throw new Error(m ?? "assertion failed"); };
const schemaUrl = new URL("../../../shared/src/logic/model/schema/function.schema.json", import.meta.url).href;
const read = (p) => Deno.readTextFileSync(new URL(p, import.meta.url));
const page = async (options) => {
  const { root, win } = installDom();
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: () => null, setItem() {} } });
  globalThis.window = Object.assign(win, { MathJax: { typesetPromise: () => Promise.resolve(), typesetClear() {}, startup: { promise: Promise.resolve() } } });
  const tool = await mount(root, { schemaUrl, params: new URLSearchParams({ expr: "(A + B)(C + D)", goal: "sop" }), ...options });
  return { root, tool };
};
const opts = { sanitizeOps: false, sanitizeResources: false };
const tab = (root, name) => [...root.querySelectorAll(".ts-tabs button")].find((b) => b.textContent === name);
// STAB2: on the page the modes are an icon menu; hosted they stay tabs.
const mode = (root) => root.querySelectorAll(".fe-toolbar .ui-select-icon").find((m) => m.options?.some(([v]) => v === S.yourTurn));
const go = (root, name) => { const m = mode(root); if (m) { m.value = name; m.fire("change"); } else tab(root, name).onclick(); };

for (const chrome of [true, false]) {
  Deno.test({ name: `BUG14 ${chrome ? "page" : "hosted"}: header only, no check note, no canonical algebra; Your turn is a mode`, ...opts }, async () => {
    const { root, tool } = await page({ chrome });
    assert(root.querySelector(".sv-head")?.textContent === "Minimal sum of products (SOP)", "header");
    assert(!root.querySelector(".sv-checked") && !root.querySelector(".sv-canonical") && !root.querySelector(".an-info"), "removed text");
    assert(!root.querySelector(".sv-turn"), "solve mode first");
    go(root, S.yourTurn);
    assert(root.querySelector(".sv-turn"), "your turn");
    go(root, S.solveMode);
    assert(!root.querySelector(".sv-turn"), "back");
    tool.destroy();
  });
}

Deno.test({ name: "BUG14: ?turn=1 starts in Your turn", ...opts }, async () => {
  const { root, tool } = await page({ chrome: true, params: new URLSearchParams({ expr: "A + AB", goal: "sop", turn: "1" }) });
  assert(root.querySelector(".sv-turn"));
  assert(mode(root).value === S.yourTurn);
  tool.destroy();
});

Deno.test("BUG14: the Export window's options reach the files", () => {
  let got = null;
  const p = filesProvider(() => [{ id: "a", label: "A", files: (v) => [{ name: "a.txt", text: v.substeps ? "all" : "short" }] }], (n, t) => { got = t; },
    () => [{ kind: "check", name: "substeps", label: "Include substeps", checked: false }]);
  p.begin();
  assert(p.describe("data").options[0].name === "substeps");
  const state = { items: ["a"], values: { substeps: true } };
  assert(p.files("data", state).files[0].data === "all");
  p.run("data", state);
  assert(got === "all");
});

Deno.test("BUG14: the page has no intro, and fills the width", () => {
  assert(!read("../index.qmd").includes("ts-intro"));
  assert(/\.lg-work[^{]*\{[^}]*width: 100%/.test(read("../src/solver.css")));
});
