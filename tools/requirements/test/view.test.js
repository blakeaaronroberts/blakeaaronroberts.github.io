// The page, on the DOM stand-in (dom.js).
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

const ins = (t, kind) => t.click(t.q(`[data-insert="${kind}"]`));
const typeIn = (t, i, field, v) => { const el = t.q(`[data-index="${i}"] [data-field="${field}"]`); el.value = v; el.fire(el.tagName === "select" || el.hasAttribute("data-ready") ? "change" : "input", { target: el }); };
const quick = (t, text) => { ins(t, "text"); typeIn(t, t.all(".rq-part").length - 1, "text", text); };

Deno.test("builds the single page: customers, insert bar, parts, checker, list; no modes", () => {
  const { root, q, all } = setup();
  assert(q('[data-role="customers"]') && q('[data-role="builder"]') && q('[data-role="checker"]') && q('[data-role="list"]') && q('[data-role="parts"]'), "sections");
  eq(all("button").filter((b) => b.attrs["data-insert"]).map((b) => b.attrs["data-insert"]), ["text", "opener", "action", "object", "measure", "tolerance", "condition", "time", "mode", "environment", "reference"]);
  assert(!q('[data-slot="what"]') && !q("textarea"), "old slot form gone");
  assert(root.textContent.includes(S.empty), "empty message");
});

Deno.test("inserted parts build the sentence in order; chips edit in place; remove and move", () => {
  const t = setup();
  ins(t, "opener"); ins(t, "action"); typeIn(t, 1, "text", "respond"); ins(t, "measure");
  typeIn(t, 2, "cmp", "within"); typeIn(t, 2, "value", "200"); typeIn(t, 2, "unit", "ms");
  eq(t.q('[data-role="sentence"]').value, "The system shall respond within 200 ms");
  t.click(t.q('[data-index="2"] [data-role="part-earlier"]'));
  eq(t.q('[data-role="sentence"]').value, "The system shall within 200 ms respond");
  t.click(t.q('[data-index="1"] [data-role="part-remove"]'));
  eq(t.q('[data-role="sentence"]').value, "The system shall respond");
});

Deno.test("details starts collapsed and holds verification and type", () => {
  const { q } = setup();
  const more = q('[data-role="more"]');
  eq(more.tagName, "details");
  assert(more.open === false, "collapsed");
  assert(more.querySelectorAll('[data-role="verify"]').length === 1 && more.querySelectorAll('[data-role="type"]').length === 1, "optional fields inside");
});

Deno.test("ER8: checker lists nine properties on load, each with a state word and one explanation", () => {
  const t = setup();
  const rows = t.q('[data-role="checker"]').querySelectorAll("li.ck-row");
  eq(rows.length, 9);
  assert(rows.every((r) => r.attrs["data-state"] === "problem" && r.textContent.includes("problem found") && r.querySelectorAll(".ck-explain").length === 1), "all problem found");
  quick(t, "The system shall be fast");
  const now = t.q('[data-role="checker"]').querySelectorAll("li.ck-row");
  const unamb = now.find((r) => r.attrs["data-property"] === "unambiguous");
  eq(unamb.attrs["data-state"], "fix");
  assert(unamb.textContent.includes("✗ fix"), "mark and word");
  eq(now.find((r) => r.attrs["data-property"] === "necessary").attrs["data-state"], "ask");
});

Deno.test("ER8: Results is open on load; Checker open, Flags and To fix collapsible", () => {
  const t = setup();
  const heads = t.all("button.ck-head");
  eq(heads.map((b) => b.textContent), ["Checker", "Flags", "To fix"]);
  eq(heads.map((b) => b.attrs["aria-expanded"]), ["true", "false", "false"]);
  t.click(heads[1]);
  eq(t.q('button[data-section="flags"]').attrs["aria-expanded"], "true");
  quick(t, "The system shall be fast");
  eq(t.q('button[data-section="flags"]').attrs["aria-expanded"], "true");
  assert(t.q('[data-body="flags"]').querySelectorAll("li.ck-flag").some((f) => f.attrs["data-flag"] === "vague"), "flag listed");
});

Deno.test("add is never blocked by flags; empty is refused", () => {
  const t = setup();
  t.click(t.q('[data-role="add"]'));
  eq(t.session.doc.requirements.length, 0);
  assert(t.root.textContent.includes(S.needsStatement), "message");
  quick(t, "be fast");
  t.click(t.q('[data-role="add"]'));
  eq(t.session.doc.requirements.length, 1);
  eq(t.session.doc.requirements[0].customerId, null);
});

Deno.test("an ER links to many CRs; list groups by the first; removing a CR drops only that link", () => {
  const t = setup();
  t.addCustomer("Small."); t.addCustomer("Cheap.");
  eq(t.session.doc.customers.length, 2);
  eq(t.all('[data-cr]').map((c) => c.checked === true || c.attrs.checked !== undefined), [true, true], "each new customer is linked to the draft");
  quick(t, "The system shall weigh under 2 kg"); t.click(t.q('[data-role="add"]'));
  eq(t.session.doc.requirements[0].customerIds, ["C1", "C2"]);
  eq(t.all("section.rq-group").map((g) => g.attrs["data-group"]), ["C1", "C2"]);
  eq(t.q('[data-group="C2"]').querySelectorAll("li.rq-er").length, 0, "grouped under the first CR only");
  assert(t.q('[data-group="C1"] [data-role="meta"]').textContent.includes("C1, C2"), "all links shown");
  t.click(t.all("button").find((b) => b.attrs["aria-label"] === `${S.del} C1`));
  eq(t.session.doc.requirements[0].customerIds, ["C2"]);
  eq(t.all("section.rq-group").map((g) => g.attrs["data-group"]), ["C2"]);
});

Deno.test("ERs with no CR list under ungrouped, last", () => {
  const t = setup();
  t.addCustomer("Small.");
  quick(t, "The system shall weigh under 2 kg"); t.click(t.q('[data-role="add"]'));
  t.click(t.all("button").find((b) => b.attrs["aria-label"] === `${S.del} C1`));
  assert(t.q('[data-group="none"]').textContent.includes(UNGROUPED), "ungrouped");
});

Deno.test("edit loads an old statement as one text part; save is one undo step", () => {
  const t = setup();
  quick(t, "be fast"); t.click(t.q('[data-role="add"]'));
  t.click(t.all("button").find((b) => b.attrs["aria-label"] === `${S.edit} R1`));
  eq(t.q('[data-role="sentence"]').value, "be fast");
  eq(t.q('[data-role="add"]').textContent, S.save);
  typeIn(t, 0, "text", "The system shall respond within 200 ms");
  t.type(t.q('[data-role="verify"]'), "stopwatch");
  t.click(t.q('[data-role="add"]'));
  eq(t.session.doc.requirements[0].statement, "The system shall respond within 200 ms");
  eq(t.session.doc.requirements[0].verification, "stopwatch");
  t.session.undo();
  eq(t.session.doc.requirements[0].statement, "be fast");
  eq(t.q('[data-role="add"]').textContent, S.add, "back to add mode");
});

Deno.test("approval is recorded with a warning when items are open; never blocks", () => {
  const t = setup();
  quick(t, "The system shall weigh under 2 kg");
  t.type(t.q('[data-role="approver"]'), "Pat"); t.type(t.q('[data-role="approval-date"]'), "2026-12-15");
  t.click(t.q('[data-role="add"]'));
  eq(t.session.doc.requirements[0].approval, { by: "Pat", date: "2026-12-15" });
  assert(t.q(".fe-status").textContent.includes(S.approvalWarn.slice(0, 10)), "warned: " + t.q(".fe-status").textContent);
  assert(t.q('[data-role="meta"]').textContent.includes("Pat"), "shown in list");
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

Deno.test("shell page: toolbar Export, Keys (Undo, Redo, Open in the rail); Inputs and Results on the rail; custom viewport, no old header", () => {
  const { q, all } = setup();
  eq(q(".fe").getAttribute("data-viewport"), "custom");
  eq(all(".fe-toolbar [data-cmd]").map((b) => b.dataset.cmd), ["help", "undo", "redo", "open", "exportWindow"]);
  eq(all(".fe-toolbar [data-cmd]").map((b) => [b.dataset.cmd, b.disabled]), [["help", false], ["undo", true], ["redo", true], ["open", false], ["exportWindow", false]]);   // RAIL1: undo, redo, open sit in the toolbar group
  eq(all(".fe-rail [data-pane]").map((b) => b.dataset.pane), ["results"]);
  assert(!q(".rq-bar"), "old header gone");
  assert(q('.rq [data-role="builder"] [data-role="customers"]') && !q(".fe-inputs-pane [data-role=\"customers\"]") && !q('[data-role="doc-title"]') && !q(".fe-inputs-pane"), "no Inputs pane, no title input");
  assert(q('.fe-results-pane [data-role="checker"]') && q('.fe-sec [data-role="list"]'), "work area");
});

Deno.test("first visit: Results open; saved state wins", () => {
  assert(setup().q(".fe-results-pane").open, "wide");
  const saved = JSON.stringify({ open: { form: [] } });
  assert(!setup({ width: 800, saved }).q(".fe-results-pane").open, "saved");
});

Deno.test("an old document with a title still loads", () => {
  const { session } = setup();
  session.load(JSON.stringify({ version: 2, title: "Old", customers: [], requirements: [] }));
  eq(session.doc.title, "Old");
});

Deno.test("undo and redo: toolbar, disabled when empty; keys outside text fields only", () => {
  const { q, cmd, key, addCustomer, session } = setup();
  assert(q('[data-cmd="undo"]').disabled && q('[data-cmd="redo"]').disabled, "empty");
  addCustomer("Small.");
  assert(!q('[data-cmd="undo"]').disabled, "enabled");
  key("z", { ctrlKey: true }, q('[data-role="verify"]'));
  eq(session.doc.customers.length, 1, "native text undo");
  key("z", { ctrlKey: true });
  eq(session.doc.customers.length, 0);
  cmd("redo");
  eq(session.doc.customers.length, 1);
});

Deno.test("Export: toolbar and Ctrl+Enter, also from a text field; ? opens Keys outside fields", () => {
  const { q, cmd, key, exported } = setup();
  cmd("exportWindow");
  key("Enter", { ctrlKey: true }, q('[data-role="verify"]'));
  eq(exported.length, 2);
  key("?", {}, q('[data-role="verify"]'));
  assert(!q(".fe-help").open, "typed in a field");
  key("?");
  assert(q(".fe-help").open, "keys");
});

Deno.test("Results rows: one per requirement to fix; a row loads it into the builder", () => {
  const t = setup(); const { q, all, click, doc, session } = t;
  assert(q(".rq-results").textContent.includes(S.nothingToFix), "none");
  quick(t, "The system shall be fast"); click(q('[data-role="add"]'));
  const rows = all(".rq-results button.ck-fix");
  eq(rows.length, 1);
  assert(rows[0].textContent.includes("R1") && rows[0].textContent.includes(S.summaryFix), rows[0].textContent);
  click(rows[0]);
  eq(q('[data-role="sentence"]').value, "The system shall be fast");
  assert(doc.activeElement === q('[data-index="0"] [data-field="text"]'), "focus");
  eq(q('[data-role="add"]').textContent, S.save);
  eq(session.doc.requirements.length, 1);
});

Deno.test("status line counts requirements; storage failure warns in Results", () => {
  const t = setup(); const { q, view, click } = t;
  eq(q(".rq-count").textContent, "0 requirements");
  quick(t, "be fast"); click(q('[data-role="add"]'));
  eq(q(".rq-count").textContent, "1 requirement");
  view.storageFailed();
  assert(q(".fe-results-pane .fe-form-warnings").textContent.includes(S.storageFailed), "warning");
  eq(q(".fe-status").textContent, S.storageFailed);
});

Deno.test("Open: a bad file reports and leaves the document", async () => {
  const t = setup(); const { q, session, click } = t;
  quick(t, "be fast"); click(q('[data-role="add"]'));
  const input = q('[data-role="open-file"]');
  input.files = [{ text: () => Promise.resolve("nonsense") }];
  input.fire("change", { target: input });
  await new Promise((r) => setTimeout(r, 0));
  assert(q(".fe-status").textContent.startsWith(S.loadFailed), q(".fe-status").textContent);
  eq(session.doc.requirements.length, 1);
});

Deno.test("panes are exposed for a host", () => {
  const { view } = setup();
  eq(view.panes.map((p) => p.querySelector("summary").textContent), ["Results"]);
});

Deno.test("ER7: the checker lives in the Results pane, filled before anything is added", () => {
  const t = setup();
  assert(t.q('.rq-results [data-role="checker"]'), "checker in Results");
  assert(!t.q('.rq [data-role="checker"]'), "not in the work area");
  quick(t, "The system shall be fast");
  assert(t.q('.rq-results [data-role="checker"] [data-property]'), "live properties show in Results");
});

Deno.test("ER7: comparator, unit and lead words are dropdowns; unit lists ECE units and keeps old values", () => {
  const t = setup();
  ins(t, "measure"); ins(t, "condition");
  for (const f of ["cmp", "unit"]) eq(t.q(`[data-index="0"] [data-field="${f}"] [role="combobox"]`)?.getAttribute("aria-haspopup"), "listbox", f);
  eq(t.q(`[data-index="1"] [data-field="lead"] [role="combobox"]`)?.getAttribute("aria-haspopup"), "listbox"); eq(t.root.querySelectorAll("select").length, 0, "no native select");
  const unit = t.q('[data-index="0"] [data-field="unit"]');
  const ov = (el) => el.querySelectorAll("[role=option]").map((o) => o.getAttribute("data-value"));
  assert(ov(unit).includes("mV") && ov(unit).includes("dBm"), "units");
  typeIn(t, 0, "value", "5"); typeIn(t, 0, "unit", "mV");
  eq(t.q('[data-role="sentence"]').value, "at most 5 mV when");
  t.session.addER({ parts: [{ kind: "measure", cmp: "at most", value: "2", unit: "furlongs" }] });
  t.click(t.q('[data-id="R1"] button'));
  const opts = t.q('[data-index="0"] [data-field="unit"]').querySelectorAll("[role=option]").map((o) => ({ value: o.getAttribute("data-value") }));
  assert(opts.some((o) => o.value === "furlongs"), "an unlisted value stays selectable");
});

Deno.test("SYS1: small controls are icons, not glyph text; stylesheets carry no border, colour literal or glyph", async () => {
  const t = setup();
  ins(t, "text"); ins(t, "text");
  for (const role of ["part-earlier", "part-later", "part-remove"]) {
    const b = t.q(`[data-role="${role}"]`);
    assert(!b.textContent && String(b.innerHTML).includes("<svg") && b.attrs["aria-label"] && b.attrs["data-tip"], `${role} icon with label and tip`);
  }
  for (const f of ["../src/requirements.css", "../../interface-definition/src/interface-definition.css"]) {
    const css = await Deno.readTextFile(new URL(f, import.meta.url));
    assert(!/#[0-9a-f]{3,8}\b/i.test(css), `${f}: colour literal`);
    assert(!/(^|[\s;{])border(-[a-z]+)?: *(?! |0\b|none)/m.test(css.replace(/border-radius[^;]*;/g, "")), `${f}: a border`);
    assert(!/content:\s*"/.test(css.replace(/content:\s*""/g, "")), `${f}: glyph content`);
  }
});

Deno.test("ER9: typing in the Sentence field builds chips above", () => {
  const t = setup();
  const s = t.q('[data-role="sentence"]');
  t.type(s, "The system shall log data when power fails");
  eq(t.all(".rq-part").map((p) => p.attrs["data-kind"]), ["opener", "text", "condition"]);
  eq(s.value, "The system shall log data when power fails");
});

Deno.test("IFSTYLE: the page uses the shared form-card classes (tools/shared/form-card.css)", () => {
  const t = setup();
  const has = (el, c) => ` ${el?.className ?? ""} `.includes(` ${c} `);
  assert(has(t.q(".rq"), "ui-form") && has(t.q(".rq-results"), "ui-form-pane"), "column and pane");
  assert(has(t.q('[data-role="builder"]'), "ui-form-card"), "builder card");
  assert(has(t.q('[data-role="insert"]'), "ui-chips") && has(t.q(".rq-insert-head"), "ui-chips-head"), "chip panel");
  assert(has(t.q('[data-role="more"]'), "ui-form-more"), "disclosure");
  assert(t.all(".rq-empty").every((e) => has(e, "ui-form-empty")), "empty lines");
});

Deno.test("IFSTYLE: form-card.css loads before requirements.css on the page and in the Workbench; no copied form rules", async () => {
  const rd = (p) => Deno.readTextFile(new URL(p, import.meta.url));
  const q = await rd("../index.qmd"), at = q.indexOf("../shared/form-card.css");
  assert(at > 0 && at < q.indexOf("src/requirements.css"), "../index.qmd: load order");
  // Workbench (PERF2css): sheets are deferred per tab. Both sit in TAB_CSS.requirements, form-card first, and
  // requirements.css nowhere else; the loader appends them in that order after the core sheets.
  const { CORE_CSS, TAB_CSS, loadTabCss } = await import("../../workbench/tab-css.js");
  const card = "../shared/form-card.css", own = "../requirements/src/requirements.css";
  assert(!CORE_CSS.includes(card) && !CORE_CSS.includes(own), "requirements sheets are not in the core head list");
  const tab = TAB_CSS.requirements;
  assert(tab.indexOf(card) >= 0 && tab.indexOf(card) < tab.indexOf(own), "TAB_CSS.requirements: form-card before requirements.css");
  const holders = Object.keys(TAB_CSS).filter((k) => TAB_CSS[k].includes(own));
  eq(holders, ["requirements"], "requirements.css only in the requirements tab");
  const appended = [];
  const doc = { baseURI: "file:///w/tools/workbench/index.qmd", createElement: () => ({}), head: { append: (l) => appended.push(l.href) } };
  loadTabCss("requirements", doc);
  const urlOf = (h) => new URL(h, doc.baseURI).href;
  eq(appended, [urlOf(card), urlOf(own)], "deferred loader order");
  const wb = await rd("../../workbench/index.qmd");
  assert(!wb.includes("requirements.css") && !wb.includes("form-card.css"), "Workbench head does not load them");
  assert(!/\.rq \.ui-input|\.rq \.ui-btn:not|\.rq h3|\.rq-insert-head \{|text-transform/.test(await rd("../src/requirements.css")), "copied rules");
});

Deno.test("DOCSTYLE: the Insert panel uses the shared sticky chips, no local copy", () => {
  const rd = (p) => Deno.readTextFileSync(new URL(p, import.meta.url));
  assert(/class: "rq-insert ui-chips is-sticky"/.test(rd("../src/parts-editor.js")), "is-sticky");
  assert(!/position: (sticky|static)/.test(rd("../src/requirements.css")), "local sticky rule");
});
