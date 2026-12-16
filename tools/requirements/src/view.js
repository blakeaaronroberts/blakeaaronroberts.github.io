// The DOM view of the Engineering Requirement tool (ER6.5). One page, no modes. All logic is in state.js, check.js and model.js.
// The builder (draft) lives here; the session holds only committed documents, so every Add or Save is one Undo step.
// SHELL2.10: the page is the shared shell's form chrome (formSpec): Inputs pane, work area, Results pane, status line.
// Static controls are built once, so typing never loses focus; the checker, groups and list are repainted.
import { OPENERS, crIdsOf, approvalWarnings } from "./model.js";
import { newPart, statementOf, partsFromStatement, moveItem } from "./parts.js";
import { S, PART, fill } from "./strings.js";
import { dataProvider } from "./export-provider.js";
import { focusTarget, targetId } from "../../shared/src/design/nav.js";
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
const blankDraft = (customerIds = []) => ({ customerIds: [...customerIds], parts: [], verification: "", type: "", editingId: null, by: "", date: "" });
const KINDS = ["opener", "action", "object", "measure", "condition", "time", "environment", "reference"];
// options: actions(listEl, formats) mounts the copy actions (tests pass a stub); embed (disconnected: own storage, no links);
// embedded (mounted in a host's box); railStore { read(), write(text) } keeps the rail; exportWindow() replaces the Export window.
export function createView(root, session, options = {}) {
  const { embed = false, embedded = false, railStore } = options;
  const win = options.win ?? globalThis.window, doc = options.doc ?? globalThis.document;
  const mountActions = options.actions ?? ((el, formats) => mountOutputActions(el, { label: S.exportName, formats, exports: [], embed }));
  let draft = blankDraft(), editingCustomer = null, lastFocus = null;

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
    else draft.customerIds = [...draft.customerIds, session.addCustomer(text)];
    custIn.value = "";
    paintBuilder(); render();
  } });
  const custCancel = h("button", { class: "ui-btn", type: "button", text: S.cancel, hidden: true, onclick: () => { editingCustomer = null; custIn.value = ""; paintBuilder(); } });
  const custList = h("ul", { class: "rq-custs", "data-role": "customer-list" });
  const custBox = h("section", { "data-role": "customers" }, h("h3", { text: S.customersHead }), h("p", { class: "ui-note", text: S.customerHelp }),
    field(S.customerLabel, custIn), h("div", { class: "rq-row" }, custBtn, custCancel), custList);

  // ---- builder: linked CRs, insertable parts in one sentence, checker, approval, more
  const forBox = h("div", { class: "rq-for", role: "group", "aria-label": S.forCustomers, "data-role": "for" });
  const insertBar = h("div", { class: "rq-insert", role: "toolbar", "aria-label": S.insertHead, "data-role": "insert" },
    h("b", { text: S.insertHead }),
    h("button", { class: "ui-btn", type: "button", "data-insert": "text", text: S.textPart, onclick: () => insert("text") }),
    ...KINDS.map((k) => h("button", { class: "ui-btn", type: "button", "data-insert": k, text: PART[k], onclick: () => insert(k) })));
  const partsBox = h("div", { class: "rq-parts", "data-role": "parts" });
  const sentence = h("p", { class: "rq-sentence", "data-role": "sentence", "aria-live": "polite" });
  const checker = h("section", { "data-role": "checker", "aria-live": "polite" });
  const verifyIn = h("input", { class: "ui-input", type: "text", "data-role": "verify", oninput: (e) => { draft.verification = e.target.value; } });
  const typeIn = h("input", { class: "ui-input", type: "text", "data-role": "type", oninput: (e) => { draft.type = e.target.value; } });
  const more = h("details", { class: "rq-more", "data-role": "more" }, h("summary", { text: S.more }), h("div", { class: "rq-slots" }, field(S.verifyLabel, verifyIn), field(S.typeLabel, typeIn)));
  const byIn = h("input", { class: "ui-input", type: "text", "data-role": "approver", oninput: (e) => { draft.by = e.target.value; } });
  const dateIn = h("input", { class: "ui-input", type: "text", "data-role": "approval-date", oninput: (e) => { draft.date = e.target.value; } });
  const approval = h("section", { "data-role": "approval" }, h("h3", { text: S.approvalHead }), h("div", { class: "rq-slots" }, field(S.approvedBy, byIn), field(S.approvedOn, dateIn)));
  const addBtn = h("button", { class: "ui-btn is-primary", type: "button", "data-role": "add", onclick: () => commit() });
  const cancelBtn = h("button", { class: "ui-btn", type: "button", text: S.cancelEdit, hidden: true, onclick: () => { draft = blankDraft(draft.customerIds); paintBuilder(); } });
  const builder = h("section", { "data-role": "builder" }, h("h3", { text: S.builderHead }),
    h("div", {}, h("b", { text: S.forCustomers }), forBox), insertBar, partsBox,
    h("div", {}, h("b", { text: S.sentencePreview }), sentence), checker, approval, more, h("div", { class: "rq-row" }, addBtn, cancelBtn));

  // ---- list
  const listHost = h("div", { class: "rq-scroll", role: "region", "aria-label": S.listHead, tabindex: 0, "data-role": "list" });
  const listBox = h("section", {}, h("h3", { text: S.listHead }), listHost);
  work.append(builder, listBox);
  inputs.append(field(S.docTitle, titleIn), custBox, fileInput);

  // ---- builder logic
  const statement = () => statementOf(draft.parts);
  const ctxOf = () => ({ crCount: draft.customerIds.length });
  function insert(kind) {
    const at = lastFocus == null ? draft.parts.length : Math.min(lastFocus + 1, draft.parts.length);
    const part = kind === "opener" && draft.parts.some((p) => p.kind === "opener") ? newPart("text") : newPart(kind, kind === "opener" ? { id: "shall" } : {});
    draft.parts = [...draft.parts.slice(0, at), part, ...draft.parts.slice(at)];
    lastFocus = at; paintParts(); partsBox.querySelector(`[data-index="${at}"] input, [data-index="${at}"] select`)?.focus?.(); paintLive();
  }
  const setPart = (i, patch) => { draft.parts = draft.parts.map((p, j) => (j === i ? { ...p, ...patch } : p)); paintLive(); };
  const partInput = (i, key, label, value, extra = {}) => h("input", { class: "ui-input rq-pin", type: "text", "aria-label": label, "data-field": key, value, ...extra,
    onfocus: () => { lastFocus = i; }, oninput: (e) => setPart(i, { [key]: e.target.value }) });
  const partSelect = (i, key, label, value, options) => h("select", { class: "ui-select", "aria-label": label, "data-field": key,
    onfocus: () => { lastFocus = i; }, onchange: (e) => setPart(i, { [key]: e.target.value }) },
    ...options.map(([v, t]) => h("option", { value: v, text: t, selected: v === value })));
  function paintParts() {
    partsBox.replaceChildren(...draft.parts.map((p, i) => {
      const name = p.kind === "text" ? S.textPart : PART[p.kind];
      let body;
      if (p.kind === "opener") body = [partSelect(i, "id", PART.opener, p.id, OPENERS.map((o) => [o.id, o.text]))];
      else if (p.kind === "measure") body = [partInput(i, "cmp", PART.cmp, p.cmp, { list: "rq-cmps" }), partInput(i, "value", PART.value, p.value), partInput(i, "unit", PART.unit, p.unit)];
      else if (p.kind === "condition" || p.kind === "time") body = [partInput(i, "lead", PART.lead, p.lead), partInput(i, "text", name, p.text)];
      else body = [partInput(i, "text", name, p.text)];
      return h("span", { class: p.kind === "text" ? "rq-part" : "rq-part rq-chip", "data-kind": p.kind, "data-index": String(i) },
        p.kind === "text" ? null : h("small", { text: name }), ...body,
        h("button", { class: "ui-btn is-quiet", type: "button", "data-role": "part-earlier", "aria-label": `${S.movePartUp}`, text: "\u2190", disabled: i === 0, onclick: () => { draft.parts = moveItem(draft.parts, i, i - 1); paintParts(); paintLive(); } }),
        h("button", { class: "ui-btn is-quiet", type: "button", "data-role": "part-later", "aria-label": `${S.movePartDown}`, text: "\u2192", disabled: i === draft.parts.length - 1, onclick: () => { draft.parts = moveItem(draft.parts, i, i + 1); paintParts(); paintLive(); } }),
        h("button", { class: "ui-btn is-quiet", type: "button", "data-role": "part-remove", "aria-label": `${S.removePart} ${name}`, text: "\u00d7", onclick: () => { draft.parts = draft.parts.filter((_, j) => j !== i); lastFocus = null; paintParts(); paintLive(); } }));
    }), h("datalist", { id: "rq-cmps" }, ...PART.cmps.map((c) => h("option", { value: c }))));
  }
  function paintLive() { sentence.textContent = statement() || S.sentenceEmpty; paintChecker(); }

  function commit() {
    const text = statement().trim();
    if (!text) { say(S.needsStatement, true); return; }
    const approved = draft.by.trim() && draft.date.trim() ? { by: draft.by.trim(), date: draft.date.trim() } : null;
    const patch = { customerIds: draft.customerIds, parts: draft.parts, verification: draft.verification.trim() || undefined, type: draft.type.trim() || undefined, approval: approved };
    if (draft.editingId) { if (!session.editER(draft.editingId, { ...patch, verification: patch.verification ?? "", type: patch.type ?? "" })) { say(S.needsStatement, true); return; } }
    else if (!session.addER(patch)) { say(S.needsStatement, true); return; }
    const warn = approved ? approvalWarnings({ customerIds: draft.customerIds, parts: draft.parts }) : [];
    draft = blankDraft(draft.customerIds);
    paintBuilder();
    if (warn.length) say(fill(S.approvalWarn, { list: warn.join(" ") }));
  }

  function paintFor() {
    const cs = session.doc.customers;
    forBox.replaceChildren(...(cs.length ? cs.map((c) => h("label", { class: "rq-cr" },
      h("input", { type: "checkbox", "data-cr": c.id, checked: draft.customerIds.includes(c.id),
        onchange: (e) => { draft.customerIds = e.target.checked ? [...draft.customerIds, c.id] : draft.customerIds.filter((x) => x !== c.id); paintChecker(); } }),
      h("span", { text: `${c.id}: ${c.text}` }))) : [h("p", { class: "rq-empty", text: S.noCustomersYet })]));
  }
  // Checker: two headed sections. What the site checks (state word and mark, never colour alone; flags with weak-to-strong example),
  // then what only the student can judge.
  function paintChecker() {
    const c = session.check(statement(), ctxOf());
    const site = c.sections.site, you = c.sections.student;
    checker.replaceChildren(
      h("section", { class: "rq-site", "data-role": "checks-site" }, h("h3", { text: S.siteHead }), h("p", { class: "ui-note", text: S.siteNote }),
        c.empty ? h("p", { class: "rq-empty", text: S.emptySentence }) : h("ul", { class: "rq-props" }, ...site.properties.map((p) => h("li", { class: "rq-prop", "data-state": p.state, "data-property": p.id },
          h("b", {}, h("span", { text: p.label }), h("span", { text: `${MARK[p.state]} ${STATE_WORD[p.state]}` })), h("small", { text: p.reason })))),
        c.empty ? null : h("h4", { text: S.flagsHead }),
        c.empty ? null : site.flags.length ? h("ul", { class: "rq-flags" }, ...site.flags.map((f) => h("li", { class: "rq-flag", "data-rule": f.rule }, h("span", { text: f.reason }),
          f.example ? h("q", { text: `${S.weak} ${f.example.weak}` }) : null, f.example ? h("q", { text: `${S.strong} ${f.example.strong}` }) : null))) : h("p", { class: "rq-empty", text: S.noFlags })),
      h("section", { class: "rq-you", "data-role": "checks-you" }, h("h3", { text: S.youHead }), h("p", { class: "ui-note", text: S.youNote }),
        h("ul", { class: "rq-ask" }, ...you.items.map((i) => h("li", { "data-ask": i.id }, h("small", { text: i.ask }))))));
  }
  function paintBuilder() {
    paintFor(); paintParts();
    verifyIn.value = draft.verification; typeIn.value = draft.type; byIn.value = draft.by; dateIn.value = draft.date;
    more.open = !!(draft.verification || draft.type);
    addBtn.textContent = draft.editingId ? S.save : S.add; cancelBtn.hidden = !draft.editingId;
    custBtn.textContent = editingCustomer ? S.saveCustomer : S.addCustomer; custCancel.hidden = !editingCustomer;
    paintLive();
  }

  // ---- list, grouped by customer requirement
  const fixes = (r) => session.check(r.statement, { crCount: crIdsOf(r).length }).properties.filter((p) => p.state === "fix").map((p) => p.label);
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
          h("small", { class: "rq-meta", "data-role": "meta", text: [crIdsOf(r).length > 1 ? `${S.forCustomers}: ${crIdsOf(r).join(", ")}` : "", r.approval ? fill(S.approvedLine, r.approval) : S.notApproved].filter(Boolean).join(" ") }),
          h("span", { class: "rq-row" },
            h("button", { class: "ui-btn", type: "button", text: S.edit, "aria-label": `${S.edit} ${r.id}`, onclick: () => editRequirement(r) }),
            h("button", { class: "ui-btn", type: "button", text: S.del, "aria-label": `${S.del} ${r.id}`, onclick: () => { session.removeER(r.id); if (draft.editingId === r.id) draft = blankDraft(draft.customerIds); paintBuilder(); say(session.message); } }))))) : h("p", { class: "rq-empty", text: S.noERs }));
    }));
  }

  function editRequirement(r) {
    draft = { ...blankDraft(crIdsOf(r)), parts: r.parts?.length ? r.parts.map((p) => ({ ...p })) : partsFromStatement(r.statement), verification: r.verification ?? "", type: r.type ?? "",
      editingId: r.id, by: r.approval?.by ?? "", date: r.approval?.date ?? "" };
    lastFocus = null; paintBuilder(); builder.scrollIntoView?.();
  }
  function paintCustomers() {
    custList.replaceChildren(...session.doc.customers.map((c) => h("li", { "data-customer": c.id },
      h("span", { text: `${c.id}: ${c.text}` }),
      h("span", { class: "rq-row" },
        h("button", { class: "ui-btn", type: "button", text: S.edit, "aria-label": `${S.edit} ${c.id}`, onclick: () => { editingCustomer = c.id; custIn.value = c.text; paintBuilder(); custIn.focus(); } }),
        h("button", { class: "ui-btn", type: "button", text: S.del, "aria-label": `${S.del} ${c.id}`, onclick: () => { session.removeCustomer(c.id); draft.customerIds = draft.customerIds.filter((x) => x !== c.id); paintBuilder(); say(session.message); } })))));
  }
  function paintResults() {
    const rows = session.doc.requirements.map((r) => ({ r, fix: fixes(r) })).filter((x) => x.fix.length);
    if (!rows.length) { results.replaceChildren(h("p", { class: "rq-empty", text: S.summaryOk })); return; }
    results.replaceChildren(...rows.map(({ r, fix }) => h("button", { class: "ui-btn rq-result", type: "button", "data-result": r.id, text: `${r.id} ${S.summaryFix} ${fix.join(", ")}`,
      onclick: () => { editRequirement(r); partsBox.querySelector("input, select")?.focus?.(); if (shell.el.dataset.push === "no") ctl.railClose(false); } })));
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
  paintBuilder(); render();
  // BUG18: opened from another tool as #<ER id> (design/nav.js); a hash that names no requirement is ignored.
  const goHash = () => focusTarget(listHost, targetId(win?.location?.hash));
  goHash(); win?.addEventListener?.("hashchange", goHash);
  return {
    say, strings: S, panes: [...root.querySelectorAll(".fe-pane")],
    storageFailed() { setWarnings(root, [S.storageFailed]); say(S.storageFailed, true); },
    destroy() { win?.removeEventListener?.("hashchange", goHash); unsub(); root.removeEventListener("keydown", onKey); shell.destroy(); root.replaceChildren(); },
  };
}
