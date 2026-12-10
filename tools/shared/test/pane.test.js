// The shared options-pane builders (EC1.6): byte-identical to the Schematic Editor's originals, plus the keyed render.
import { choice, field, group, onFieldChange, pair, renderPane } from "../src/editor/pane.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(a === b || JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

// The originals, copied verbatim from tools/schematic-editor/src/app.js as of 4fb66d2 (do not edit).
const oldEsc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const oldField = (label, name, extra = "", full = label) => `<label class="form-label" title="${full}"><span>${label}</span> <input aria-label="${full}" class="form-control form-control-sm" data-field="${name}" spellcheck="false" ${extra}></label>`;
const oldChoice = (label, name, opts, extra = "", full = label) => `<label class="form-label" title="${full}"><span>${label}</span> <select aria-label="${full}" class="form-select form-select-sm" data-field="${name}" ${extra}>${opts.map(([v, t, off]) => `<option value="${v}"${off ? " disabled" : ""}>${oldEsc(t)}</option>`).join("")}</select></label>`;
const oldGroup = (title, inner) => `<fieldset class="fe-insp"><legend>${title}</legend>${inner}</fieldset>`;
const oldPair = (inner) => `<div class="fe-pair">${inner}</div>`;

Deno.test("field is byte-identical", () => {
  for (const args of [["Text", "elLabel"], ["Size (pt)", "ls:a:size", 'type="number" min="4" max="48" step="0.5" placeholder="default"', "Text size in points"], ["X", "x", "", ""]]) {
    eq(field(...args), oldField(...args));
  }
});

Deno.test("choice is byte-identical, including escaping and disabled rows", () => {
  const opts = [["", "mixed", true], ["a", "<b> & \"c\""], ["b", "plain", false]];
  eq(choice("Level", "level", opts, 'title="x"', "Logic level"), oldChoice("Level", "level", opts, 'title="x"', "Logic level"));
  eq(choice("Side", "side", [["", "centred"], ["left", "left"]]), oldChoice("Side", "side", [["", "centred"], ["left", "left"]]));
  eq(choice("None", "n", []), oldChoice("None", "n", []));
});

Deno.test("group and pair are byte-identical, and nest", () => {
  const inner = oldPair(oldField("X", "dx") + oldField("Y", "dy"));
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
