// The DOM view of the Engineering Requirement tool (ER6.5). One page, no modes. All logic is in state.js, check.js and model.js.
// The builder (draft) lives here; the session holds only committed documents, so every Add or Save is one Undo step.
// Static controls are built once, so typing never loses focus; the checker, groups and list are repainted.
import { OPENERS } from "./model.js";
import { S } from "./strings.js";
import { loadExports } from "./exports-loader.js";
import { mountOutputActions } from "../../shared/src/output-actions.js";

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

// options.actions(listEl, formats): mounts the copy/export actions (default: the shared output actions); tests pass a stub.
export function createView(root, session, options = {}) {
  root.replaceChildren();
  root.classList.add("rq");
  const mountActions = options.actions ?? ((el, formats) => mountOutputActions(el, { label: "Requirements", formats, exports: [] }));
  let draft = blankDraft(), editingCustomer = null;

  const live = h("p", { class: "visually-hidden", role: "status", "aria-live": "polite" });
  const msg = h("p", { class: "ui-err", role: "status" });
  const say = (text, bad = false) => { live.textContent = text; msg.textContent = text; msg.style.color = bad ? "var(--role-ink)" : ""; };

  // ---- header
  const undoBtn = h("button", { class: "ui-btn", type: "button", text: S.undo, onclick: () => session.undo() });
  const redoBtn = h("button", { class: "ui-btn", type: "button", text: S.redo, onclick: () => session.redo() });
  const fileInput = h("input", { type: "file", accept: ".json,application/json", hidden: true, onchange: async (e) => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    try { session.load(await f.text()); say(S.loaded); } catch (err) { say(`${S.loadFailed}: ${err.message}`, true); }
  } });
  const titleIn = h("input", { class: "ui-input", type: "text", value: session.doc.title, onchange: (e) => session.setTitle(e.target.value) });
  const header = h("div", { class: "rq-bar" }, field(S.docTitle, titleIn),
    h("div", { class: "rq-row" }, undoBtn, redoBtn,
      h("button", { class: "ui-btn", type: "button", text: S.saveFile, onclick: () => download("requirements.json", session.save(), "application/json") }),
      h("button", { class: "ui-btn", type: "button", text: S.loadFile, onclick: () => fileInput.click() }), fileInput));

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
  const custBox = h("section", { "data-role": "customers" }, h("h3", { text: S.customersHead }), h("p", { class: "ui-note", text: S.customerHelp }),
    h("div", { class: "rq-row" }, field(S.customerLabel, custIn), custBtn, custCancel));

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
  root.append(header, msg, live, custBox, builder, listBox);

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
  const marks = (r) => { const fix = session.check(r.statement).properties.filter((p) => p.state === "fix").map((p) => p.label); return fix.length ? `${MARK.fix} ${S.summaryFix} ${fix.join(", ")}` : `${MARK.ok} ${S.summaryOk}`; };
  function paintList() {
    const groups = session.groups();
    if (!groups.length) { listHost.replaceChildren(h("p", { class: "rq-empty", text: S.empty })); return; }
    listHost.replaceChildren(...groups.map((g) => {
      const c = g.customer;
      return h("section", { class: "rq-group", "data-group": c ? c.id : "none" },
        h("header", {}, h("h4", { text: c ? `${c.id}: ${c.text}` : S.ungrouped }),
          c ? h("div", { class: "rq-row" },
            h("button", { class: "ui-btn", type: "button", text: S.edit, "aria-label": `${S.edit} ${c.id}`, onclick: () => { editingCustomer = c.id; custIn.value = c.text; paintBuilder(); } }),
            h("button", { class: "ui-btn", type: "button", text: S.del, "aria-label": `${S.del} ${c.id}`, onclick: () => { session.removeCustomer(c.id); if (draft.customerId === c.id) draft.customerId = null; paintBuilder(); say(session.message); } })) : null),
        g.ers.length ? h("ul", { class: "rq-ers" }, ...g.ers.map((r) => h("li", { class: "rq-er", "data-id": r.id },
          h("b", { text: r.id }), h("span", { text: r.statement }), h("span", { class: "rq-sum", text: marks(r) }),
          h("span", { class: "rq-row" },
            h("button", { class: "ui-btn", type: "button", text: S.edit, "aria-label": `${S.edit} ${r.id}`, onclick: () => { draft = { ...blankDraft(r.customerId), opener: r.opener ?? "shall", statement: r.statement, edited: true, verification: r.verification ?? "", type: r.type ?? "", editingId: r.id }; paintBuilder(); builder.scrollIntoView?.(); } }),
            h("button", { class: "ui-btn", type: "button", text: S.del, "aria-label": `${S.del} ${r.id}`, onclick: () => { session.removeER(r.id); if (draft.editingId === r.id) draft = blankDraft(draft.customerId); paintBuilder(); say(session.message); } }))))) : h("p", { class: "rq-empty", text: S.noERs }));
    }));
  }

  let actionsMounted = false;
  function mountExports() {
    if (actionsMounted) return; actionsMounted = true;
    const via = (name) => async () => (await loadExports())[name](session.doc);
    mountActions(listHost, { latex: via("toLatex"), markdown: via("toMarkdown") });
  }

  function render() {
    undoBtn.disabled = !session.canUndo; redoBtn.disabled = !session.canRedo;
    paintFor(); paintList();
    if (document.activeElement !== titleIn) titleIn.value = session.doc.title;
    mountExports();
  }

  const unsub = session.subscribe(() => { render(); if (session.message) say(session.message); });
  const onKey = (e) => {
    if (!(e.ctrlKey || e.metaKey) || /^(input|textarea|select)$/i.test(e.target.tagName)) return;
    if (e.key === "z" && !e.shiftKey) { e.preventDefault(); session.undo(); } else if (e.key === "y" || (e.key === "z" && e.shiftKey)) { e.preventDefault(); session.redo(); }
  };
  root.addEventListener("keydown", onKey);
  syncSentence(); paintBuilder(); render();
  return { say, strings: S, destroy() { unsub(); root.removeEventListener("keydown", onKey); root.replaceChildren(); } };
}
