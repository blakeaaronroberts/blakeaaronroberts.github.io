// ER parts editor (PLAN1B step 3): the freeform sentence of chips and free text, plus the insert bar. DOM, no state of its own
// beyond the focus position. The host owns the parts list: get() reads it, set(parts) replaces it, change() repaints the host.
import { OPENERS } from "./model.js";
import { newPart, moveItem } from "./parts.js";
import { S, PART } from "./strings.js";
import { unitGroups, leadsFor } from "./units.js";
import { enhance } from "../../shared/src/editor/ui-select.js";
import { iconSvg } from "../../shared/src/icons.js";

// UX2: glyph text is banned; small controls carry an icon (aria-label names them). Move earlier is the chevron turned round (CSS).
const iconBtn = (h, id, props) => { const b = h("button", { class: "ui-btn is-quiet is-icon rq-ib", type: "button", ...props }); b.innerHTML = iconSvg(id); return b; };

// Components the insert bar offers (free text is always offered). Measure keeps its enforced comparator, value and unit.
export const INSERTABLE = ["opener", "action", "object", "measure", "tolerance", "condition", "time", "mode", "environment", "reference"];

/** Build the editor. `h` makes elements, `get` and `set` read and replace the parts list, `change` is called after an edit. */
export function createPartsEditor({ h, get, set, change }) {
  let lastFocus = null;
  const box = h("div", { class: "rq-parts", "data-role": "parts" });
  const bar = h("div", { class: "rq-insert ui-chips is-sticky", role: "toolbar", "aria-label": S.insertHead, "data-role": "insert" },
    h("span", { class: "rq-insert-head ui-chips-head", text: S.insertHead }),
    h("button", { class: "ui-btn", type: "button", "data-insert": "text", text: S.textPart, onclick: () => insert("text") }),
    ...INSERTABLE.map((k) => h("button", { class: "ui-btn", type: "button", "data-insert": k, text: PART[k], onclick: () => insert(k) })));

  function insert(kind) {
    const parts = get();
    const at = lastFocus == null ? parts.length : Math.min(lastFocus + 1, parts.length);
    const part = kind === "opener" && parts.some((p) => p.kind === "opener") ? newPart("text") : newPart(kind, kind === "opener" ? { id: "shall" } : {});
    set([...parts.slice(0, at), part, ...parts.slice(at)]);
    lastFocus = at; paint(); box.querySelector(`[data-index="${at}"] input, [data-index="${at}"] select`)?.focus?.(); change();
  }
  const setPart = (i, patch) => { set(get().map((p, j) => (j === i ? { ...p, ...patch } : p))); change(); };
  const partInput = (i, key, label, value, extra = {}) => h("input", { class: "ui-input rq-pin", type: "text", "aria-label": label, "data-field": key, value, ...extra,
    onfocus: () => { lastFocus = i; }, oninput: (e) => setPart(i, { [key]: e.target.value }) });
  // SEL1: the shared ui-select. The root keeps data-field and value, and fires change like a native select.
  const uiPick = (i, key, label, value, options, cls = "") => {
    const root = h("div", { "data-field": key, class: cls });
    enhance(root, root.ownerDocument, { options, value: value ?? "", label });
    root.querySelector("button").addEventListener("focus", () => { lastFocus = i; });
    root.addEventListener("change", (e) => setPart(i, { [key]: e.target.value }));
    return root;
  };
  const partSelect = (i, key, label, value, options) => uiPick(i, key, label, value, options);

  // ER7: a unit is picked, never typed. Grouped by kind; an old value stays as its own option.
  const unitSelect = (i, value) => uiPick(i, "unit", PART.unit, value, [["", PART.pickUnit], ...unitGroups(value).flatMap(([g, list]) => [[`group:${g}`, g, true], ...list.map(([v, t]) => [v, v === t ? v : `${v} (${t})`])])], "rq-pin");

  function paint() {
    const parts = get();
    box.replaceChildren(...parts.map((p, i) => {
      const name = p.kind === "text" ? S.textPart : PART[p.kind];
      let body;
      if (p.kind === "opener") body = [partSelect(i, "id", PART.opener, p.id, OPENERS.map((o) => [o.id, o.text]))];
      else if (p.kind === "measure") body = [partSelect(i, "cmp", PART.cmp, p.cmp, [...(PART.cmps.includes(p.cmp) || !p.cmp ? [] : [p.cmp]), ...PART.cmps].map((c) => [c, c])), partInput(i, "value", PART.value, p.value, { inputmode: "decimal" }), unitSelect(i, p.unit)];
      else if (p.kind === "condition" || p.kind === "time") body = [partSelect(i, "lead", PART.lead, p.lead, leadsFor(p.kind, p.lead).map((c) => [c, c])), partInput(i, "text", name, p.text)];
      else body = [partInput(i, "text", name, p.text)];
      const move = (to) => () => { set(moveItem(get(), i, to)); paint(); change(); };
      return h("span", { class: p.kind === "text" ? "rq-part" : "rq-part rq-chip", "data-kind": p.kind, "data-index": String(i) },
        p.kind === "text" ? null : h("small", { text: name }), ...body,
        iconBtn(h, "chevron", { class: "ui-btn is-quiet is-icon rq-ib rq-flip", "data-role": "part-earlier", "aria-label": S.movePartUp, "data-tip": S.movePartUp, disabled: i === 0, onclick: move(i - 1) }),
        iconBtn(h, "chevron", { "data-role": "part-later", "aria-label": S.movePartDown, "data-tip": S.movePartDown, disabled: i === parts.length - 1, onclick: move(i + 1) }),
        iconBtn(h, "close", { "data-role": "part-remove", "aria-label": `${S.removePart} ${name}`, "data-tip": S.removePart, onclick: () => { set(get().filter((_, j) => j !== i)); lastFocus = null; paint(); change(); } }));
    }));
  }
  return { bar, box, paint, insert, reset: () => { lastFocus = null; } };
}
