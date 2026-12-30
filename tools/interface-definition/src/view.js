// The DOM view of the Interface Definition tool (PLAN1 step 5): the shared form chrome (formSpec) like the Engineering Requirement
// page. One card per interface: ends, type, ERs, then its properties, each with value, why and how. All rules are in the session
// (state.js) and tools/shared/src/design/. A text edit keeps the cards as they are; only names and flags are repainted.
// IFSTYLE: the look is the shared form page (tools/shared/form-card.css): card panels, section headings with a hint line,
// chip panels for the starting directions and suggested properties, primary add buttons, muted empty lines.
import { STRINGS as S } from "./strings.js";
import { fill } from "./fill.js";
import { focusTarget, targetId, toolHref } from "../../shared/src/design/nav.js";
import { TYPES, typeInfo } from "./types.js";
import { createShell } from "../../shared/src/editor/shell/index.js";
import { formSpec, setWarnings, FORM_VIEW } from "../../shared/src/editor/shell/form.js";
import { normalizeRail } from "../../shared/src/editor/shell/rail.js";
import { createUiSelect } from "../../shared/src/editor/ui-select.js";
import { OUTSIDE, SYSTEM, readDiagram, readRequirements } from "../../shared/src/design/index.js";
import { BUTTON } from "../../shared/src/editor/shell/html.js";
import { dataProvider } from "./export-provider.js";
import { iconSvg } from "../../shared/src/icons.js";
import { createChecker, MARK } from "../../shared/src/editor/checker.js";
import { interfaceRows, ROW_OF } from "./checks.js";
import { boundary, interfaceFlags } from "../../shared/src/design/interface.js";

let page = null;   // the document the view builds in (set by createView)
const h = (tag, props = {}, ...kids) => {
  const el = page.createElement(tag);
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
import { floatField } from "../../shared/src/editor/float-field.js";
let uid = 0;
const field = (label, control) => { control.querySelector?.("button")?.setAttribute("aria-label", label); return floatField(h, label, control, { id: `if-${++uid}` }); };
const FLAG_TEXT = {
  "missing-end": S.flagMissingEnd, "unknown-block": S.flagUnknownBlock, "orphan-interface": S.flagOrphanInterface, "unknown-er": S.flagUnknownEr,
  "few-properties": S.flagFewProperties, "no-value": S.flagNoValue, "no-why": S.flagNoWhy, "unknown-why": S.flagUnknownWhy, "no-how": S.flagNoHow, "no-arrow": S.flagNoArrow,
};
const arrow = () => { const a = h("span", { class: "if-arrow", "data-role": "arrow", "aria-hidden": "true" }); a.innerHTML = iconSvg("chevron"); return a; };
const flagText = (f) => fill(FLAG_TEXT[f.code] ?? "{id}", { id: f.id });
const download = (name, text, mime) => {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = h("a", { href: url, download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const UNITS = ["V", "mV", "A", "mA", "uA", "W", "mW", "Hz", "kHz", "MHz", "baud", "bps", "s", "ms", "us", "ns", "dBm", "dB", "degC", "N", "RPM", "mm", "%"];
const splitUnit = (v) => { const t = String(v ?? "").trim(), u = [...UNITS].sort((a, b) => b.length - a.length).find((x) => t.length > x.length && t.endsWith(x) && /[\d.]\s*$/.test(t.slice(0, -x.length))); return u ? [t.slice(0, -u.length).trim(), u] : [t, ""]; };
const suggestions = (code) => { const t = typeInfo(code); return t ? [...t.common, ...t.possible].map((x) => x.name) : []; };
const csv = (text) => text.split(",").map((x) => x.trim()).filter(Boolean);

const blankDraft = (init = {}) => ({ editingId: null, from: null, to: null, fromLabel: "", toLabel: "", type: "", erText: "", props: [], ...init });
const filled = (p) => !!(p.why?.kind || p.why?.ref || p.why?.text || p.how?.kinds?.length || p.how?.text);

// options: win, doc (tests pass a stand-in); embed (disconnected); embedded (in a host's box); railStore { read(), write(text) }.
// IF5: the builder (draft) lives here; the session holds only committed documents, so every Add or Save is one Undo step.
export function createView(root, session, options = {}) {
  const { embed = false, embedded = false, railStore } = options;
  const doc = options.doc ?? root.ownerDocument ?? globalThis.document, win = options.win ?? doc?.defaultView ?? globalThis.window;
  page = doc;
  const spec = formSpec({
    label: S.title, exportable: true,
    main: '<div class="if ui-form"></div>', results: '<div class="if-pane-body ui-form-pane if-results"></div>',
    cells: [{ cls: "if-count" }],
  });
  spec.panes = spec.panes.filter((p) => p.title !== "Inputs");   // IF5: the Add bar is in the work area
  const shell = createShell(root, spec, { embed, win, doc });
  if (embedded) shell.el.setAttribute("data-embedded", "");
  const ck = createChecker({ doc, strings: { checkerHead: S.checkerHead, flagsHead: S.flagsHead, fixHead: S.fixHead, states: { problem: S.stateProblem, ok: S.stateOk, fix: S.stateFix, hint: S.stateHint, ask: S.stateAsk }, noFlags: S.noFlags, nothingToFix: S.nothingToFix, showExample: S.showExample, weak: S.weak, strong: S.strong } });
  const work = root.querySelector(".if"), results = root.querySelector(".if-results");
  const say = (text, bad = false) => { shell.statusEl.textContent = text; shell.statusEl.toggleAttribute("data-error", bad); };
  let draft = blankDraft();

  // ---- what is known of the other tools (empty when severed)
  const known = () => {
    const req = readRequirements(session.context.requirements), bd = readDiagram(session.context.diagram);
    return { ers: req?.ers ?? null, blocks: bd?.blocks ?? null };
  };
  const endOptions = (value) => {
    const blocks = known().blocks, opts = [["", S.unset], [OUTSIDE, S.outside], [SYSTEM, S.system], ...(blocks ?? []).map((b) => [b.id, `${b.id}: ${b.name}`])];
    if (blocks && !blocks.length) opts.push(["__none", S.noBlocks, true]);   // IF5 open point: disabled, not hidden
    if (value && !opts.some(([v]) => v === value)) opts.push([value, value]);
    return opts;
  };
  const endWord = (v) => (v == null || v === "" ? S.unset : v === OUTSIDE ? S.outside : v === SYSTEM ? S.systemShort : (known().blocks ?? []).find((b) => b.id === v)?.name ?? v);
  const select = (opts, value, role, onchange) => {
    const el = createUiSelect(page, { options: opts, value: value ?? "", role });
    el.addEventListener("change", (e) => onchange(e.target.value));
    return el;
  };

  // ---- Add bar (IF5 2.1): each button starts a draft; nothing is saved until Add. IFSTYLE: a chip panel at the top of the builder card.
  const start = (init) => { draft = blankDraft(init); paintBuilder(); builder.scrollIntoView?.(); };
  const adder = (role, text, init) => h("button", { class: "ui-btn", type: "button", "data-role": role, text, onclick: () => start(init) });
  const addBar = h("div", { class: "if-insert ui-chips", role: "toolbar", "aria-label": S.addHead, "data-role": "add-bar" }, h("span", { class: "ui-chips-head", text: S.addHead }),
    adder("add-in", S.addIn, { from: OUTSIDE, to: SYSTEM }), adder("add-out", S.addOut, { from: SYSTEM, to: OUTSIDE }), adder("add-internal", S.addInternal, { from: SYSTEM, to: SYSTEM }));

  // ---- builder (IF5 2.2): title, ends, type, ERs, properties, actions, footer
  const addHelp = h("p", { class: "ui-note", "data-role": "add-help", text: S.addHelp });
  const builderTitle = h("h3", { "data-role": "builder-title" });
  const builderBody = h("div", { class: "if-builder-body", "data-role": "builder-body" });
  const addBtn = h("button", { class: "ui-btn is-primary", type: "button", "data-role": "commit", onclick: () => commit() });
  const cancelBtn = h("button", { class: "ui-btn", type: "button", "data-role": "cancel", text: S.cancel, hidden: true, onclick: () => { draft = blankDraft(); paintBuilder(); } });
  const builder = h("section", { class: "if-builder ui-form-card", "data-role": "builder" }, builderTitle, addHelp, addBar, builderBody, h("div", { class: "if-row" }, addBtn, cancelBtn));
  const listHost = h("div", { class: "if-scroll", role: "region", "aria-label": S.listHead, tabindex: 0, "data-role": "list" });
  const listBox = h("section", { class: "if-list ui-form-card" }, h("h3", { text: S.listHead }), listHost);
  const legacyBox = h("div", { "data-role": "legacy-box" });
  work.append(legacyBox, builder, listBox);

  const live = () => paintResults();
  function paintBuilder() {
    const d = draft, k = known(), types = [["", S.typePick], ...TYPES.map((t) => [t.code, t.name])];
    const outsideLabel = (side) => d[side] === OUTSIDE && field(S.outsideLabel, h("input", { class: "ui-input", type: "text", "data-role": `${side}-label`, value: d[`${side}Label`] ?? "", oninput: (e) => { d[`${side}Label`] = e.target.value; live(); } }));
    const erIn = h("input", { class: "ui-input", type: "text", "data-role": "er-ids", value: d.erText, list: k.ers ? "if-ers" : null, "aria-description": S.ersHelp, oninput: (e) => { d.erText = e.target.value; paintErLinks(); live(); } });
    const erLinks = h("ul", { class: "if-er-links", "data-role": "er-links" });
    function paintErLinks() { erLinks.replaceChildren(...(embed ? [] : csv(d.erText).map((id) => h("li", {}, h("a", { "data-role": "er-link", "data-er": id, href: toolHref("requirements", id, { workbench: embedded }), target: "_blank", rel: "noopener", text: fill(S.openRequirement, { id }) }))))); }
    paintErLinks();
    const names = suggestions(d.type);
    builderTitle.textContent = d.editingId ? fill(S.builderEditing, { id: d.editingId }) : S.builderHead;
    builderBody.replaceChildren(...[
      h("section", { "data-role": "ends-section" }, h("h3", { text: S.endsHead }), h("p", { class: "ui-note", text: S.endsHelp }),
      boundary(d) && h("p", { class: "ui-note", "data-role": "boundary", text: boundary(d) === "in" ? S.boundaryIn : S.boundaryOut }),
      h("div", { class: "if-ends", "data-role": "ends" },
        field(S.from, select(endOptions(d.from), d.from ?? "", "from", (v) => { d.from = v || null; paintBuilder(); live(); })), arrow(),
        field(S.to, select(endOptions(d.to), d.to ?? "", "to", (v) => { d.to = v || null; paintBuilder(); live(); })),
        outsideLabel("from"), outsideLabel("to"))),
      h("section", { "data-role": "type-section" }, h("h3", { text: S.typeHead }), h("p", { class: "ui-note", text: S.typeHelp }),
      h("div", { class: "if-row", "data-role": "meta" },
        field(S.type, select(types, d.type, "type", (v) => {
          const fresh = v && !d.type && !d.props.length && typeInfo(v);
          d.type = v;
          for (const c of fresh ? fresh.common : []) d.props.push({ name: c.name, value: "", why: null, how: null });
          paintBuilder(); live();
        })),
        field(S.ers, erIn)),
      erLinks,
      k.ers && k.ers.length > 0 && h("ul", { class: "if-hints", "data-role": "er-hints" }, ...k.ers.map((e) => h("li", {}, h("b", { text: e.id }), h("span", { text: ` ${e.statement}` }))))),
      k.ers && h("datalist", { id: "if-ers", "data-role": "er-list" }, ...k.ers.map((e) => h("option", { value: e.id, text: e.statement }))),
      names.length > 0 && h("datalist", { id: "if-sug", "data-role": "prop-suggest" }, ...names.map((v) => h("option", { value: v }))),
      (k.ers || k.blocks) && h("datalist", { id: "if-refs" }, ...[...(k.ers ?? []).map((e) => e.id), ...(k.blocks ?? []).map((b) => b.id)].map((v) => h("option", { value: v }))),
      h("section", { "data-role": "props-section" }, h("h3", { "data-role": "prop-head", text: fill(S.propertiesHead, { n: d.props.length }) }), h("p", { class: "ui-note", text: S.propertiesHelp }),
      d.props.length ? h("ul", { class: "if-props" }, ...d.props.map((p, n) => propertyRow(p, n, names.length > 0))) : h("p", { class: "ui-form-empty", "data-role": "props-empty", text: S.noProperties }),
      names.length > 0 && h("div", { class: "ui-chips", role: "toolbar", "aria-label": S.suggestHead, "data-role": "prop-hints" }, h("span", { class: "ui-chips-head", text: S.suggestHead }),
        ...names.filter((v) => !d.props.some((p) => p.name === v)).map((v) => h("button", { class: "ui-btn", type: "button", "data-role": "prop-hint", text: v, onclick: () => { d.props.push({ name: v, value: "", why: null, how: null }); paintBuilder(); } }))),
      h("div", { class: "if-row" },
        h("button", { class: "ui-btn", type: "button", "data-role": "prop-add", text: S.addProperty, onclick: () => { d.props.push({ name: "", value: "", why: null, how: null }); paintBuilder(); live(); } }),
        h("button", { class: "ui-btn", type: "button", "data-role": "prop-suggested", text: S.fillCommon, onclick: () => {
          const have = new Set(d.props.map((x) => x.name));
          for (const n of suggestions(d.type)) if (!have.has(n)) d.props.push({ name: n, value: "", why: null, how: null });
          paintBuilder(); live();
        } }),
        d.editingId && h("button", { class: "ui-btn is-quiet", type: "button", "data-role": "interface-remove", text: S.remove, onclick: () => remove(d.editingId) })))].filter(Boolean));
    addBtn.textContent = d.editingId ? S.saveInterface : S.add; cancelBtn.hidden = !d.editingId; addBar.hidden = addHelp.hidden = !!d.editingId;
    live();
  }

  // IF5 2.3: line 1 name, value, unit, Remove; line 2 the Why and How disclosure (closed unless filled)
  function propertyRow(p, n, hasSug) {
    const why = p.why ?? { kind: "", ref: "", text: "" }, how = p.how ?? { kinds: [], text: "" };
    const setWhy = (patch) => { p.why = { ...(p.why ?? { kind: "er", ref: "", text: "" }), ...patch }; live(); };
    const setHow = (patch) => { p.how = { ...(p.how ?? { kinds: [], text: "" }), ...patch }; live(); };
    const k = known(), kinds = () => p.how?.kinds ?? [];
    const hows = [["calculation", S.howCalculation], ["simulation", S.howSimulation], ["datasheet", S.howDatasheet]];
    const whyOpts = [["", S.unset], ["er", S.whyEr], ["block", S.whyBlock], ["components", S.whyComponents]];
    const unit = splitUnit(p.value)[1];
    return h("li", { class: "if-prop", "data-role": "property", "data-n": String(n) },
      h("div", { class: "if-row" },
        field(S.propName, h("input", { class: "ui-input", type: "text", "data-role": "prop-name", value: p.name, list: hasSug ? "if-sug" : null, oninput: (e) => { p.name = e.target.value; live(); } })),
        field(S.propValue, h("input", { class: "ui-input", type: "text", "data-role": "prop-value", value: p.value, oninput: (e) => { p.value = e.target.value; live(); } })),
        field(S.propUnit, select([["", S.unitNone], ...UNITS.map((u) => [u, u])], unit, "prop-unit", (u) => { p.value = splitUnit(p.value)[0] + u; paintBuilder(); })),
        h("button", { class: "ui-btn is-quiet", type: "button", "data-role": "prop-remove", text: S.removeProperty, onclick: () => { draft.props.splice(n, 1); paintBuilder(); } })),
      h("details", { class: "if-more ui-form-more", "data-role": "more", open: filled(p) }, h("summary", { text: S.whyHowToggle }),
        h("div", { class: "if-row if-why" }, h("b", { class: "if-legend ui-form-label", text: S.whyHead }),
          field(S.whyKind, select(whyOpts, why.kind, "why-kind", (v) => { if (v) setWhy({ kind: v }); else { p.why = null; live(); } })),
          field(S.whyRef, h("input", { class: "ui-input", type: "text", "data-role": "why-ref", value: why.ref ?? "", list: k.ers || k.blocks ? "if-refs" : null, oninput: (e) => setWhy({ ref: e.target.value }) })),
          field(S.whyText, h("input", { class: "ui-input", type: "text", "data-role": "why-text", value: why.text ?? "", oninput: (e) => setWhy({ text: e.target.value }) }))),
        h("div", { class: "if-row if-how" }, h("b", { class: "if-legend ui-form-label", text: S.howHead }),
          ...hows.map(([kind, label]) => h("label", { class: "ui-check" }, h("input", { type: "checkbox", "data-role": `how-${kind}`, checked: how.kinds.includes(kind),
            onchange: (e) => setHow({ kinds: e.target.checked ? [...new Set([...kinds(), kind])] : kinds().filter((x) => x !== kind) }) }), h("span", { text: label }))),
          field(S.howText, h("input", { class: "ui-input", type: "text", "data-role": "how-text", value: how.text ?? "", oninput: (e) => setHow({ text: e.target.value }) })))));
  }

  // ---- commit and edit
  const fieldsOf = () => ({ from: draft.from, to: draft.to, fromLabel: draft.from === OUTSIDE ? draft.fromLabel : "", toLabel: draft.to === OUTSIDE ? draft.toLabel : "", type: draft.type, erIds: csv(draft.erText),
    properties: draft.props.map((p) => ({ id: p.id, name: p.name, value: p.value, why: p.why, how: p.how })) });
  function commit() { session.commitInterface(draft.editingId, fieldsOf()); draft = blankDraft(); paintBuilder(); if (session.message) say(session.message); }
  function edit(i) {
    draft = blankDraft({ editingId: i.id, from: i.from, to: i.to, fromLabel: i.fromLabel ?? "", toLabel: i.toLabel ?? "", type: i.type, erText: i.erIds.join(", "),
      props: i.properties.map((p) => ({ id: p.id, name: p.name, value: p.value, why: p.why ? { ...p.why } : null, how: p.how ? { ...p.how, kinds: [...p.how.kinds] } : null })) });
    paintBuilder(); builder.scrollIntoView?.();
  }
  function remove(id) { if (draft.editingId === id) draft = blankDraft(); session.removeInterface(id); paintBuilder(); }

  // ---- checker: live from the draft (saved interfaces plus the draft), so Results never lags the builder
  const draftOn = () => !!(draft.editingId || draft.from || draft.to || draft.type || draft.erText || draft.props.length);
  const ctx = () => ({ requirements: session.context.requirements, diagram: session.context.diagram });
  function checked() {
    if (!draftOn()) return { set: session.doc, all: session.flags() };
    const id = draft.editingId ?? `I${Math.max(0, session.doc.seq ?? 0, ...session.doc.interfaces.map((i) => parseInt(i.id.slice(1), 10) || 0)) + 1}`, f = fieldsOf();
    const row = { id, type: f.type, from: f.from, to: f.to, ...(f.fromLabel ? { fromLabel: f.fromLabel } : {}), ...(f.toLabel ? { toLabel: f.toLabel } : {}), erIds: f.erIds, pseq: f.properties.length,
      properties: f.properties.map((p, n) => ({ id: p.id ?? `P${n + 1}`, name: p.name, value: p.value, why: p.why, how: p.how, checks: {} })) };
    const list = draft.editingId ? session.doc.interfaces.map((i) => (i.id === id ? row : i)) : [...session.doc.interfaces, row];
    const set = { ...session.doc, interfaces: list };
    return { set, all: interfaceFlags(set, ctx()) };
  }
  function paintResults() {
    const { set, all } = checked();
    setWarnings(root, all.map(flagText));
    const saved = session.flags(), ids = [...new Set(saved.map((f) => f.interfaceId))];
    const draftId = draftOn() ? (draft.editingId ?? set.interfaces[set.interfaces.length - 1].id) : null, nd = draftId ? all.filter((f) => f.interfaceId === draftId).length : 0;
    const fixes = ids.filter((id) => id !== draftId).map((id) => ({ id, text: fill(S.jumpTo, { id, n: saved.filter((f) => f.interfaceId === id).length }), jump: () => { const i = session.doc.interfaces.find((x) => x.id === id); if (i) edit(i); } }));
    if (nd) fixes.push({ id: draftId, text: fill(S.jumpDraft, { id: draftId, n: nd }), jump: () => builder.scrollIntoView?.() });
    ck.paint({
      rows: interfaceRows(set.interfaces, all),
      flags: all.map((f, n) => ({ id: `${f.interfaceId}-${f.code}-${n}`, property: ROW_OF[f.code], label: S.rows[ROW_OF[f.code]]?.label, text: flagText(f) })),
      fixes,
    });
  }

  // ---- list (IF5 2.4): grouped by ends; each row has one mark and word, Edit and Delete
  function paintList() {
    const list = session.doc.interfaces, all = session.flags();
    if (!list.length) { listHost.replaceChildren(h("p", { class: "if-empty ui-form-empty", text: S.empty })); return; }
    const groups = new Map();
    for (const i of list) {
      const key = i.from || i.to ? `${endWord(i.from)} \u2192 ${endWord(i.to)}` : S.ungrouped;
      groups.set(key, [...(groups.get(key) ?? []), i]);
    }
    listHost.replaceChildren(...[...groups].map(([name, items]) => h("section", { class: "if-group", "data-group": name },
      h("header", {}, h("h4", { text: name })),
      h("ul", { class: "if-ifs" }, ...items.map((i) => {
        const n = all.filter((f) => f.interfaceId === i.id).length;
        return h("li", { class: "if-if", "data-id": i.id, "data-role": "card" },
          h("b", { text: i.id }), h("span", { "data-role": "card-name", text: `${session.name(i.id)}${i.name ? `: ${i.name}` : ""}` }),
          h("span", { class: "if-sum", "data-role": "card-status", "data-state": n ? "warn" : "ok", text: n ? `${MARK.fix} ${fill(S.summaryFix, { n })}` : `${MARK.ok} ${S.summaryOk}` }),
          h("span", { class: "if-summary", text: fill(S.summaryLine, { from: endWord(i.from), to: endWord(i.to), type: i.type ? typeInfo(i.type)?.name ?? i.type : S.noType, n: i.properties.length }) }),
          i.description && h("small", { class: "if-meta", "data-role": "description", text: i.description }),   // edited in the Block Diagram
          i.signals?.length > 0 && h("small", { class: "if-meta", "data-role": "signals", text: i.signals.map((s) => `${s.name || s.id} [${s.width}] ${endWord(s.direction === "reverse" ? i.to : i.from)} ${s.direction === "both" ? "\u2194" : "\u2192"} ${endWord(s.direction === "reverse" ? i.from : i.to)}`).join("; ") }),
          i.erIds.length > 0 && h("small", { class: "if-meta", "data-role": "meta", text: i.erIds.join(", ") }),
          h("span", { class: "if-row" },
            h("button", { class: "ui-btn", type: "button", "data-role": "edit", text: S.edit, "aria-label": `${S.edit} ${i.id}`, onclick: () => edit(i) }),
            h("button", { class: "ui-btn", type: "button", "data-role": "delete", text: S.del, "aria-label": `${S.del} ${i.id}`, onclick: () => remove(i.id) })));
      })))));
  }
  function paintLegacy() {
    const p = session.pending;
    legacyBox.replaceChildren(...(p ? [h("section", { class: "if-legacy ui-form-card", "data-role": "legacy" }, h("h3", { text: S.legacyHead }), h("p", { class: "ui-note", text: S.legacyHelp }),
      ...p.choices.map((c, n) => h("button", { class: "ui-btn", type: "button", "data-role": "legacy-choice", text: fill(S.legacyChoice, { n: n + 1, props: c.text }), onclick: () => session.chooseLegacy(n) })),
      h("button", { class: "ui-btn is-quiet", type: "button", "data-role": "legacy-none", text: S.legacyNone, onclick: () => session.chooseLegacy(null) }))] : []));
  }

  // ---- paint
  const undoBtn = root.querySelector('[data-cmd="undo"]'), redoBtn = root.querySelector('[data-cmd="redo"]');
  function render() {
    undoBtn.disabled = !session.canUndo; redoBtn.disabled = !session.canRedo;
    paintLegacy(); paintList(); paintResults();
    const n = session.doc.interfaces.length;
    root.querySelector(".if-count").textContent = n === 1 ? S.countOne : fill(S.count, { n });
    if (draft.editingId && !session.doc.interfaces.some((i) => i.id === draft.editingId)) draft = blankDraft();   // undone away
    paintBuilder();
  }
  // ---- Export window (made on first use); options.exportWindow() replaces it in tests
  let xw = null;
  const openExport = options.exportWindow ?? (async () => {
    if (!xw) {
      const { createExportWindow } = await import("../../shared/src/editor/shell/export-window.js");
      xw = createExportWindow({ root: shell.el, buttonClass: BUTTON, status: say, provider: dataProvider({ doc: () => session.doc, download }) });
    }
    xw.open();
  });
  const commands = { undo: () => session.undo(), redo: () => session.redo(), exportWindow: () => openExport(), help: () => shell.keys.toggle() };
  shell.el.addEventListener("click", (e) => { const b = e.target.closest("[data-cmd]"); if (b && !b.disabled) commands[b.dataset.cmd]?.(); });
  let saved = null;
  try { saved = JSON.parse(railStore?.read() ?? null); } catch { /* a bad saved value: the defaults */ }
  const rail = normalizeRail(saved);
  if (!saved) rail.open[FORM_VIEW] = ["results"];   // IF5: Results opens on load, as in the Engineering Requirement page
  shell.mountPanes({ rail, getView: () => FORM_VIEW, sheet: false, save: () => railStore?.write(JSON.stringify(rail)) }).railShow();

  const unsub = session.subscribe(() => { render(); if (session.message) say(session.message); });
  const onKey = (e) => {
    const field = /^(input|textarea|select)$/i.test(e.target.tagName) || !!e.target.closest?.(".ui-select-root"), mod = e.ctrlKey || e.metaKey;
    if (e.target.closest?.("dialog")) return;
    if (mod && e.key === "Enter") { e.preventDefault(); openExport(); return; }
    if (field) return;
    if (e.key === "?") { e.preventDefault(); shell.keys.toggle(); }
    else if (mod && e.key === "z" && !e.shiftKey) { e.preventDefault(); session.undo(); }
    else if (mod && (e.key === "y" || e.key === "Z" || e.key === "z")) { e.preventDefault(); session.redo(); }
  };
  root.addEventListener("keydown", onKey);
  results.replaceChildren(ck.el);
  paintBuilder(); render();
  // BUG18: opened from another tool as #<interface id> (design/nav.js); a hash that names no card is ignored.
  const goHash = () => focusTarget(listHost, targetId(win?.location?.hash));
  goHash(); win?.addEventListener?.("hashchange", goHash);
  return {
    say, strings: S, panes: [...root.querySelectorAll(".fe-pane")],
    storageFailed() { setWarnings(root, [S.storageFailed]); say(S.storageFailed, true); },
    destroy() { win?.removeEventListener?.("hashchange", goHash); unsub(); root.removeEventListener("keydown", onKey); shell.destroy(); root.replaceChildren(); },
  };
}
