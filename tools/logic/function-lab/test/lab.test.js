// BUG5: one function input; every view mounts alone and follows the one function.
import { installDom } from "../../../requirements/test/dom.js";
import { checkChrome } from "../../../shared/src/logic/chrome-check.js";
import { mount, mountView, meta, VIEW_NAMES, functionOfCircuit } from "../src/index.js";
import { circuitText } from "../src/views.js";
import { expressionsOf } from "../src/app.js";
import { metaProblems } from "../../../shared/src/tool.js";
import { functionsFromExpressions } from "../../../shared/src/logic/table.js";
import { functionsOf, functionText } from "../../../shared/src/logic/functions.js";

const assert = (x, m) => { if (!x) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const schemaUrl = new URL("../../../shared/src/logic/model/schema/function.schema.json", import.meta.url).href;
const fns = (text) => functionText(functionsFromExpressions(text).functions);
const tables = (text) => functionsOf(text).map((f) => f.table);
const dom = () => {
  const { root, win } = installDom();
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: () => null, setItem() {} } });
  globalThis.window = Object.assign(win, { MathJax: { typesetPromise: () => Promise.resolve(), typesetClear() {}, startup: { promise: Promise.resolve() } } });
  return root;
};
const opts = { sanitizeOps: false, sanitizeResources: false };

Deno.test("meta is complete", () => eq(metaProblems(meta), []));

Deno.test("a function goes to a circuit in each style and comes back the same", () => {
  const list = functionsOf(fns("F = AB + A'C"));
  for (const style of ["sop", "pos", "nand"]) eq(tables(functionOfCircuit(circuitText(list, style)).text), tables(fns("F = AB + A'C")), style);
});

Deno.test("functions are written back as named expressions", () => {
  eq(expressionsOf(functionsOf(fns("Y = A + B; Z = AB"))), "Y = A + B\nZ = AB");
});

for (const name of VIEW_NAMES) {
  Deno.test({ name: `the ${name} view mounts alone`, ...opts }, async () => {
    const root = dom();
    const view = await mountView(name, root, { schemaUrl, drawing: false });
    const r = view.load(fns("F = AB + A'C"));
    assert(r.shown, r.message);
    assert(!root.querySelector("textarea"), "a view has no input of its own");
    view.destroy();
  });
}

Deno.test({ name: "one input feeds every view; an edit in a view comes back to it", ...opts }, async () => {
  const root = dom();
  const tool = await mount(root, { schemaUrl, chrome: true, drawing: false });
  checkChrome(root, assert);
  const app = tool.app, changes = [];
  tool.on("change", (e) => changes.push(e.text));
  app.input.value = "Y = AB";
  app.input.fire("input");
  await app.settled();
  eq(tables(tool.save("function")), ["0001"]);
  for (const name of VIEW_NAMES) { await app.show(name); assert(app.view(name), name); }
  eq(changes.length, 1);
  eq(app.view("kmap").tool.save("function") && tables(app.view("kmap").tool.save("function")), ["0001"]);
  await app.show("kmap");
  app.view("kmap").tool.app.setState({ ...app.view("kmap").tool.app.state(), outputs: [{ name: "Y", table: "0111" }] });
  await app.settled();
  eq(tables(tool.save("function")), ["0111"]);
  eq(app.input.value, "Y = A + B");
  tool.destroy();
});

Deno.test({ name: "a circuit file gives its function (a change); a loaded function is not echoed", ...opts }, async () => {
  const root = dom();
  const tool = await mount(root, { schemaUrl, drawing: false, views: ["truth-table"] });
  const changes = [];
  tool.on("change", (e) => changes.push(e.text));
  assert(tool.load("circuit", circuitText(functionsOf(fns("F = A + B")))).shown);
  await tool.app.settled();
  eq(tables(tool.save("function")), ["0111"]);
  eq(changes.length, 1);
  tool.load("function", fns("G = AB"));
  await tool.app.settled();
  eq(changes.length, 1);
  tool.destroy();
});

// BUG6: the lab's shell carries the shown view's copy and export controls.
Deno.test({ name: "the shown view's copy and export controls are in the lab's Results pane", ...opts }, async () => {
  const root = dom();
  const tool = await mount(root, { schemaUrl, chrome: true, drawing: false });
  const app = tool.app;
  const shown = () => root.querySelectorAll(".lg-results .fl-export").filter((e) => !e.hidden);
  for (const name of ["truth-table", "kmap"]) {
    await app.show(name);
    eq(shown().length, 1, name);
    assert(shown()[0].querySelector(".an-export button"), name);
    assert(!root.querySelector(".fl-view .an-export"), "not inside the view");
    const ids = app.exports().map((i) => i.id);
    assert(ids[0] === "function" && ids.length > 2 && ids.slice(1).every((i) => i.startsWith(name + "-")), ids.join());
    eq(new Set(ids).size, ids.length);
  }
  await app.show("circuit");
  eq(app.exports().map((i) => i.id), ["function"]);
  tool.destroy();
});

Deno.test("the lab's Output and Gates labels are shown", async () => {
  const css = await Deno.readTextFile(new URL("../src/lab.css", import.meta.url));
  assert(/\.fl-output \.fe-grouplabel[^{]*\{[^}]*display: inline/.test(css), "labels shown");
  // the shell's panes (number systems): shell.css hides .fe-grouplabel outside a toolbar; shown again, and a hidden field stays hidden
  const panes = await Deno.readTextFile(new URL("../../../shared/logic.css", import.meta.url));
  assert(/\.lg-inputs \.fe-grouplabel[^{]*\{[^}]*display: inline/.test(panes), "pane labels shown");
  assert(/\.lg-inputs \[hidden\][^{]*\{[^}]*display: none/.test(panes), "hidden stays hidden");
});

// STAB1: the hint says plainly that the box is the single place the function is entered.
Deno.test("hint names the one input box and the views that follow it", async () => {
  const { S } = await import("../src/strings.js");
  assert(/only place|one box|single box/i.test(S.hint), S.hint);
  assert(!/Type the function once/.test(S.hint), "old wording");
});

Deno.test("LOGICLAB1: each view's controls sit in the Inputs pane, none under the view", opts, async () => {
  const root = dom();
  const tool = await mount(root, { schemaUrl, chrome: true, drawing: false });
  const lab = tool.app;
  for (const name of VIEW_NAMES) {
    await lab.show(name);
    await lab.settled();
    assert(!root.querySelector(".fl-view .ts-toolbar"), `${name}: no toolbar under the view`);
    assert(!root.querySelector(".fl-view .fl-style"), `${name}: style not under the view`);
    eq(root.querySelectorAll(".lg-inputs .fl-controls").filter((e) => !e.hidden).length, 1, name);
  }
  assert(root.querySelector(".lg-inputs .fl-controls .fl-style select"), "circuit style in the Inputs pane");
  assert(root.querySelector(".lg-inputs .fl-output"), "output picker in the Inputs pane");
  tool.destroy();
});
