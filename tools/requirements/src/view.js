// The DOM view of the Engineering Requirement tool. All logic is in state.js and the core; this builds and updates elements.
// Structure (kind, categories, slots) is rebuilt only when the draft's shape changes, so typing never loses focus.
import { KINDS, CATEGORIES, TRAITS, TRAIT_LABELS, IEEE_HINTS, getKind, getCategory, fieldsFor } from "./core.js";
import { S, KIND_SHORT, KIND_HELP } from "./strings.js";
import { roundFor } from "./flaws.js";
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
const STATE_LABEL = { met: S.met, fix: S.fix, confirm: S.confirm };
const MARK = { met: "✓", fix: "✗", confirm: "?" };

export function createView(root, session) {
  root.replaceChildren();
  root.classList.add("rq");
  let mode = "build", flawIndex = 0, flawPick = null, shapeKey = null, exportsP = null;
  const exportsMod = () => (exportsP ??= loadExports());

  const live = h("p", { class: "visually-hidden", role: "status", "aria-live": "polite" });
  const msg = h("p", { class: "ui-err", role: "status" });
  const say = (text, bad = false) => { live.textContent = text; msg.textContent = text; msg.style.color = bad ? "var(--role-ink)" : ""; };

  // ---- header: title, mode tabs, undo/redo, file actions
  const undoBtn = h("button", { class: "ui-btn", type: "button", text: S.undo, onclick: () => session.undo() });
  const redoBtn = h("button", { class: "ui-btn", type: "button", text: S.redo, onclick: () => session.redo() });
  const tab = (id, label) => h("button", { class: "ui-tab", type: "button", role: "tab", text: label, onclick: () => { mode = id; flawPick = null; paintMode(); } });
  const tabBuild = tab("build", S.modeBuild), tabSpot = tab("spot", S.modeSpot);
  const fileInput = h("input", { type: "file", accept: ".json,application/json", hidden: true, onchange: async (e) => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    try { session.load(await f.text()); say(S.loaded); } catch (err) { say(`${S.loadFailed}: ${err.message}`, true); }
  } });
  const titleIn = h("input", { class: "ui-input", type: "text", value: session.doc.title, onchange: (e) => session.setTitle(e.target.value) });
  const header = h("div", { class: "rq-bar" },
    h("div", { class: "ui-tabs", role: "tablist" }, tabBuild, tabSpot),
    h("div", { class: "rq-row" }, undoBtn, redoBtn,
      h("button", { class: "ui-btn", type: "button", text: S.saveFile, onclick: () => download("requirements.json", session.save(), "application/json") }),
      h("button", { class: "ui-btn", type: "button", text: S.loadFile, onclick: () => fileInput.click() }), fileInput));

  // ---- build area
  const build = h("div", { class: "rq" });
  const kindsBox = h("div", { class: "rq-kinds", role: "group", "aria-label": S.pickKind });
  const catsBox = h("div", { class: "ui-seg", role: "group", "aria-label": S.pickCategory });
  const catsWrap = h("section", {}, h("h3", { text: S.pickCategory }), catsBox);
  const fieldsWrap = h("section", {});
  const stmtArea = h("textarea", { class: "ui-editor", rows: 3, oninput: (e) => session.setStatement(e.target.value) });
  const stmtWrap = h("section", {}, field(S.statementLabel, stmtArea), h("button", { class: "ui-btn is-quiet", type: "button", text: S.resetStatement, onclick: () => session.resetStatement() }));
  const sourceWrap = h("section", {}), verifyWrap = h("section", {});
  const meterBox = h("section", {});
  const meterList = h("ul", { class: "rq-meter", "aria-label": S.metersHead });
  const meterNote = h("p", { class: "ui-note" });
  const meterSummary = h("p", { class: "visually-hidden", role: "status", "aria-live": "polite" });
  meterBox.append(h("h3", { text: S.metersHead }), meterList, meterNote, meterSummary);
  const addBtn = h("button", { class: "ui-btn is-primary", type: "button", onclick: () => { if (!session.commit()) say(S.needsStatement, true); else say(session.message); } });
  const cancelBtn = h("button", { class: "ui-btn", type: "button", text: S.cancel, onclick: () => session.cancel() });
  const formActions = h("div", { class: "rq-row" }, addBtn, cancelBtn);
  build.append(h("section", {}, h("h3", { text: S.pickKind }), kindsBox), catsWrap, fieldsWrap, stmtWrap, sourceWrap, verifyWrap, meterBox, formActions);

  // ---- list
  const listHost = h("div", { class: "rq-scroll", role: "region", "aria-label": S.listHead, tabindex: 0 });
  const listBox = h("section", {}, h("h3", { text: S.listHead }), listHost);
  const exportRow = h("div", { class: "rq-row" });
  listBox.append(exportRow);

  // ---- spot the flaw
  const spot = h("div", { class: "rq" });

  root.append(header, h("div", { class: "rq-row" }, field(S.docTitle, titleIn)), msg, live, build, spot, listBox);

  // ---- painting
  function paintKinds() {
    kindsBox.replaceChildren(...KINDS.map((k) => h("button", { class: "rq-kind", type: "button", "aria-pressed": String(session.draft?.kind === k.id),
      onclick: () => session.startDraft(k.id, []) }, h("b", { text: KIND_SHORT[k.id] }), h("span", { text: KIND_HELP[k.id] }), h("span", { text: k.label }))));
  }

  function paintShape() {
    const d = session.draft;
    paintKinds();
    catsWrap.hidden = !d || !getKind(d.kind).categorised;
    if (!catsWrap.hidden) catsBox.replaceChildren(...CATEGORIES.map((c) => h("button", { class: "ui-btn", type: "button", "aria-pressed": String(d.categories.includes(c.id)), text: c.label,
      onclick: () => session.setCategories(d.categories.includes(c.id) ? d.categories.filter((x) => x !== c.id) : [...d.categories, c.id]) })));
    for (const w of [fieldsWrap, stmtWrap, sourceWrap, verifyWrap, meterBox, formActions]) w.hidden = !d;
    if (!d) { fieldsWrap.replaceChildren(); return; }
    // Slots and the worked example
    const parts = [h("h3", { text: S.fillFields })];
    const fields = fieldsFor(d);
    if (getKind(d.kind).categorised && !d.categories.length) parts.push(h("p", { class: "rq-empty", text: S.noCategory }));
    for (const cid of d.categories) {
      const c = getCategory(cid);
      parts.push(h("div", { class: "rq-anatomy" }, h("b", { text: `${S.anatomy}: ${c.label}` }), h("q", { text: c.example }),
        h("small", { text: `${S.anatomyFields} ${c.fields.map((f) => f.label).join(" / ")}` })));
    }
    parts.push(h("div", { class: "rq-slots" }, ...fields.map((f) => field(f.label, h("input", { class: "ui-input", type: f.type === "date" ? "date" : "text", value: d.fields[f.key] ?? "", "data-key": f.key,
      oninput: (e) => session.setField(f.key, e.target.value) })))));
    fieldsWrap.replaceChildren(...parts);
    // Source
    const parentSel = h("select", { class: "ui-select", onchange: (e) => session.setSource({ parentId: e.target.value }) },
      h("option", { value: "", text: S.parentNone }),
      ...session.doc.requirements.filter((r) => r.id !== session.editingId).map((r) => h("option", { value: r.id, text: `${r.id}: ${r.statement.slice(0, 50)}`, selected: d.source.parentId === r.id })));
    sourceWrap.replaceChildren(h("h3", { text: S.sourceHead }), h("div", { class: "rq-slots" },
      field(S.stakeholder, h("input", { class: "ui-input", type: "text", value: d.source.stakeholder, oninput: (e) => session.setSource({ stakeholder: e.target.value }) })),
      field(S.parent, parentSel)));
    // Verification and notes
    const v = d.verification;
    const vIn = (label, key) => field(label, h("input", { class: "ui-input", type: "text", value: v[key], oninput: (e) => session.setVerification({ [key]: e.target.value }) }));
    verifyWrap.replaceChildren(h("h3", { text: S.verifyHead }), h("div", { class: "rq-slots" }, vIn(S.method, "method"), vIn(S.condition, "condition"), vIn(S.substitute, "substitute"),
      field(S.limit, h("input", { class: "ui-input", type: "number", min: 1, value: session.doc.maxVerifyDays ?? "", onchange: (e) => session.setMaxVerifyDays(e.target.value) }))),
      field(S.notes, h("input", { class: "ui-input", type: "text", value: d.notes, oninput: (e) => session.setNotes(e.target.value) })));
    addBtn.textContent = session.editingId ? S.save : S.add;
    cancelBtn.hidden = !session.editingId;
    meterBox.classList.toggle("rq-customer", d.kind === "customer");
  }

  // Meters and the statement update on every change without rebuilding the slots.
  function paintLive() {
    const d = session.draft;
    if (!d) return;
    const text = session.statement();
    if (document.activeElement !== stmtArea) stmtArea.value = d.statementEdited ? d.statement : text;
    const c = session.checks();
    meterNote.hidden = c.applicable; meterList.hidden = !c.applicable;
    meterNote.textContent = S.customerNote;
    if (!c.applicable) { meterSummary.textContent = ""; return; }
    meterList.replaceChildren(...TRAITS.map((t) => {
      const r = c.traits[t];
      const state = r.ok ? "met" : r.auto ? "fix" : "confirm";
      const hint = IEEE_HINTS[t];
      const ieee = hint?.url ? h("a", { href: hint.url, target: "_blank", rel: "noopener", text: hint.text, "data-leaves": "" }) : h("span", { text: hint?.text ?? "" });
      const confirmBox = t === "traceable" ? null : h("label", { class: "ui-check" },
        h("input", { type: "checkbox", checked: d.traits[t].confirmed, onchange: (e) => session.confirm(t, e.target.checked) }), h("span", { text: S.confirmPrefix + S.confirmText[t] }));
      return h("li", { class: "rq-trait", "data-state": state }, h("b", {}, h("span", { text: TRAIT_LABELS[t] }), h("span", { text: `${MARK[state]} ${STATE_LABEL[state]}` })),
        h("small", { text: r.auto || !confirmBox ? r.reason : "" }), confirmBox, h("small", {}, ieee));
    }));
    meterSummary.textContent = `${TRAITS.filter((t) => c.traits[t].ok).length} of 4 traits met.`;
  }

  async function paintList() {
    const rows = session.rows();
    const strip = (r) => (r.applicable ? h("span", { class: "rq-badge", "data-all": String(r.allMet), text: r.allMet ? `${MARK.met} ${S.allMet}` : `${r.met}/4 ${S.failing} ${r.failing.map((t) => TRAIT_LABELS[t]).join(", ")}` }) : h("span", { class: "rq-empty", text: "n/a" }));
    if (!rows.length) listHost.replaceChildren(h("p", { class: "rq-empty", text: S.empty }));
    else listHost.replaceChildren(h("table", { class: "ui-table rq-table" },
      h("thead", {}, h("tr", {}, ...[S.colId, S.colKind, S.colStatement, S.colTraits, S.colSource, S.colActions].map((x) => h("th", { scope: "col", text: x })))),
      h("tbody", {}, ...rows.map((r) => h("tr", { "data-id": r.id },
        h("th", { scope: "row", text: r.id }), h("td", { text: KIND_SHORT[r.kind] + (r.categories.length ? ` (${r.categories.map((c) => getCategory(c).label).join(", ")})` : "") }),
        h("td", { text: r.statement }), h("td", {}, strip(r)), h("td", { text: r.parentId || r.stakeholder }),
        h("td", { class: "rq-actions" },
          h("button", { class: "ui-btn", type: "button", text: S.edit, "aria-label": `${S.edit} ${r.id}`, onclick: () => { session.edit(r.id); mode = "build"; paintMode(); build.scrollIntoView?.(); } }),
          r.kind === "customer" ? h("button", { class: "ui-btn", type: "button", text: S.refine, "aria-label": `${S.refine} ${r.id}`, onclick: () => { session.refine(r.id); mode = "build"; paintMode(); say(session.message); } }) : null,
          h("button", { class: "ui-btn", type: "button", text: S.del, "aria-label": `${S.del} ${r.id}`, onclick: () => { session.remove(r.id); say(session.message); } })))))));
  }

  // Export buttons go through the shared output actions (Copy as LaTeX/Markdown); CSV is a plain download. ER4's exports.js is loaded lazily.
  let actionsMounted = false;
  function mountExports() {
    if (actionsMounted) return; actionsMounted = true;
    const doc = () => session.doc;
    const via = (name) => async () => { const x = await exportsMod(); return x[name](doc()); };
    mountOutputActions(listHost, { label: "Requirements", formats: { latex: via("toLatex"), markdown: via("toMarkdown") } });
    exportRow.append(h("button", { class: "ui-btn", type: "button", text: S.exportCsv, onclick: async () => {
      try { download("requirements.csv", (await exportsMod()).toCsv(doc()), "text/csv"); } catch { say(S.exportNotReady, true); }
    } }));
  }

  function paintSpot() {
    const { pair, options, flawedIndex } = roundFor(flawIndex);
    const done = flawPick !== null;
    spot.replaceChildren(h("p", { class: "ui-note", text: S.spotIntro }),
      h("div", { class: "rq-pair" }, ...options.map((t, i) => h("div", { class: "ui-panel" }, h("div", { class: "ui-panel-body" }, h("p", { text: t }),
        h("button", { class: "ui-btn", type: "button", disabled: done, text: S.spotPick, onclick: () => { flawPick = i; paintSpot(); } }),
        done && i === flawedIndex ? h("b", { text: `✗ ${flawPick === flawedIndex ? S.spotRight : S.spotWrong}` }) : null)))),
      done ? h("div", { class: "ui-note", role: "status" }, h("p", { text: `${TRAIT_LABELS[pair.trait]}: ${pair.why}` }), h("p", { text: `${S.spotBetter} ${pair.good}` }), h("p", { text: `${S.spotFrom} ${pair.source}` }),
        h("button", { class: "ui-btn is-primary", type: "button", text: S.spotNext, onclick: () => { flawIndex++; flawPick = null; paintSpot(); } })) : null);
    if (done) live.textContent = flawPick === flawedIndex ? S.spotRight : S.spotWrong;
  }

  function paintMode() {
    tabBuild.setAttribute("aria-selected", String(mode === "build")); tabSpot.setAttribute("aria-selected", String(mode === "spot"));
    build.hidden = mode !== "build"; spot.hidden = mode !== "spot";
    if (mode === "spot") paintSpot(); else { shapeKey = null; render(); }
  }

  function render() {
    undoBtn.disabled = !session.canUndo; redoBtn.disabled = !session.canRedo;
    const d = session.draft;
    const key = d ? `${d.kind}|${d.categories.join(",")}|${session.editingId}|${session.doc.requirements.length}` : "none";
    if (key !== shapeKey) { shapeKey = key; paintShape(); }
    paintLive();
    paintList();
    if (document.activeElement !== titleIn) titleIn.value = session.doc.title;
    mountExports();
  }

  const unsub = session.subscribe(() => { render(); if (session.message) say(session.message); });
  const onKey = (e) => {
    if (!(e.ctrlKey || e.metaKey) || /^(input|textarea|select)$/i.test(e.target.tagName)) return;
    if (e.key === "z" && !e.shiftKey) { e.preventDefault(); session.undo(); } else if (e.key === "y" || (e.key === "z" && e.shiftKey)) { e.preventDefault(); session.redo(); }
  };
  root.addEventListener("keydown", onKey);
  paintMode();
  return { say, strings: S, destroy() { unsub(); root.removeEventListener("keydown", onKey); root.replaceChildren(); } };
}
