// The DOM view of the Engineering Requirement tool (ER6.5). One page, no modes. All logic is in state.js, check.js and model.js.
// The builder (draft) lives here; the session holds only committed documents, so every Add or Save is one Undo step.
// SHELL2.10: the page is the shared shell's form chrome (formSpec): Inputs pane, work area, Results pane, status line.
// Static controls are built once, so typing never loses focus; the checker, groups and list are repainted.
import { OPENERS } from "./model.js";
import { S, fill } from "./strings.js";
import { dataProvider } from "./export-provider.js";
import { loadExports } from "./exports-loader.js";
import { mountOutputActions } from "../../shared/src/output-actions.js";
import { createShell } from "../../shared/src/editor/shell/index.js";
import { formSpec, setWarnings, FORM_VIEW } from "../../shared/src/editor/shell/form.js";
import { normalizeRail, KEEP_FROM } from "../../shared/src/editor/shell/rail.js";
import { BUTTON } from "../../shared/src/editor/shell/html.js";

const h = (tag, props = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "text") el.textContent = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k in el && k !== "list") el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...kids.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return el;
};
let uid = 0;
const field = (label, control) => { const id = `rq-${++uid}`; control.id = id; return h("label", { class: "ui-label", for: id }, h("span", { text: label }), control); };
const download = (name, text, mime) => {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = h("a", { href: url, download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const STATE_WORD = { ok: S.stateOk, fix: S.stateFix, hint: S.stateHint, ask: S.stateAsk };
const MARK = { ok: "\u2713", fix: "\u2717", hint: "?", ask: "?" };
const openerText = (id) => OPENERS.find((o) => o.id === id)?.text ?? "";
const blankDraft = (customerId = null) => ({ customerId, opener: "shall", what: "", measure: "", unit: "", statement: "", edited: false, verification: "", type: "", editingId: null });

// options: actions(listEl, formats) mounts the copy actions (tests pass a stub); embed (disconnected: own storage, no links);
// embedded (mounted in a host's box); railStore { read(), write(text) } keeps the rail; exportWindow() replaces the Export window.
export function createView(root, session, options = {}) {
  const { embed = false, embedded = false, railStore } = options;
  const win = options.win ?? globalThis.window, doc = options.doc ?? globalThis.document;
  const mountActions = options.actions ?? ((el, formats) => mountOutputActions(el, { label: S.exportName, formats, exports: [], embed }));
  let draft = blankDraft(), editingCustomer = null;

  const spec = formSpec({
    label: S.title, openable: true,
    main: '<div class="rq"></div>',
    inputs: '<div class="rq-pane-body rq-inputs"></div>',
    results: '<div class="rq-pane-body rq-results"></div>',
    cells: [{ cls: "rq-count" }],
  });
  const shell = createShell(root, spec, { embed, win, doc });
  if (embedded) shell.el.setAttribute("data-embedded", "");
  const work = root.querySelector(".rq"), inputs = root.querySelector(".rq-inputs"), results = root.querySelector(".rq-results");
  const say = (text, bad = false) => { shell.statusEl.textContent = text; shell.statusEl.toggleAttribute("data-error", bad); };

  // ---- title and the Open picker
  const fileInput = h("input", { type: "file", "data-role": "open-file", accept: ".json,application/json", hidden: true, onchange: async (e) => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    try { session.load(await f.text()); say(S.loaded); } catch (err) { say(`${S.loadFailed}: ${err.message}`, true); }
  } });
  const titleIn = h("input", { class: "ui-input", type: "text", "data-role": "doc-title", value: session.doc.title, onchange: (e) => session.setTitle(e.target.value) });

  // ---- customer requirement box
  const custIn = h("input", { class: "ui-input", type: "text", "data-role": "customer-input" });
  const custBtn = h("button", { class: "ui-btn is-primary", type: "button", "data-role": "customer-add", text: S.addCustomer, onclick: () => {
    const text = custIn.value.trim();
    if (!text) return;
    if (editingCustomer) { session.editCustomer(editingCustomer, text); editingCustomer = null; }
    else draft.customerId = session.addCustomer(text);
    custIn.value = "";
    paintBuilder(); render();
  } });
  const custCancel = h("button", { class: "ui-btn", type: "button", text: S.cancel, hidden: true, onclick: () => { editingCustomer = null; custIn.value = ""; paintBuilder(); } });
  const custList = h("ul", { class: "rq-custs", "data-role": "customer-list" });
  const custBox = h("section", { "data-role": "customers" }, h("h3", { text: S.customersHead }), h("p", { class: "ui-note", text: S.customerHelp }),
    field(S.customerLabel, custIn), h("div", { class: "rq-row" }, custBtn, custCancel), custList);

  // ---- builder: opener, slots, sentence, checker, more
  const forSel = h("select", { class: "ui-select", "data-role": "for", onchange: (e) => { draft.customerId = e.target.value || null; } });
  const openerBox = h("div", { class: "rq-openers", role: "group", "aria-label": S.openerHead });
  const slot = (key, label) => field(label, h("input", { class: "ui-input", type: "text", "data-slot": key, oninput: (e) => { draft[key] = e.target.value; syncSentence(); paintChecker(); } }));
  const sentence = h("textarea", { class: "ui-editor", rows: 3, "data-role": "sentence", oninput: (e) => { draft.statement = e.target.value; draft.edited = true; paintChecker(); } });
  const rebuild = h("button", { class: "ui-btn is-quiet", type: "button", text: S.rebuild, onclick: () => { draft.edited = false; syncSentence(); paintChecker(); } });
  const checker = h("section", { "data-role": "checker", "aria-live": "polite" });
  const verifyIn = h("input", { class: "ui-input", type: "text", "data-role": "verify", oninput: (e) => { draft.verification = e.target.value; } });
  const typeIn = h("input", { class: "ui-input", type: "text", "data-role": "type", oninput: (e) => { draft.type = e.target.value; } });
  const more = h("details", { class: "rq-more", "data-role": "more" }, h("summary", { text: S.more }), h("div", { class: "rq-slots" }, field(S.verifyLabel, verifyIn), field(S.typeLabel, typeIn)));
  const addBtn = h("button", { class: "ui-btn is-primary", type: "button", "data-role": "add", onclick: () => commit() });
  const cancelBtn = h("button", { class: "ui-btn", type: "button", text: S.cancelEdit, hidden: true, onclick: () => { draft = blankDraft(draft.customerId); paintBuilder(); } });
  const builder = h("section", { "data-role": "builder" }, h("h3", { text: S.builderHead }),
    field(S.forCustomer, forSel), h("div", {}, h("b", { text: S.openerHead }), openerBox),
    h("div", { class: "rq-slots" }, slot("what", S.slotWhat), slot("measure", S.slotMeasure), slot("unit", S.slotUnit)),
    field(S.sentenceLabel, sentence), rebuild, checker, more, h("div", { class: "rq-row" }, addBtn, cancelBtn));

  // ---- list
  const listHost = h("div", { class: "rq-scroll", role: "region", "aria-label": S.listHead, tabindex: 0, "data-role": "list" });
  const listBox = h("section", {}, h("h3", { text: S.listHead }), listHost);
  work.append(builder, listBox);
  inputs.append(field(S.docTitle, titleIn), custBox, fileInput);

  // ---- builder logic
  const assembled = () => [openerText(draft.opener), draft.what, draft.measure, draft.unit].map((x) => x.trim()).filter(Boolean).join(" ");
  function syncSentence() { if (!draft.edited) { draft.statement = assembled(); sentence.value = draft.statement; } }

  function commit() {
    const text = draft.statement.trim();
    if (!text || OPENERS.some((o) => o.text === text)) { say(S.needsStatement, true); return; }
    const patch = { customerId: draft.customerId, statement: text, opener: session.check(text).opener, verification: draft.verification.trim() || undefined, type: draft.type.trim() || undefined };
    if (draft.editingId) { if (!session.editER(draft.editingId, { ...patch, verification: patch.verification ?? "", type: patch.type ?? "" })) { say(S.needsStatement, true); return; } }
    else if (!session.addER(patch)) { say(S.needsStatement, true); return; }
    draft = blankDraft(draft.customerId);
    paintBuilder();
  }

  function paintOpeners() {
    openerBox.replaceChildren(...OPENERS.map((o) => h("button", { class: "ui-btn rq-opener", type: "button", "data-opener": o.id, "aria-pressed": String(draft.opener === o.id), text: o.text,
      onclick: () => { draft.opener = o.id; paintOpeners(); syncSentence(); paintChecker(); } })));
  }
  function paintFor() {
    forSel.replaceChildren(h("option", { value: "", text: S.noCustomer, selected: !draft.customerId }),
      ...session.doc.customers.map((c) => h("option", { value: c.id, text: `${c.id}: ${c.text}`, selected: draft.customerId === c.id })));
    forSel.value = draft.customerId ?? "";
  }
  // Checker: one row per property (state word and mark, never colour alone), then the flags with their weak-to-strong example.
  function paintChecker() {
    const c = session.check(draft.statement);
    if (c.empty) { checker.replaceChildren(h("h3", { text: S.checkerHead }), h("p", { class: "rq-empty", text: S.emptySentence })); return; }
    checker.replaceChildren(h("h3", { text: S.checkerHead }),
      h("ul", { class: "rq-props" }, ...c.properties.map((p) => h("li", { class: "rq-prop", "data-state": p.state, "data-property": p.id },
        h("b", {}, h("span", { text: p.label }), h("span", { text: `${MARK[p.state]} ${STATE_WORD[p.state]}` })), h("small", { text: p.reason })))),
      h("h3", { text: S.flagsHead }),
      c.flags.length ? h("ul", { class: "rq-flags" }, ...c.flags.map((f) => h("li", { class: "rq-flag", "data-rule": f.rule }, h("span", { text: f.reason }),
        h("q", { text: `${S.weak} ${f.example.weak}` }), h("q", { text: `${S.strong} ${f.example.strong}` })))) : h("p", { class: "rq-empty", text: S.noFlags }));
  }
  function paintBuilder() {
    paintOpeners(); paintFor();
    for (const k of ["what", "measure", "unit"]) builder.querySelector(`[data-slot="${k}"]`).value = draft[k];
    sentence.value = draft.statement; verifyIn.value = draft.verification; typeIn.value = draft.type;
    more.open = !!(draft.verification || draft.type);
    addBtn.textContent = draft.editingId ? S.save : S.add; cancelBtn.hidden = !draft.editingId;
    custBtn.textContent = editingCustomer ? S.saveCustomer : S.addCustomer; custCancel.hidden = !editingCustomer;
    paintChecker();
  }

  // ---- list, grouped by customer requirement
  const fixes = (r) => session.check(r.statement).properties.filter((p) => p.state === "fix").map((p) => p.label);
  const marks = (r) => { const fix = fixes(r); return fix.length ? `${MARK.fix} ${S.summaryFix} ${fix.join(", ")}` : `${MARK.ok} ${S.summaryOk}`; };
  function paintList() {
    const groups = session.groups();
    if (!groups.length) { listHost.replaceChildren(h("p", { class: "rq-empty", text: S.empty })); return; }
    listHost.replaceChildren(...groups.map((g) => {
      const c = g.customer;
      return h("section", { class: "rq-group", "data-group": c ? c.id : "none" },
        h("header", {}, h("h4", { text: c ? `${c.id}: ${c.text}` : S.ungrouped })),
        g.ers.length ? h("ul", { class: "rq-ers" }, ...g.ers.map((r) => h("li", { class: "rq-er", "data-id": r.id },
          h("b", { text: r.id }), h("span", { text: r.statement }), h("span", { class: "rq-sum", text: marks(r) }),
          h("span", { class: "rq-row" },
            h("button", { class: "ui-btn", type: "button", text: S.edit, "aria-label": `${S.edit} ${r.id}`, onclick: () => editRequirement(r) }),
            h("button", { class: "ui-btn", type: "button", text: S.del, "aria-label": `${S.del} ${r.id}`, onclick: () => { session.removeER(r.id); if (draft.editingId === r.id) draft = blankDraft(draft.customerId); paintBuilder(); say(session.message); } }))))) : h("p", { class: "rq-empty", text: S.noERs }));
    }));
  }

  function editRequirement(r) {
    draft = { ...blankDraft(r.customerId), opener: r.opener ?? "shall", statement: r.statement, edited: true, verification: r.verification ?? "", type: r.type ?? "", editingId: r.id };
    paintBuilder(); builder.scrollIntoView?.();
  }
  function paintCustomers() {
    custList.replaceChildren(...session.doc.customers.map((c) => h("li", { "data-customer": c.id },
      h("span", { text: `${c.id}: ${c.text}` }),
      h("span", { class: "rq-row" },
        h("button", { class: "ui-btn", type: "button", text: S.edit, "aria-label": `${S.edit} ${c.id}`, onclick: () => { editingCustomer = c.id; custIn.value = c.text; paintBuilder(); custIn.focus(); } }),
        h("button", { class: "ui-btn", type: "button", text: S.del, "aria-label": `${S.del} ${c.id}`, onclick: () => { session.removeCustomer(c.id); if (draft.customerId === c.id) draft.customerId = null; paintBuilder(); say(session.message); } })))));
  }
  function paintResults() {
    const rows = session.doc.requirements.map((r) => ({ r, fix: fixes(r) })).filter((x) => x.fix.length);
    if (!rows.length) { results.replaceChildren(h("p", { class: "rq-empty", text: S.summaryOk })); return; }
    results.replaceChildren(...rows.map(({ r, fix }) => h("button", { class: "ui-btn rq-result", type: "button", "data-result": r.id, text: `${r.id} ${S.summaryFix} ${fix.join(", ")}`,
      onclick: () => { editRequirement(r); sentence.focus(); if (shell.el.dataset.push === "no") ctl.railClose(false); } })));
  }

  let actionsMounted = false;
  function mountExports() {
    if (actionsMounted) return; actionsMounted = true;
    const via = (name) => async () => (await loadExports())[name](session.doc);
    mountActions(listHost, { latex: via("toLatex"), markdown: via("toMarkdown") });
  }

  const undoBtn = root.querySelector('[data-cmd="undo"]'), redoBtn = root.querySelector('[data-cmd="redo"]');
  function render() {
    undoBtn.disabled = !session.canUndo; redoBtn.disabled = !session.canRedo;
    paintFor(); paintList(); paintCustomers(); paintResults();
    const n = session.doc.requirements.length;
    root.querySelector(".rq-count").textContent = n === 1 ? S.countOne : fill(S.count, { n });
    if (doc.activeElement !== titleIn) titleIn.value = session.doc.title;
    mountExports();
  }

  // ---- Export window (made on first use)
  let xw = null;
  const openExport = options.exportWindow ?? (async () => {
    if (!xw) {
      const { createExportWindow } = await import("../../shared/src/editor/shell/export-window.js");
      xw = createExportWindow({ root: shell.el, buttonClass: BUTTON, status: say, provider: dataProvider({ doc: () => session.doc, download }) });
    }
    xw.open();
  });

  const commands = { undo: () => session.undo(), redo: () => session.redo(), open: () => fileInput.click?.(), exportWindow: () => openExport(), help: () => shell.keys.toggle() };
  shell.toolbar.addEventListener("click", (e) => { const b = e.target.closest("[data-cmd]"); if (b && !b.disabled) commands[b.dataset.cmd]?.(); });

  // ---- rail: the saved state wins; a first visit opens Inputs only where the flyout pushes and the document is empty
  let saved = null;
  try { saved = JSON.parse(railStore?.read() ?? null); } catch { /* a bad saved value: the defaults */ }
  const rail = normalizeRail(saved);
  const width = (embedded ? shell.el.clientWidth : win?.innerWidth) || KEEP_FROM;
  if (!saved && (width < KEEP_FROM || session.doc.customers.length || session.doc.requirements.length)) rail.open[FORM_VIEW] = [];
  const ctl = shell.mountPanes({ rail, getView: () => FORM_VIEW, sheet: false, save: () => railStore?.write(JSON.stringify(rail)) });
  ctl.railShow();

  const unsub = session.subscribe(() => { render(); if (session.message) say(session.message); });
  const onKey = (e) => {
    const field = /^(input|textarea|select)$/i.test(e.target.tagName), mod = e.ctrlKey || e.metaKey;
    if (e.target.closest?.("dialog")) return;
    if (mod && e.key === "Enter") { e.preventDefault(); openExport(); return; }
    if (field) return;
    if (e.key === "?") { e.preventDefault(); shell.keys.toggle(); }
    else if (mod && e.key === "z" && !e.shiftKey) { e.preventDefault(); session.undo(); }
    else if (mod && (e.key === "y" || e.key === "Z" || e.key === "z")) { e.preventDefault(); session.redo(); }
  };
  root.addEventListener("keydown", onKey);
  syncSentence(); paintBuilder(); render();
  return {
    say, strings: S, panes: [...root.querySelectorAll(".fe-pane")],
    storageFailed() { setWarnings(root, [S.storageFailed]); say(S.storageFailed, true); },
    destroy() { unsub(); root.removeEventListener("keydown", onKey); shell.destroy(); root.replaceChildren(); },
  };
}
