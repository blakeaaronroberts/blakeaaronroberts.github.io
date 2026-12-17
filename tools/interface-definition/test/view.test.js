// The Interface Definition page: the shared form layout, one card per interface, flags in the Results pane.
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
  const type = (el, v) => { el.value = v; el.fire("change", { target: el }); };
  const click = (el) => el.fire("click", { target: el });
  return { root, session, view, q, all, type, click, exported };
}

Deno.test("SEL1: cards use ui-select, no native select, surface-step cards", () => {
  const { root, q, all } = setup((s) => s.addInterface({ type: "", from: OUTSIDE, to: SYSTEM }));
  eq(all("select").length, 0, "no native select");
  assert(q('[data-role="from"] [role="combobox"]') && q('[data-role="type"] [role="combobox"]'), "ui-selects");
  const t = q('[data-role="type"]'); t.value = ""; t.fire("change", { target: t });
});

Deno.test("uses the shared form chrome: Inputs and Results panes, Undo and Redo, no block-diagram editor", () => {
  const { root, q, all } = setup();
  assert(q(".fe-inputs-pane") && q(".fe-results-pane"), "panes");
  assert(q('[data-cmd="undo"]') && q('[data-cmd="redo"]'), "undo redo");
  eq(all("svg.bd-canvas, .fe-views-pane, .fe-symbols-pane").length, 0, "no editor leftovers");
  assert(root.textContent.includes("No interfaces yet"), "empty text");
});

Deno.test("adding a system interface in each direction makes a card named from its ends", () => {
  const { q, all, click, session } = setup();
  click(q('[data-role="add-in"]')); click(q('[data-role="add-out"]'));
  eq(all('[data-role="card"]').length, 2);
  eq(session.doc.interfaces.map((i) => [i.from, i.to]), [[OUTSIDE, "system"], ["system", OUTSIDE]]);
  eq(all('[data-role="card-name"]').map((n) => n.textContent), ["outside_system_other", "system_outside_other"]);
});

Deno.test("each property has value, why and how fields", () => {
  const { all, q } = setup((s) => { const id = s.addInterface({ from: OUTSIDE, to: "b1", type: "other" }); s.addProperty(id, { name: "Vmax" }); });
  eq(all('[data-role="property"]').length, 1);
  for (const r of ["prop-name", "prop-value", "why-kind", "why-ref", "why-text", "how-calculation", "how-simulation", "how-datasheet", "how-text"]) assert(q(`[data-role="${r}"]`), r);
});

Deno.test("typing a value is one Undo step and keeps the card (no redraw)", () => {
  const { all, q, type, session } = setup((s) => { const id = s.addInterface({ from: "b1", to: "b2", type: "other" }); s.addProperty(id, { name: "Vmax" }); });
  const card = q('[data-role="card"]');
  type(q('[data-role="prop-value"]'), "5 V");
  eq(session.doc.interfaces[0].properties[0].value, "5 V");
  assert(q('[data-role="card"]') === card, "card redrawn");
  session.undo();
  eq(session.doc.interfaces[0].properties[0].value, "");
  eq(all('[data-role="card"]').length, 1);
});

Deno.test("why and how choices are stored on the property", () => {
  const { q, type, click, session } = setup((s) => { const id = s.addInterface({ from: "b1", to: "b2", type: "other" }); s.addProperty(id, {}); });
  type(q('[data-role="why-kind"]'), "block"); type(q('[data-role="why-ref"]'), "b2"); type(q('[data-role="why-text"]'), "fits");
  const cb = q('[data-role="how-datasheet"]'); cb.checked = true; cb.fire("change", { target: cb });
  const p = session.doc.interfaces[0].properties[0];
  eq(p.why, { kind: "block", ref: "b2", text: "fits" });
  eq(p.how.kinds, ["datasheet"]);
});

Deno.test("an interface under three properties is flagged on its card and in the Results pane", () => {
  const { q, all, root } = setup((s) => { const id = s.addInterface({ from: "b1", to: "b2", type: "other" }); s.addProperty(id, { name: "a" }); });
  assert(q('[data-role="card-flags"]').textContent.includes("fewer than three"), "card flag");
  assert(q(".fe-form-warnings").textContent.includes("fewer than three"), "results flag");
  assert(!q(".fe-form-warnings").hidden, "warnings shown");
  assert(root.textContent.includes("Interfaces 1"), "count");
  eq(all('[data-role="card"]').length, 1);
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
  const { q, session } = setup((s) => s.addInterface({ from: OUTSIDE, to: "b1", type: "other" }));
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

Deno.test("BUG25: each ER id on a card links to the Requirements tool; a disconnected tool has no links", () => {
  const withIds = (s) => { const id = s.addInterface({ from: OUTSIDE, to: "system", type: "other" }); s.editInterface(id, { erIds: ["ER-1", "ER-2"] }); };
  const { all } = setup(withIds);
  eq(all('[data-role="er-link"]').map((a) => a.getAttribute("href")), ["../requirements/#ER-1", "../requirements/#ER-2"], "links");
  const { root, doc, win } = installDom();
  const session = createSession(); withIds(session);
  createView(root, session, { doc, win, embed: true });
  eq(root.querySelectorAll('[data-role="er-link"]').length, 0, "embed");
});

// ---- IF4
Deno.test("IF4: property name offers the type's suggested properties", () => {
  const { all, q } = setup((s) => { const id = s.addInterface({ from: OUTSIDE, to: "b1", type: "dcpwr" }); s.addProperty(id, {}); });
  const list = q('[data-role="prop-suggest"]');
  assert(list, "datalist");
  const opts = list.querySelectorAll("option").map((o) => o.value);
  assert(opts.includes("Vmax") && opts.includes("Start-up time"), "common and possible");
  assert(all('[data-role="prop-name"]')[0].list || all('[data-role="prop-name"]')[0].getAttribute("list"), "linked");
});

Deno.test("IF4: unit dropdown rewrites the unit of the value", () => {
  const { q, type, session } = setup((s) => { const id = s.addInterface({ from: "b1", to: "b2", type: "other" }); s.addProperty(id, { name: "Vmax", value: "5.25" }); });
  type(q('[data-role="prop-unit"]'), "V");
  eq(session.doc.interfaces[0].properties[0].value, "5.25V");
  type(q('[data-role="prop-unit"]'), "mV");
  eq(session.doc.interfaces[0].properties[0].value, "5.25mV");
  type(q('[data-role="prop-unit"]'), "");
  eq(session.doc.interfaces[0].properties[0].value, "5.25");
});

Deno.test("IF4: unit dropdown shows the unit already in the value", () => {
  const { q } = setup((s) => { const id = s.addInterface({ from: "b1", to: "b2", type: "other" }); s.addProperty(id, { name: "I", value: "500mA" }); });
  eq(q('[data-role="prop-unit"]').value, "mA");
});

Deno.test("IF4: add-suggested button fills missing common properties, no duplicates", () => {
  const { q, click, session } = setup((s) => { const id = s.addInterface({ from: OUTSIDE, to: "b1", type: "other" }); s.editInterface(id, { type: "other" }); });
  session.editInterface(session.doc.interfaces[0].id, { type: "usrin" });
  const before = session.doc.interfaces[0].properties.length;
  click(q('[data-role="prop-suggested"]'));
  const n = session.doc.interfaces[0].properties.length;
  assert(n > before, "added");
  click(q('[data-role="prop-suggested"]'));
  eq(session.doc.interfaces[0].properties.length, n, "idempotent");
});

Deno.test("IF4: card shows a status chip with its flag count", () => {
  const { q } = setup((s) => { const id = s.addInterface({ from: "b1", to: "b2", type: "other" }); s.addProperty(id, { name: "a" }); });
  const chip = q('[data-role="card-status"]');
  assert(chip && chip.textContent.length > 0, "chip");
  assert(chip.getAttribute("data-state") === "warn", "warn state");
});

Deno.test("IF4: card groups ends, then type, then requirements", () => {
  const { q } = setup((s) => { s.addInterface({ from: "b1", to: "b2", type: "other" }); });
  const ends = q('[data-role="ends"]'), meta = q('[data-role="meta"]');
  assert(ends && meta, "groups");
  assert(ends.querySelector('[data-role="from"]') && ends.querySelector('[data-role="to"]'), "ends hold from and to");
  assert(ends.querySelector('[data-role="arrow"]'), "arrow between ends");
  assert(meta.querySelector('[data-role="type"]') && meta.querySelector('[data-role="er-ids"]'), "meta holds type and ERs");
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
  assert(all("li.ck-row").some((r) => r.attrs["data-state"] === "problem"), "still problems");
  assert(all("button.ck-fix").length === 1 && all("li.ck-flag").length > 0, "fix and flags listed");
});
