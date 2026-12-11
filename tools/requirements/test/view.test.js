import { installDom } from "./dom.js";
import { createSession } from "../src/state.js";
import { createView } from "../src/view.js";
import { S } from "../src/strings.js";
import { UNGROUPED } from "../src/model.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

function setup() {
  const { root } = installDom();
  const session = createSession();
  const view = createView(root, session, { actions: () => {} });
  const type = (el, v) => { el.value = v; el.fire("input", { target: el }); };
  const q = (sel) => root.querySelector(sel);
  const addCustomer = (t) => { type(q('[data-role="customer-input"]'), t); q('[data-role="customer-add"]').click(); };
  return { root, session, view, q, type, addCustomer };
}

Deno.test("builds the single page: customers, builder, checker, list; no modes", () => {
  const { root, q } = setup();
  assert(q('[data-role="customers"]') && q('[data-role="builder"]') && q('[data-role="checker"]') && q('[data-role="list"]'), "sections");
  eq(root.all("button").filter((b) => b.attrs["data-opener"]).map((b) => b.textContent), ["The system shall", "The system must", "9 out of 10 users"]);
  assert(root.textContent.includes(S.empty), "empty message");
});

Deno.test("details starts collapsed and holds verification and type", () => {
  const { q } = setup();
  const more = q('[data-role="more"]');
  eq(more.tagName, "details");
  assert(more.open === false, "collapsed");
  assert(more.all('[data-role="verify"]').length === 1 && more.all('[data-role="type"]').length === 1, "optional fields inside");
});

Deno.test("slots assemble into the sentence; typing detaches; rebuild restores", () => {
  const { q, type } = setup();
  type(q('[data-slot="what"]'), "respond"); type(q('[data-slot="measure"]'), "within 200"); type(q('[data-slot="unit"]'), "ms");
  eq(q('[data-role="sentence"]').value, "The system shall respond within 200 ms");
  type(q('[data-role="sentence"]'), "My own words");
  type(q('[data-slot="unit"]'), "s");
  eq(q('[data-role="sentence"]').value, "My own words", "typing detaches the slots");
  q('button.ui-btn.is-quiet').click();
  eq(q('[data-role="sentence"]').value, "The system shall respond within 200 s", "rebuild");
});

Deno.test("live checker shows property rows with word and mark, and flags with weak/stronger", () => {
  const { q, type, root } = setup();
  type(q('[data-role="sentence"]'), "The system shall be fast");
  const rows = root.all("li.rq-prop");
  eq(rows.length, 9);
  const unamb = rows.find((r) => r.attrs["data-property"] === "unambiguous");
  eq(unamb.attrs["data-state"], "fix");
  assert(unamb.textContent.includes("\u2717 fix"), "mark and word: " + unamb.textContent);
  const flag = root.all("li.rq-flag").find((f) => f.attrs["data-rule"] === "vague");
  assert(flag && flag.textContent.includes(S.weak) && flag.textContent.includes(S.strong), "example shown");
});

Deno.test("add is never blocked by flags; empty is refused", () => {
  const { q, type, session, root } = setup();
  q('[data-role="add"]').click();
  eq(session.doc.requirements.length, 0);
  assert(root.textContent.includes(S.needsStatement), "message");
  type(q('[data-role="sentence"]'), "be fast");
  q('[data-role="add"]').click();
  eq(session.doc.requirements.length, 1);
  eq(session.doc.requirements[0].customerId, null);
});

Deno.test("list groups by customer, ungrouped last; removing a customer moves its ERs there", () => {
  const { q, type, addCustomer, session, root } = setup();
  addCustomer("Small."); addCustomer("Cheap.");
  eq(session.doc.customers.length, 2);
  eq(q('[data-role="for"]').value, "C2", "new customer becomes the active group");
  type(q('[data-role="sentence"]'), "The system shall weigh under 2 kg"); q('[data-role="add"]').click();
  q('[data-role="for"]').value = "C1"; q('[data-role="for"]').fire("change", { target: q('[data-role="for"]') });
  type(q('[data-role="sentence"]'), "The system must cost under 5 USD"); q('[data-role="add"]').click();
  eq(root.all("section.rq-group").map((g) => g.attrs["data-group"]), ["C1", "C2"]);
  eq(root.querySelector('[data-group="C1"]').all("li.rq-er").map((e) => e.attrs["data-id"]), ["R2"]);
  const del = root.querySelector('[data-group="C2"]').all("button").find((b) => b.attrs["aria-label"] === `${S.del} C2`);
  del.click();
  eq(root.all("section.rq-group").map((g) => g.attrs["data-group"]), ["C1", "none"]);
  const none = root.querySelector('[data-group="none"]');
  assert(none.textContent.includes(UNGROUPED) && none.all("li.rq-er").length === 1, "ER kept in ungrouped");
});

Deno.test("edit loads the ER into the builder; save is one undo step; details opens when it has content", () => {
  const { q, type, session, root } = setup();
  type(q('[data-role="sentence"]'), "be fast"); q('[data-role="add"]').click();
  type(q('[data-role="verify"]'), "stopwatch");
  const edit = root.all("button").find((b) => b.attrs["aria-label"] === `${S.edit} R1`);
  edit.click();
  eq(q('[data-role="sentence"]').value, "be fast");
  eq(q('[data-role="add"]').textContent, S.save);
  type(q('[data-role="sentence"]'), "The system shall respond within 200 ms");
  type(q('[data-role="verify"]'), "stopwatch");
  q('[data-role="add"]').click();
  eq(session.doc.requirements[0].statement, "The system shall respond within 200 ms");
  eq(session.doc.requirements[0].verification, "stopwatch");
  session.undo();
  eq(session.doc.requirements[0].statement, "be fast");
  eq(q('[data-role="add"]').textContent, S.add, "back to add mode");
});

Deno.test("customer edit uses the same box and is one step", () => {
  const { q, type, addCustomer, session, root } = setup();
  addCustomer("Small.");
  root.all("button").find((b) => b.attrs["aria-label"] === `${S.edit} C1`).click();
  eq(q('[data-role="customer-input"]').value, "Small.");
  eq(q('[data-role="customer-add"]').textContent, S.saveCustomer);
  type(q('[data-role="customer-input"]'), "Tiny."); q('[data-role="customer-add"]').click();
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
