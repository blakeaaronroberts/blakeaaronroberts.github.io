// The DOM view of the Interface Definition tool (PLAN1 step 5): the shared form chrome (formSpec) like the Engineering Requirement
// page. One card per interface: ends, type, ERs, then its properties, each with value, why and how. All rules are in the session
// (state.js) and tools/shared/src/design/. A text edit keeps the cards as they are; only names and flags are repainted.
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
import { createChecker } from "../../shared/src/editor/checker.js";
import { interfaceRows, ROW_OF } from "./checks.js";
import { boundary } from "../../shared/src/design/interface.js";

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

// options: win, doc (tests pass a stand-in); embed (disconnected); embedded (in a host's box); railStore { read(), write(text) }.
export function createView(root, session, options = {}) {
  const { embed = false, embedded = false, railStore } = options;
  const doc = options.doc ?? root.ownerDocument ?? globalThis.document, win = options.win ?? doc?.defaultView ?? globalThis.window;
  page = doc;
  const spec = formSpec({
    label: S.title, exportable: true,
    main: '<div class="if"></div>', inputs: '<div class="if-pane-body if-inputs"></div>', results: '<div class="if-pane-body if-results"></div>',
    cells: [{ cls: "if-count" }],
  });
  const shell = createShell(root, spec, { embed, win, doc });
  if (embedded) shell.el.setAttribute("data-embedded", "");
  const ck = createChecker({ doc, strings: { checkerHead: S.checkerHead, flagsHead: S.flagsHead, fixHead: S.fixHead, states: { problem: S.stateProblem, ok: S.stateOk, fix: S.stateFix, hint: S.stateHint, ask: S.stateAsk }, noFlags: S.noFlags, nothingToFix: S.nothingToFix, showExample: S.showExample, weak: S.weak, strong: S.strong } });
  const work = root.querySelector(".if"), inputs = root.querySelector(".if-inputs"), results = root.querySelector(".if-results");
  const say = (text, bad = false) => { shell.statusEl.textContent = text; shell.statusEl.toggleAttribute("data-error", bad); };

  // ---- what is known of the other tools (empty when severed)
  const known = () => {
    const req = readRequirements(session.context.requirements), bd = readDiagram(session.context.diagram);
    return { ers: req?.ers ?? null, blocks: bd?.blocks ?? null };
  };
  const endOptions = (value) => {
    const blocks = known().blocks ?? [], opts = [["", S.unset], [OUTSIDE, S.outside], [SYSTEM, S.system], ...blocks.map((b) => [b.id, `${b.id}: ${b.name}`])];
    if (value && !opts.some(([v]) => v === value)) opts.push([value, value]);
    return opts;
  };
  const select = (opts, value, role, onchange) => {
    const el = createUiSelect(page, { options: opts, value: value ?? "", role });
    el.addEventListener("change", (e) => onchange(e.target.value));
    return el;
  };

  // ---- the Inputs pane: where a new interface starts
  const adder = (role, text, init) => h("button", { class: "ui-btn", type: "button", "data-role": role, text, onclick: () => session.addInterface({ type: "", ...init }) });
  inputs.append(h("h3", { text: S.add }), h("p", { class: "ui-note", text: S.addHelp }),
    h("div", { class: "if-row" }, adder("add-in", S.addIn, { from: OUTSIDE, to: SYSTEM }), adder("add-out", S.addOut, { from: SYSTEM, to: OUTSIDE }), adder("add-internal", S.addInternal, { from: SYSTEM, to: SYSTEM })));

  // ---- one card
  const flagsOf = (id) => session.flags().filter((f) => f.interfaceId === id);
  function propertyRow(i, p) {
    const why = p.why ?? { kind: "", ref: "", text: "" }, how = p.how ?? { kinds: [], text: "" };
    const setWhy = (patch) => { const cur = session.doc.interfaces.find((x) => x.id === i.id).properties.find((x) => x.id === p.id).why ?? { kind: "er", ref: "", text: "" }; session.editProperty(i.id, p.id, { why: { ...cur, ...patch } }); };
    const setHow = (patch) => { const cur = session.doc.interfaces.find((x) => x.id === i.id).properties.find((x) => x.id === p.id).how ?? { kinds: [], text: "" }; session.editProperty(i.id, p.id, { how: { ...cur, ...patch } }); };
    const kindsNow = () => session.doc.interfaces.find((x) => x.id === i.id).properties.find((x) => x.id === p.id).how?.kinds ?? [];
    const hows = [["calculation", S.howCalculation], ["simulation", S.howSimulation], ["datasheet", S.howDatasheet]];
    const whyOpts = [["", S.unset], ["er", S.whyEr], ["block", S.whyBlock], ["components", S.whyComponents]];
    const k = known();
    return h("li", { class: "if-prop", "data-role": "property", "data-id": p.id },
      h("div", { class: "if-row" },
        field(S.propName, h("input", { class: "ui-input", type: "text", "data-role": "prop-name", value: p.name, list: suggestions(i.type).length ? `if-sug-${i.id}` : null, onchange: (e) => session.editProperty(i.id, p.id, { name: e.target.value }) })),
        field(S.propValue, h("input", { class: "ui-input", type: "text", "data-role": "prop-value", value: p.value, onchange: (e) => session.editProperty(i.id, p.id, { value: e.target.value }) })),
        field(S.propUnit, select([["", S.unitNone], ...UNITS.map((u) => [u, u])], splitUnit(p.value)[1], "prop-unit", (u) => session.editProperty(i.id, p.id, { value: splitUnit(p.value)[0] + u }))),
        h("button", { class: "ui-btn is-quiet", type: "button", "data-role": "prop-remove", text: S.removeProperty, onclick: () => session.removeProperty(i.id, p.id) })),
      h("fieldset", { class: "if-why" }, h("legend", { text: S.whyHead }),
        field(S.whyKind, select(whyOpts, why.kind, "why-kind", (v) => (v ? setWhy({ kind: v }) : session.editProperty(i.id, p.id, { why: null })))),
        field(S.whyRef, h("input", { class: "ui-input", type: "text", "data-role": "why-ref", value: why.ref ?? "", list: k.ers || k.blocks ? `if-refs-${i.id}` : null, onchange: (e) => setWhy({ ref: e.target.value }) })),
        field(S.whyText, h("input", { class: "ui-input", type: "text", "data-role": "why-text", value: why.text ?? "", onchange: (e) => setWhy({ text: e.target.value }) }))),
      h("fieldset", { class: "if-how" }, h("legend", { text: S.howHead }),
        ...hows.map(([kind, label]) => h("label", { class: "ui-check" }, h("input", { type: "checkbox", "data-role": `how-${kind}`, checked: how.kinds.includes(kind),
          onchange: (e) => setHow({ kinds: e.target.checked ? [...new Set([...kindsNow(), kind])] : kindsNow().filter((x) => x !== kind) }) }), h("span", { text: label }))),
        field(S.howText, h("input", { class: "ui-input", type: "text", "data-role": "how-text", value: how.text ?? "", onchange: (e) => setHow({ text: e.target.value }) }))));
  }
  function card(i) {
    const k = known(), tag = boundary(i);
    const types = [["", S.typePick], ...TYPES.map((t) => [t.code, t.name])];
    const erIn = h("input", { class: "ui-input", type: "text", "data-role": "er-ids", value: i.erIds.join(", "), list: k.ers ? `if-ers-${i.id}` : null, onchange: (e) => session.editInterface(i.id, { erIds: csv(e.target.value) }) });
    const outsideLabel = (side) => i[side] === OUTSIDE && field(S.outsideLabel, h("input", { class: "ui-input", type: "text", "data-role": `${side}-label`, value: i[`${side}Label`] ?? "", onchange: (e) => session.editInterface(i.id, { [`${side}Label`]: e.target.value }) }));
    const refs = k.ers || k.blocks ? h("datalist", { id: `if-refs-${i.id}` }, ...[...(k.ers ?? []).map((e) => e.id), ...(k.blocks ?? []).map((b) => b.id)].map((v) => h("option", { value: v }))) : null;
    return h("section", { class: "if-card", "data-role": "card", "data-id": i.id },
      h("h3", {}, h("span", { text: `${i.id} ` }), h("span", { "data-role": "card-name", text: session.name(i.id) }), h("span", { class: "if-chip", "data-role": "card-status" })),
      tag && h("p", { class: "ui-note", text: tag === "in" ? S.boundaryIn : S.boundaryOut }),
      h("div", { class: "if-ends", "data-role": "ends" },
        field(S.from, select(endOptions(i.from), i.from ?? "", "from", (v) => session.editInterface(i.id, { from: v || null }))),
        arrow(),
        field(S.to, select(endOptions(i.to), i.to ?? "", "to", (v) => session.editInterface(i.id, { to: v || null })))),
      h("div", { class: "if-row", "data-role": "meta" },
        field(S.type, select(types, i.type, "type", (v) => session.editInterface(i.id, { type: v }))),
        field(S.ers, erIn)),
      !embed && i.erIds.length > 0 && h("ul", { class: "if-er-links", "data-role": "er-links" }, ...i.erIds.map((id) => h("li", {}, h("a", { "data-role": "er-link", "data-er": id, href: toolHref("requirements", id, { workbench: embedded }), target: "_blank", rel: "noopener", text: fill(S.openRequirement, { id }) })))),
      k.ers && h("datalist", { id: `if-ers-${i.id}`, "data-role": "er-list" }, ...k.ers.map((e) => h("option", { value: e.id, text: e.statement }))),
      suggestions(i.type).length > 0 && h("datalist", { id: `if-sug-${i.id}`, "data-role": "prop-suggest" }, ...suggestions(i.type).map((v) => h("option", { value: v }))),
      refs, outsideLabel("from"), outsideLabel("to"),
      h("h4", { "data-role": "prop-head", text: fill(S.propertiesHead, { n: i.properties.length }) }),
      h("ul", { class: "if-props" }, ...i.properties.map((p) => propertyRow(i, p))),
      h("div", { class: "if-row" },
        h("button", { class: "ui-btn", type: "button", "data-role": "prop-add", text: S.addProperty, onclick: () => session.addProperty(i.id, {}) }),
        h("button", { class: "ui-btn", type: "button", "data-role": "prop-suggested", text: S.fillCommon, onclick: () => {
          const cur = session.doc.interfaces.find((x) => x.id === i.id), have = new Set(cur.properties.map((x) => x.name));
          for (const n of suggestions(cur.type)) if (!have.has(n)) session.addProperty(i.id, { name: n });
        } }),
        h("button", { class: "ui-btn is-quiet", type: "button", "data-role": "interface-remove", text: S.remove, onclick: () => session.removeInterface(i.id) })),
      h("ul", { class: "if-flags", "data-role": "card-flags", role: "status" }));
  }

  // ---- paint
  const undoBtn = root.querySelector('[data-cmd="undo"]'), redoBtn = root.querySelector('[data-cmd="redo"]');
  function paintFlags() {
    const all = session.flags();
    for (const el of work.querySelectorAll('[data-role="card"]')) {
      const id = el.getAttribute("data-id"), box = el.querySelector('[data-role="card-flags"]');
      box.replaceChildren(...all.filter((f) => f.interfaceId === id).map((f) => h("li", { text: flagText(f) })));
      el.querySelector('[data-role="card-name"]').textContent = session.name(id);
      const n0 = all.filter((f) => f.interfaceId === id).length, chip = el.querySelector('[data-role="card-status"]');
      chip.textContent = n0 ? fill(S.chipWarn, { n: n0 }) : S.chipOk; chip.setAttribute("data-state", n0 ? "warn" : "ok");
      const n = session.doc.interfaces.find((i) => i.id === id)?.properties.length ?? 0;
      el.querySelector('[data-role="prop-head"]').textContent = fill(S.propertiesHead, { n });
    }
    setWarnings(root, all.map(flagText));
    const ids = [...new Set(all.map((f) => f.interfaceId))];
    ck.paint({
      rows: interfaceRows(session.doc.interfaces, all),
      flags: all.map((f, n) => ({ id: `${f.interfaceId}-${f.code}-${n}`, property: ROW_OF[f.code], label: S.rows[ROW_OF[f.code]]?.label, text: flagText(f) })),
      fixes: ids.map((id) => ({ id, text: fill(S.jumpTo, { id, n: all.filter((f) => f.interfaceId === id).length }), jump: () => focusTarget(work, id) })),
    });
  }
  function paintLegacy() {
    const p = session.pending;
    if (!p) return null;
    return h("section", { class: "if-legacy", "data-role": "legacy" }, h("h3", { text: S.legacyHead }), h("p", { class: "ui-note", text: S.legacyHelp }),
      ...p.choices.map((c, n) => h("button", { class: "ui-btn", type: "button", "data-role": "legacy-choice", text: fill(S.legacyChoice, { n: n + 1, props: c.text }), onclick: () => session.chooseLegacy(n) })),
      h("button", { class: "ui-btn is-quiet", type: "button", "data-role": "legacy-none", text: S.legacyNone, onclick: () => session.chooseLegacy(null) }));
  }
  function paintCards() {
    const list = session.doc.interfaces;
    work.replaceChildren(...[paintLegacy(), ...(list.length ? list.map(card) : [h("p", { class: "if-empty", text: S.empty })])].filter(Boolean));
    root.querySelector(".if-count").textContent = fill(S.count, { n: list.length });
  }
  function render(kind) {
    undoBtn.disabled = !session.canUndo; redoBtn.disabled = !session.canRedo;
    if (kind !== "text") paintCards();
    paintFlags();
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

  const unsub = session.subscribe((kind) => { render(kind); if (session.message) say(session.message); });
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
  render("structure");
  // BUG18: opened from another tool as #<interface id> (design/nav.js); a hash that names no card is ignored.
  const goHash = () => focusTarget(work, targetId(win?.location?.hash));
  goHash(); win?.addEventListener?.("hashchange", goHash);
  return {
    say, strings: S, panes: [...root.querySelectorAll(".fe-pane")],
    storageFailed() { setWarnings(root, [S.storageFailed]); say(S.storageFailed, true); },
    destroy() { win?.removeEventListener?.("hashchange", goHash); unsub(); root.removeEventListener("keydown", onKey); shell.destroy(); root.replaceChildren(); },
  };
}
