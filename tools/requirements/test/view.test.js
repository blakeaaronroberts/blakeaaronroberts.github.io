import { installDom } from "./dom.js";
import { createSession } from "../src/state.js";
import { createView } from "../src/view.js";
import { S } from "../src/strings.js";
import { UNGROUPED } from "../src/model.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

function setup({ width = 1280, saved, doc: docText, options = {} } = {}) {
  const { root, doc, win } = installDom(width);
  const session = createSession();
  if (docText) session.load(docText);
  const kept = new Map(saved ? [["rail", saved]] : []);
  const exported = [];
  const view = createView(root, session, { actions: () => {}, win, doc, railStore: { read: () => kept.get("rail") ?? null, write: (v) => kept.set("rail", v) }, exportWindow: () => exported.push(1), ...options });
  const type = (el, v) => { el.value = v; el.fire("input", { target: el }); };
  const q = (sel) => root.querySelector(sel);
  const click = (el) => el.fire("click", { target: el });
  const all = (sel) => root.querySelectorAll(sel);
  const cmd = (id) => click(q(`[data-cmd="${id}"]`));
  const key = (k, mods = {}, target = q(".rq")) => target.fire("keydown", { key: k, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...mods });
  const addCustomer = (t) => { type(q('[data-role="customer-input"]'), t); click(q('[data-role="customer-add"]')); };
  return { root, doc, session, view, q, all, click, cmd, key, type, addCustomer, exported, kept };
}

Deno.test("builds the single page: customers, builder, checker, list; no modes", () => {
  const { root, q, all } = setup();
  assert(q('[data-role="customers"]') && q('[data-role="builder"]') && q('[data-role="checker"]') && q('[data-role="list"]'), "sections");
  eq(all("button").filter((b) => b.attrs["data-opener"]).map((b) => b.textContent), ["The system shall", "The system must", "9 out of 10 users"]);
  assert(root.textContent.includes(S.empty), "empty message");
});

Deno.test("details starts collapsed and holds verification and type", () => {
  const { q, type } = setup();
  const more = q('[data-role="more"]');
  eq(more.tagName, "details");
  assert(more.open === false, "collapsed");
  assert(more.querySelectorAll('[data-role="verify"]').length === 1 && more.querySelectorAll('[data-role="type"]').length === 1, "optional fields inside");
});

Deno.test("slots assemble into the sentence; typing detaches; rebuild restores", () => {
  const { q, click, type } = setup();
  type(q('[data-slot="what"]'), "respond"); type(q('[data-slot="measure"]'), "within 200"); type(q('[data-slot="unit"]'), "ms");
  eq(q('[data-role="sentence"]').value, "The system shall respond within 200 ms");
  type(q('[data-role="sentence"]'), "My own words");
  type(q('[data-slot="unit"]'), "s");
  eq(q('[data-role="sentence"]').value, "My own words", "typing detaches the slots");
  click(q('button.ui-btn.is-quiet'));
  eq(q('[data-role="sentence"]').value, "The system shall respond within 200 s", "rebuild");
});

Deno.test("live checker shows property rows with word and mark, and flags with weak/stronger", () => {
  const { q, all, type } = setup();
  type(q('[data-role="sentence"]'), "The system shall be fast");
  const rows = all("li.rq-prop");
  eq(rows.length, 9);
  const unamb = rows.find((r) => r.attrs["data-property"] === "unambiguous");
  eq(unamb.attrs["data-state"], "fix");
  assert(unamb.textContent.includes("\u2717 fix"), "mark and word: " + unamb.textContent);
  const flag = all("li.rq-flag").find((f) => f.attrs["data-rule"] === "vague");
  assert(flag && flag.textContent.includes(S.weak) && flag.textContent.includes(S.strong), "example shown");
});

Deno.test("add is never blocked by flags; empty is refused", () => {
  const { root, session, q, click, type } = setup();
  click(q('[data-role="add"]'));
  eq(session.doc.requirements.length, 0);
  assert(root.textContent.includes(S.needsStatement), "message");
  type(q('[data-role="sentence"]'), "be fast");
  click(q('[data-role="add"]'));
  eq(session.doc.requirements.length, 1);
  eq(session.doc.requirements[0].customerId, null);
});

Deno.test("list groups by customer, ungrouped last; removing a customer moves its ERs there", () => {
  const { session, q, all, click, type, addCustomer } = setup();
  addCustomer("Small."); addCustomer("Cheap.");
  eq(session.doc.customers.length, 2);
  eq(q('[data-role="for"]').value, "C2", "new customer becomes the active group");
  type(q('[data-role="sentence"]'), "The system shall weigh under 2 kg"); click(q('[data-role="add"]'));
  q('[data-role="for"]').value = "C1"; q('[data-role="for"]').fire("change", { target: q('[data-role="for"]') });
  type(q('[data-role="sentence"]'), "The system must cost under 5 USD"); click(q('[data-role="add"]'));
  eq(all("section.rq-group").map((g) => g.attrs["data-group"]), ["C1", "C2"]);
  eq(q('[data-group="C1"]').querySelectorAll("li.rq-er").map((e) => e.attrs["data-id"]), ["R2"]);
  const del = all("button").find((b) => b.attrs["aria-label"] === `${S.del} C2`);
  click(del);
  eq(all("section.rq-group").map((g) => g.attrs["data-group"]), ["C1", "none"]);
  const none = q('[data-group="none"]');
  assert(none.textContent.includes(UNGROUPED) && none.querySelectorAll("li.rq-er").length === 1, "ER kept in ungrouped");
});

Deno.test("edit loads the ER into the builder; save is one undo step; details opens when it has content", () => {
  const { session, q, all, click, type } = setup();
  type(q('[data-role="sentence"]'), "be fast"); click(q('[data-role="add"]'));
  type(q('[data-role="verify"]'), "stopwatch");
  const edit = all("button").find((b) => b.attrs["aria-label"] === `${S.edit} R1`);
  click(edit);
  eq(q('[data-role="sentence"]').value, "be fast");
  eq(q('[data-role="add"]').textContent, S.save);
  type(q('[data-role="sentence"]'), "The system shall respond within 200 ms");
  type(q('[data-role="verify"]'), "stopwatch");
  click(q('[data-role="add"]'));
  eq(session.doc.requirements[0].statement, "The system shall respond within 200 ms");
  eq(session.doc.requirements[0].verification, "stopwatch");
  session.undo();
  eq(session.doc.requirements[0].statement, "be fast");
  eq(q('[data-role="add"]').textContent, S.add, "back to add mode");
});

Deno.test("customer edit uses the same box and is one step", () => {
  const { session, q, all, click, type, addCustomer } = setup();
  addCustomer("Small.");
  click(all("button").find((b) => b.attrs["aria-label"] === `${S.edit} C1`));
  eq(q('[data-role="customer-input"]').value, "Small.");
  eq(q('[data-role="customer-add"]').textContent, S.saveCustomer);
  type(q('[data-role="customer-input"]'), "Tiny."); click(q('[data-role="customer-add"]'));
  eq(session.doc.customers[0].text, "Tiny.");
  eq(q('[data-role="customer-add"]').textContent, S.addCustomer);
});

Deno.test("the default output actions hide the image exports and project ZIP", () => {
  const src = Deno.readTextFileSync(new URL("../src/view.js", import.meta.url));
  assert(/mountOutputActions\(el, \{[^}]*exports: \[\]/.test(src), "exports: [] passed to the shared actions");
});

Deno.test("flaws.js is gone and core.js is a single re-export", () => {
  let gone = false;
  try { Deno.statSync(new URL("../src/flaws.js", import.meta.url)); } catch { gone = true; }
  assert(gone, "flaws.js deleted");
  const core = Deno.readTextFileSync(new URL("../src/core.js", import.meta.url));
  assert(core.split("\n").filter((l) => l.startsWith("export")).length === 1, "one re-export");
});

Deno.test("shell page: toolbar Undo, Redo, Open, Export, Keys; Inputs and Results on the rail; custom viewport, no old header", () => {
  const { q, all } = setup();
  eq(q(".fe").getAttribute("data-viewport"), "custom");
  eq(all(".fe-toolbar [data-cmd]").map((b) => b.dataset.cmd), ["undo", "redo", "open", "exportWindow", "help"]);
  eq(all(".fe-rail button").map((b) => b.dataset.pane), ["inputs", "results"]);
  assert(!q(".rq-bar"), "old header gone");
  assert(q('.fe-inputs-pane [data-role="customers"]') && q(".fe-inputs-pane [data-role=\"doc-title\"]"), "inputs pane");
  assert(q('.fe-sec [data-role="checker"]') && q('.fe-sec [data-role="list"]'), "work area");
});

Deno.test("first visit: Inputs open where the flyout pushes, closed below; saved state wins", () => {
  assert(setup().q(".fe-inputs-pane").open, "wide");
  assert(!setup({ width: 800 }).q(".fe-inputs-pane").open, "below 1024");
  const saved = JSON.stringify({ open: { form: ["results"] } });
  assert(setup({ width: 800, saved }).q(".fe-results-pane").open, "saved");
});

Deno.test("undo and redo: toolbar, disabled when empty; keys outside text fields only", () => {
  const { q, cmd, key, addCustomer, session } = setup();
  assert(q('[data-cmd="undo"]').disabled && q('[data-cmd="redo"]').disabled, "empty");
  addCustomer("Small.");
  assert(!q('[data-cmd="undo"]').disabled, "enabled");
  key("z", { ctrlKey: true }, q('[data-role="sentence"]'));
  eq(session.doc.customers.length, 1, "native text undo");
  key("z", { ctrlKey: true });
  eq(session.doc.customers.length, 0);
  cmd("redo");
  eq(session.doc.customers.length, 1);
});

Deno.test("Export: toolbar and Ctrl+Enter, also from a text field; ? opens Keys outside fields", () => {
  const { q, cmd, key, exported } = setup();
  cmd("exportWindow");
  key("Enter", { ctrlKey: true }, q('[data-role="sentence"]'));
  eq(exported.length, 2);
  key("?", {}, q('[data-role="sentence"]'));
  assert(!q(".fe-help").open, "typed in a field");
  key("?");
  assert(q(".fe-help").open, "keys");
});

Deno.test("Results rows: one per requirement to fix; a row loads it into the builder", () => {
  const { q, all, type, click, doc, session } = setup();
  assert(q(".rq-results").textContent.includes(S.summaryOk), "none");
  type(q('[data-role="sentence"]'), "The system shall be fast"); click(q('[data-role="add"]'));
  const rows = all(".rq-results button");
  eq(rows.length, 1);
  assert(rows[0].textContent.includes("R1") && rows[0].textContent.includes(S.summaryFix), rows[0].textContent);
  click(rows[0]);
  eq(q('[data-role="sentence"]').value, "The system shall be fast");
  assert(doc.activeElement === q('[data-role="sentence"]'), "focus");
  eq(q('[data-role="add"]').textContent, S.save);
  eq(session.doc.requirements.length, 1);
});

Deno.test("status line counts requirements; storage failure warns in Results", () => {
  const { q, view, type, click } = setup();
  eq(q(".rq-count").textContent, "0 requirements");
  type(q('[data-role="sentence"]'), "be fast"); click(q('[data-role="add"]'));
  eq(q(".rq-count").textContent, "1 requirement");
  view.storageFailed();
  assert(q(".fe-results-pane .fe-form-warnings").textContent.includes(S.storageFailed), "warning");
  eq(q(".fe-status").textContent, S.storageFailed);
});

Deno.test("Open: a bad file reports and leaves the document", async () => {
  const { q, session, type, click } = setup();
  type(q('[data-role="sentence"]'), "be fast"); click(q('[data-role="add"]'));
  const input = q('[data-role="open-file"]');
  input.files = [{ text: () => Promise.resolve("nonsense") }];
  input.fire("change", { target: input });
  await new Promise((r) => setTimeout(r, 0));
  assert(q(".fe-status").textContent.startsWith(S.loadFailed), q(".fe-status").textContent);
  eq(session.doc.requirements.length, 1);
});

Deno.test("panes are exposed for a host", () => {
  const { view } = setup();
  eq(view.panes.map((p) => p.querySelector("summary").textContent), ["Inputs", "Results"]);
});
