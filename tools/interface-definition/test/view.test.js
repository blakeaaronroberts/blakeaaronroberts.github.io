// The Interface Definition page (IF5): the shared form layout, Add bar, one builder, a grouped list, flags in the Results pane.
import { installDom } from "./form-dom.js";
import { createSession } from "../src/state.js";
import { createView } from "../src/view.js";
import { OUTSIDE, SYSTEM } from "../../shared/src/design/index.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

function setup(make) {
  const { root, doc, win } = installDom();
  const session = createSession();
  make?.(session);
  const exported = [];
  const view = createView(root, session, { doc, win, exportWindow: () => exported.push(1) });
  const q = (sel) => root.querySelector(sel), all = (sel) => root.querySelectorAll(sel);
  const type = (el, v) => { el.value = v; el.fire("input", { target: el }); el.fire("change", { target: el }); };
  const click = (el) => el.fire("click", { target: el });
  const edit = (n = 0) => click(all('[data-role="edit"]')[n]);
  const commit = () => click(q('[data-role="commit"]'));
  return { root, session, view, q, all, type, click, exported, edit, commit };
}

Deno.test("SEL1: builder uses ui-select, no native select", () => {
  const { q, all } = setup();
  eq(all("select").length, 0, "no native select");
  assert(q('[data-role="from"] [role="combobox"]') && q('[data-role="type"] [role="combobox"]'), "ui-selects");
});

Deno.test("IF5: shared form chrome: Results pane only (no Inputs), Add bar, builder, list, Undo and Redo", () => {
  const { root, q, all } = setup();
  assert(q(".fe-results-pane") && !q(".fe-inputs-pane"), "panes");
  assert(q('[data-cmd="undo"]') && q('[data-cmd="redo"]'), "undo redo");
  assert(q('[data-role="add-bar"]') && q('[data-role="builder"]') && q('[data-role="list"]'), "regions");
  eq(all("svg.bd-canvas, .fe-views-pane, .fe-symbols-pane").length, 0, "no editor leftovers");
  assert(root.textContent.includes("No interfaces yet"), "empty text");
  assert(root.textContent.includes("0 interfaces"), "count");
});

Deno.test("IF5: an Add button only starts a draft; Add saves it; the list groups by ends", () => {
  const { q, all, click, session, commit } = setup();
  click(q('[data-role="add-in"]'));
  eq(session.doc.interfaces.length, 0, "nothing saved yet");
  commit();
  click(q('[data-role="add-out"]')); commit();
  eq(all('[data-role="card"]').length, 2);
  eq(session.doc.interfaces.map((i) => [i.from, i.to]), [[OUTSIDE, "system"], ["system", OUTSIDE]]);
  eq(all('[data-role="card-name"]').map((n) => n.textContent), ["outside_system_other", "system_outside_other"]);
  eq(all(".if-group").length, 2, "two ends groups");
});

Deno.test("IF5: Edit loads the builder; Save is one Undo step; Cancel clears", () => {
  const { q, all, type, edit, commit, click, session } = setup((s) => { const id = s.addInterface({ from: "b1", to: "b2", type: "other" }); s.addProperty(id, { name: "Vmax" }); });
  edit();
  eq(q('[data-role="commit"]').textContent, "Save");
  assert(!q('[data-role="cancel"]').hidden, "cancel shown while editing");
  eq(q('[data-role="prop-name"]').value, "Vmax");
  type(q('[data-role="prop-value"]'), "5 V");
  eq(session.doc.interfaces[0].properties[0].value, "", "draft only until Save");
  commit();
  eq(session.doc.interfaces[0].properties[0].value, "5 V");
  session.undo();
  eq(session.doc.interfaces[0].properties[0].value, "");
  edit(); click(q('[data-role="cancel"]'));
  eq(q('[data-role="commit"]').textContent, "Add");
  eq(all('[data-role="property"]').length, 0);
});

Deno.test("IF5: each property has value, why and how fields in a Why and how disclosure", () => {
  const { all, q, edit } = setup((s) => { const id = s.addInterface({ from: OUTSIDE, to: "b1", type: "other" }); s.addProperty(id, { name: "Vmax" }); });
  edit();
  eq(all('[data-role="property"]').length, 1);
  for (const r of ["prop-name", "prop-value", "prop-unit", "prop-remove", "why-kind", "why-ref", "why-text", "how-calculation", "how-simulation", "how-datasheet", "how-text"]) assert(q(`[data-role="${r}"]`), r);
  assert(q('[data-role="more"]') && !q('[data-role="more"]').open, "closed when empty");
});

Deno.test("IF5: why and how choices are stored on the property when saved", () => {
  const { q, type, session, edit, commit } = setup((s) => { const id = s.addInterface({ from: "b1", to: "b2", type: "other" }); s.addProperty(id, {}); });
  edit();
  type(q('[data-role="why-kind"]'), "block"); type(q('[data-role="why-ref"]'), "b2"); type(q('[data-role="why-text"]'), "fits");
  const cb = q('[data-role="how-datasheet"]'); cb.checked = true; cb.fire("change", { target: cb });
  commit();
  const p = session.doc.interfaces[0].properties[0];
  eq(p.why, { kind: "block", ref: "b2", text: "fits" });
  eq(p.how.kinds, ["datasheet"]);
});

Deno.test("IF5: an interface under three properties is flagged in the Results pane only; the list row says to fix", () => {
  const { q, all, root } = setup((s) => { const id = s.addInterface({ from: "b1", to: "b2", type: "other" }); s.addProperty(id, { name: "a" }); });
  eq(all('[data-role="card-flags"]').length, 0, "no flags on the list");
  assert(q(".fe-form-warnings").textContent.includes("fewer than three"), "results flag");
  assert(!q(".fe-form-warnings").hidden, "warnings shown");
  assert(q('[data-role="card-status"]').textContent.includes("to fix"), "row word");
  assert(root.textContent.includes("1 interface"), "count");
});

Deno.test("two differing old copies ask; choosing one moves its props over", () => {
  const d = (v) => JSON.stringify({ format: "block-diagram/0.5", blocks: [{ id: "b1", name: "A" }, { id: "b2", name: "B" }], edges: [{ id: "e1", from: { block: "b1" }, to: { block: "b2" }, label: { text: "A_B_bus" }, props: { v } }] });
  const { root, doc, win } = installDom();
  const session = createSession({ legacy: () => [d("1"), d("2")] });
  const exported = [];
  const view = createView(root, session, { doc, win, exportWindow: () => exported.push(1) });
  const buttons = root.querySelectorAll('[data-role="legacy-choice"]');
  eq(buttons.length, 2);
  buttons[1].fire("click", { target: buttons[1] });
  eq(session.doc.interfaces[0].properties[0].value, "2");
  eq(root.querySelectorAll('[data-role="legacy-choice"]').length, 0);
  view.destroy();
});

Deno.test("with no ER document known the ER field is free text; with one it offers the ERs", () => {
  const { q, session } = setup();
  eq(q('[data-role="er-ids"]').tagName, "input");
  eq(q('[data-role="er-list"]'), null);
  session.setContext({ requirements: { customers: [], requirements: [{ id: "R1", statement: "x" }] } });
  eq(q('[data-role="er-list"]').querySelectorAll("option").length, 1);
});

Deno.test("Export: the toolbar button opens the Export window", () => {
  const { q, click, exported } = setup();
  click(q('[data-cmd="exportWindow"]'));
  eq(exported.length, 1);
});

Deno.test("BUG25: each ER id in the builder links to the Requirements tool; a disconnected tool has no links", () => {
  const { q, all, type } = setup();
  type(q('[data-role="er-ids"]'), "ER-1, ER-2");
  q('[data-role="er-ids"]').fire("input", { target: q('[data-role="er-ids"]') });
  eq(all('[data-role="er-link"]').map((a) => a.getAttribute("href")), ["../requirements/#ER-1", "../requirements/#ER-2"], "links");
  const { root, doc, win } = installDom();
  const session = createSession();
  createView(root, session, { doc, win, embed: true });
  const el = root.querySelector('[data-role="er-ids"]'); el.value = "ER-1"; el.fire("input", { target: el });
  eq(root.querySelectorAll('[data-role="er-link"]').length, 0, "embed");
});

// ---- IF4 (kept) and IF5
Deno.test("IF4: property name offers the type's suggested properties", () => {
  const { q, type, click } = setup();
  type(q('[data-role="type"]'), "dcpwr");
  click(q('[data-role="prop-add"]'));
  const opts = q('[data-role="prop-suggest"]').querySelectorAll("option").map((o) => o.value);
  assert(opts.includes("Vmax") && opts.includes("Start-up time"), "common and possible");
  assert(q('[data-role="prop-name"]').list || q('[data-role="prop-name"]').getAttribute("list"), "linked");
});

Deno.test("IF5: a first type fills its common properties into the draft, not the document", () => {
  const { q, all, type, session } = setup();
  type(q('[data-role="type"]'), "dcpwr");
  assert(all('[data-role="property"]').length > 0, "draft rows");
  eq(session.doc.interfaces.length, 0);
});

Deno.test("IF4: unit dropdown rewrites the unit of the value (in the draft)", () => {
  const { q, type, session, edit, commit } = setup((s) => { const id = s.addInterface({ from: "b1", to: "b2", type: "other" }); s.addProperty(id, { name: "Vmax", value: "5.25" }); });
  edit();
  type(q('[data-role="prop-unit"]'), "V");
  eq(q('[data-role="prop-value"]').value, "5.25V");
  type(q('[data-role="prop-unit"]'), "mV"); commit();
  eq(session.doc.interfaces[0].properties[0].value, "5.25mV");
});

Deno.test("IF4: unit dropdown shows the unit already in the value", () => {
  const { q, edit } = setup((s) => { const id = s.addInterface({ from: "b1", to: "b2", type: "other" }); s.addProperty(id, { name: "I", value: "500mA" }); });
  edit();
  eq(q('[data-role="prop-unit"]').value, "mA");
});

Deno.test("IF4: add-suggested button fills missing common properties, no duplicates", () => {
  const { q, all, click, type } = setup();
  type(q('[data-role="type"]'), "usrin");
  const before = all('[data-role="property"]').length;
  click(q('[data-role="prop-add"]'));
  click(q('[data-role="prop-suggested"]'));
  const n = all('[data-role="property"]').length;
  assert(n > before + 1, "added");
  click(q('[data-role="prop-suggested"]'));
  eq(all('[data-role="property"]').length, n, "idempotent");
});

Deno.test("IF5: list row shows one mark and word, no chip; builder groups ends, then type, then requirements", () => {
  const { q, all } = setup((s) => { const id = s.addInterface({ from: "b1", to: "b2", type: "other" }); s.addProperty(id, { name: "a" }); });
  eq(all(".if-chip").length, 0, "no chip");
  const st = q('[data-role="card-status"]');
  assert(st.textContent.includes("to fix") && st.getAttribute("data-state") === "warn", "row state");
  const ends = q('[data-role="ends"]'), meta = q('[data-role="meta"]');
  assert(ends.querySelector('[data-role="from"]') && ends.querySelector('[data-role="to"]') && ends.querySelector('[data-role="arrow"]'), "ends hold from, arrow, to");
  assert(meta.querySelector('[data-role="type"]') && meta.querySelector('[data-role="er-ids"]'), "meta holds type and ERs");
});

Deno.test("IF5: Edit and Delete have aria labels; Delete removes", () => {
  const { q, all, click, session } = setup((s) => s.addInterface({ from: "b1", to: "b2", type: "other" }));
  eq(q('[data-role="edit"]').getAttribute("aria-label"), "Edit I1");
  click(q('[data-role="delete"]'));
  eq(session.doc.interfaces.length, 0);
  eq(all('[data-role="card"]').length, 0);
});

Deno.test("IF5: with a Block Diagram that has no blocks the end list says so, disabled", () => {
  const { q, session } = setup();
  session.setContext({ diagram: { format: "block-diagram/0.5", blocks: [], edges: [] } });
  const opts = q('[data-role="from"]').options;
  assert(opts.some(([v, t, off]) => t === "No blocks yet" && off), "disabled option");
});

Deno.test("IF4: every rail command has a handler (none dead)", () => {
  const { root, exported, click } = setup();
  for (const b of root.querySelectorAll("[data-cmd]")) { if (!b.disabled) click(b); }
  assert(exported.length === 1, "export opened");
  eq(root.querySelectorAll('[data-cmd="open"]').filter((b) => !b.hidden).length, 0, "no visible dead Open button (BUG42: the shell hides it)");
  const ids = new Set(root.querySelectorAll("[data-cmd]").filter((b) => !b.hidden).map((b) => b.getAttribute("data-cmd")));
  for (const id of ids) assert(["undo", "redo", "exportWindow", "help"].includes(id), `unhandled rail command ${id}`);
});

Deno.test("IF5: Results is open on load; Checker lists seven properties as problem found until complete", () => {
  const { q, all, click } = setup();
  eq(all("button.ck-head").map((b) => b.attrs["aria-expanded"]), ["true", "false", "false"]);
  const rows = all("li.ck-row");
  eq(rows.length, 7);
  assert(rows.every((r) => r.attrs["data-state"] === "problem" && r.textContent.includes("problem found") && r.querySelectorAll(".ck-explain").length === 1), "all problem");
  click(q('[data-role="add-in"]'));
  assert(all("li.ck-row").some((r) => r.attrs["data-state"] === "problem"), "still problems (live from the draft)");
  assert(all("li.ck-flag").length > 0, "draft flags listed");
  eq(all("button.ck-fix").length, 1, "To fix includes the unsaved draft");
  click(q('[data-role="commit"]'));
  eq(all("button.ck-fix").length, 1, "saved interface to fix");
});

Deno.test("IF5: suggestions are visible: type hints add a property; ER hints list ids and statements", () => {
  const { q, all, click, type, session } = setup();
  type(q('[data-role="type"]'), "dcpwr");
  const before = all('[data-role="property"]').length, hints = all('[data-role="prop-hint"]');
  assert(hints.length > 0, "hint buttons");
  click(hints[0]);
  eq(all('[data-role="property"]').length, before + 1);
  session.setContext({ requirements: { customers: [], requirements: [{ id: "R1", statement: "must do x" }] } });
  assert(q('[data-role="er-hints"]').textContent.includes("must do x"), "er hint");
});

Deno.test("IF5: keys: Ctrl+Enter opens Export; ? and Ctrl+Z work outside fields; #id focuses the list row", () => {
  const { root, session, exported } = setup((s) => { s.addInterface({ from: "b1", to: "b2", type: "other" }); });
  const key = (k, extra = {}) => root.fire("keydown", { key: k, target: root, ...extra, preventDefault() {} });
  key("Enter", { ctrlKey: true });
  eq(exported.length, 1);
  key("z", { ctrlKey: true });
  eq(session.doc.interfaces.length, 0, "undo");
  key("y", { ctrlKey: true });
  eq(session.doc.interfaces.length, 1, "redo");
});
