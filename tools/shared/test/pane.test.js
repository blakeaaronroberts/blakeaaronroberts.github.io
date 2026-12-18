// The shared options-pane builders (EC1.6): byte-identical to the Schematic Editor's originals, plus the keyed render.
import { choice, field, group, onFieldChange, pair, renderPane } from "../src/editor/pane.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(a === b || JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

// The originals, copied verbatim from tools/schematic-editor/src/app.js as of 4fb66d2 (do not edit).
const oldEsc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const oldGroup = (title, inner) => `<fieldset class="fe-insp"><legend>${title}</legend>${inner}</fieldset>`;
const oldPair = (inner) => `<div class="fe-pair">${inner}</div>`;

Deno.test("UX2P: field is a floatField wrapper with the same label text, title and aria-label", () => {
  const h = field("Size (pt)", "ls:a:size", 'type="number"', "Text size in points");
  assert(h.startsWith('<label class="form-label ui-label ui-float" data-tip="Text size in points"><span class="ui-float-text">Size (pt)</span>'), h);
  assert(h.includes('aria-label="Text size in points"') && h.includes('class="ui-input form-control form-control-sm"') && h.includes('data-field="ls:a:size"') && h.includes('type="number"'), h);
  assert(!/placeholder="\s"/.test(field("X", "x")), "no blank placeholder");
});

Deno.test("UX2P: renderPane marks float wrappers filled after setting values", () => {
  const wrapA = { attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } }, wrapB = { attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } };
  const a = { dataset: { field: "a" }, value: "", tagName: "INPUT", closest: () => wrapA }, b = { dataset: { field: "b" }, value: "", tagName: "INPUT", closest: () => wrapB };
  const root = fakeRoot([a, b]);
  renderPane(root, { key: "k", html: "", values: { a: "5", b: "" } }, { key: null });
  eq(wrapA.attrs["data-filled"], "1"); eq(wrapB.attrs["data-filled"], "0");
});

Deno.test("SEL2: choice is a ui-select, not a native select (was byte-identical to the old native markup until SEL2)", () => {
  const opts = [["", "mixed", true], ["a", "<b> & \"c\""], ["b", "plain", false]];
  const h = choice("Level", "level", opts, "", "Logic level");
  assert(!h.includes("<select") && h.includes("data-ui-select") && h.includes('data-field="level"') && h.includes("<span>Level</span>"), "ui-select with the same data-field and label");
  assert(h.includes("&lt;b&gt;") && h.includes('data-value="a"'), "options escaped; first enabled option is the initial value");
  assert(choice("None", "n", []).includes("data-ui-select"));
});

Deno.test("group and pair are byte-identical, and nest", () => {
  const inner = oldPair(field("X", "dx") + field("Y", "dy"));
  eq(pair(field("X", "dx") + field("Y", "dy")), inner);
  eq(group("Label", inner), oldGroup("Label", inner));
  eq(group("", ""), oldGroup("", ""));
});

// A tiny DOM stand-in: enough for renderPane and onFieldChange.
function fakeRoot(controls) {
  const listeners = {};
  const root = {
    innerHTML: "", ownerDocument: { activeElement: null },
    querySelectorAll: (sel) => (sel === "[data-text]" ? controls.filter((c) => c.dataset.text) : controls.filter((c) => c.dataset.field)),
    addEventListener: (t, f) => (listeners[t] = f), removeEventListener: (t) => delete listeners[t], listeners,
  };
  return root;
}

Deno.test("renderPane rebuilds only when the key changes and spares the focused field", () => {
  const a = { dataset: { field: "a" }, value: "old" }, b = { dataset: { field: "b" }, value: "old" };
  const t = { dataset: { text: "t" }, textContent: "" };
  const c = { dataset: { field: "c" }, type: "checkbox", checked: false, indeterminate: false };
  const root = fakeRoot([a, b, t, c]);
  const state = { key: null };
  let rebuilds = 0;
  const model = (key, v) => ({ key, html: `<p>${key}</p>`, text: { t: "hi" }, values: { a: v, b: v, c: "mixed" } });
  assert(renderPane(root, model("k1", "1"), state, { onRebuild: () => rebuilds++ }) === true);
  eq(root.innerHTML, "<p>k1</p>"); eq(rebuilds, 1); eq(a.value, "1"); eq(t.textContent, "hi");
  eq(c.indeterminate, true); eq(c.checked, false);
  assert(renderPane(root, model("k1", "2"), state, { onRebuild: () => rebuilds++, activeElement: a }) === false);
  eq(rebuilds, 1); eq(a.value, "1", "focused kept"); eq(b.value, "2");
  assert(renderPane(root, model("k2", "3"), state, { onRebuild: () => rebuilds++ }) === true);
  eq(rebuilds, 2); eq(a.value, "3");
});

Deno.test("onFieldChange dispatches data-field changes only, and stops", () => {
  const root = fakeRoot([]);
  const seen = [];
  const stop = onFieldChange(root, (name, v) => seen.push([name, v]));
  root.listeners.change({ target: { dataset: { field: "w" }, value: "7" } });
  root.listeners.change({ target: { dataset: {}, value: "x" } });
  root.listeners.change({ target: { value: "y" } });
  eq(seen, [["w", "7"]]);
  stop();
  assert(!root.listeners.change);
});
