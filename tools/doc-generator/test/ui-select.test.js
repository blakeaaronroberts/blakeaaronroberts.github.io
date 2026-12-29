// DGFIX: every choice in the Documentation Generator is the shared ui-select (SEL1), never a native <select>. No browser.
import { fakeDocument } from "../../shared/test/shell-dom.js";
import { createView } from "../src/view.js";
import { createSession } from "../src/state.js";
import { embedConfig } from "../src/styles.js";
import { PRESETS } from "../src/outline.js";
import { S } from "../src/strings.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const tiny = { format: "doc-outline/1", id: "t", name: "T", front: [{ key: "title", label: "Title" }, { key: "authors", label: "Authors" }], sections: [{ id: "a", title: "A" }, { id: "b", title: "B" }] };

function setup({ config, outline } = {}) {
  const doc = fakeDocument(), make = doc.createElement;
  doc.createElement = (tag) => {
    const el = make(tag);
    Object.assign(el, { value: "", checked: false, after() {} });
    el.focus = () => { doc.activeElement = el; };
    el.dispatchEvent = (e) => { el.fire(e.type); return true; };   // the stand-in's own does nothing
    return el;
  };
  globalThis.document = doc;
  const state = { answer: true, exported: 0 };
  globalThis.confirm = () => state.answer;
  const session = createSession(config ? { config } : {});
  if (outline) session.use(outline);
  const root = doc.createElement("div");
  doc.body.append(root);
  const view = createView(root, session, { doc, exportWindow: () => { state.exported++; } });
  const get = (fk) => { const el = root.querySelector(`[data-fk="${fk}"]`); assert(el, `no control ${fk}`); return el; };
  const button = (fk) => get(fk).querySelector("button");
  const rows = (fk) => get(fk).querySelectorAll("li");
  /** Pick with the mouse: open, then click the row. The browser drops focus to the page on a row that cannot take it. */
  const click = (fk, value) => {
    button(fk).fire("click");
    const row = rows(fk).find((li) => li.getAttribute("data-value") === value);
    assert(row, `no option ${value}`);
    doc.activeElement = doc.body;
    row.fire("click");
  };
  return { doc, root, session, view, state, get, button, rows, click, focusIn: (fk) => get(fk).contains(doc.activeElement) };
}

Deno.test("no native select in either view, and each choice has a name and its own id", () => {
  const t = setup({ config: embedConfig({ styles: ["ieee", "corporate"] }), outline: tiny });
  t.session.type("a", "kept text"); t.session.editOutline((o) => ({ outline: { ...o, sections: o.sections.slice(1) } }));
  const check = (where, n) => {
    eq(t.root.querySelectorAll("select").length, 0, `${where}: native selects`);
    const roots = t.root.querySelectorAll(".ui-select-root");
    assert(roots.length >= n, `${where}: ${roots.length} choices`);
    for (const r of roots) assert(r.querySelector("button").getAttribute("aria-label") && r.querySelector("ul").getAttribute("aria-label"), `${where}: named`);
    const ids = t.root.querySelectorAll(".ui-select-list > li").map((li) => li.getAttribute("id"));
    eq(new Set(ids).size, ids.length, `${where}: option ids are unique`);
  };
  check("writing", 3);   // outline, style, restore into
  eq(t.button("into:0").getAttribute("aria-label"), S.restoreInto);
  t.get("mode").fire("click");
  check("editing", 5);
  t.view.destroy();
});

Deno.test("outline choice: lists presets, my outlines under a heading that cannot be picked, and Custom", () => {
  const t = setup({ outline: tiny });
  const { id } = t.session.library.save(tiny); t.session.use(tiny);
  const opts = t.get("outline").options;
  eq(opts.slice(0, PRESETS.length).map(([v]) => v), PRESETS.map((p) => p.id));
  const at = opts.findIndex(([, text]) => text === S.myOutlines);
  eq(opts[at][2], true, "heading is off"); eq(opts[at + 1], [`lib:${id}`, "T"]);
  eq(opts.at(-1), ["__custom", S.customOutline]);
  const before = t.get("outline").value;
  t.click("outline", opts[at][0]); eq(t.get("outline").value, before, "heading does nothing");
  t.view.destroy();
});

Deno.test("outline choice: a pick changes the outline; Cancel puts the choice back", () => {
  const t = setup();
  const [first, second] = PRESETS;
  t.session.use(first);
  t.state.answer = false; t.click("outline", second.id);
  eq(t.session.doc.outlineId, first.id); eq(t.get("outline").value, first.id); eq(t.button("outline").textContent, first.name);
  t.state.answer = true; t.click("outline", second.id);
  eq(t.session.doc.outlineId, second.id); eq(t.button("outline").textContent, second.name);
  assert(t.focusIn("outline"), "focus stays on the choice");
  t.view.destroy();
});

Deno.test("section options: a pick is one edit and focus comes back to the rebuilt choice", () => {
  const t = setup({ outline: tiny });
  t.get("mode").fire("click");
  const old = t.get("auto:a");
  t.click("auto:a", "block-list");
  eq(t.session.outline.sections[0].autofill, "block-list");
  assert(t.get("auto:a") !== old, "the page was rebuilt"); eq(t.get("auto:a").value, "block-list");
  assert(t.focusIn("auto:a"), "focus on the same choice");
  t.session.undo(); eq(t.get("auto:a").value, "");
  t.view.destroy();
});

Deno.test("style choice sets the style; Restore uses the picked section", () => {
  const t = setup({ config: embedConfig({ styles: ["ieee", "corporate"] }), outline: tiny });
  t.click("style", "corporate"); eq(t.session.style.id, "corporate"); eq(t.get("style").value, "corporate");
  t.session.type("a", "kept text"); t.session.editOutline((o) => ({ outline: { ...o, sections: [{ id: "b", title: "B" }, { id: "c", title: "C" }] } }));
  t.click("into:0", "c"); t.get("restore:0").fire("click");
  assert(t.session.content(t.session.items().find((i) => i.id === "c")).body.includes("kept text"), "restored into C");
  t.view.destroy();
});

Deno.test("shortcuts on a choice change nothing: Ctrl+letter, Ctrl+Z, and Ctrl+Enter only opens Export", () => {
  const t = setup({ config: embedConfig({ styles: ["ieee", "corporate", "article"] }), outline: tiny });
  t.session.setFront("title", "X"); t.session.endTyping?.();
  t.get("mode").fire("click");
  const state = () => JSON.stringify([t.session.doc, t.session.outline, t.session.style.id]), before = state();
  const ctrl = (fk, key) => t.button(fk).fire("keydown", { key, ctrlKey: true });
  for (const fk of ["outline", "style", "kind:a", "auto:a"]) for (const k of "abcrsvz") { ctrl(fk, k); eq(state(), before, `Ctrl+${k} on ${fk}`); }
  ctrl("style", "Enter"); eq(t.state.exported, 1); eq(t.button("style").getAttribute("aria-expanded"), "false", "list stays shut");
  t.view.destroy();
});

Deno.test("a click on a choice's caption puts focus on it, and does not open it", () => {
  const t = setup({ outline: tiny });
  t.get("outline").closest("label").fire("click");
  assert(t.focusIn("outline"), "focus"); eq(t.button("outline").getAttribute("aria-expanded"), "false");
  t.view.destroy();
});
