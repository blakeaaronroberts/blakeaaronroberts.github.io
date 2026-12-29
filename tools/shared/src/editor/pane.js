// The options pane as data (EC1.6). The builders return markup strings and need no DOM; `renderPane` and
// `onFieldChange` are the small DOM part. Markup matches the Schematic Editor's original builders byte for byte
// (test/pane.test.js keeps a copy of them) because the pane's Bootstrap classes depend on it.

import { hydrateSelects, uiSelectHtml } from "./ui-select.js";

/** HTML-escape text and attribute values. */
export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** A labelled text or number input in the floatField layout (UX2P; renderPane keeps data-filled current).  `extra` is raw attribute text; `full` is the long name (title and aria-label). */
export const field = (label, name, extra = "", full = label) => `<label class="form-label ui-label ui-float" data-tip="${full}"><span class="ui-float-text">${label}</span><input aria-label="${full}" class="ui-input form-control form-control-sm" data-field="${name}" spellcheck="false" ${extra}></label>`;

/** A labelled select: SEL2 made it the shared ui-select (it was a native select); `extra` is no longer used. `opts` is `[value, text, disabled?]` rows. renderPane hydrates it. */
export const choice = (label, name, opts, extra = "", full = label) => `<div class="form-label" data-tip="${full}"><span>${label}</span> ${uiSelectHtml({ label: full, name, options: opts, value: opts.find(([, , off]) => !off)?.[0] ?? "" })}</div>`;

/** SEL1: a labelled ui-select (no native select), hydrated by renderPane and the shell panes. */
export const uiChoice = (label, name, opts, value = "", full = label) => `<div class="form-label" data-tip="${full}"><span>${label}</span> ${uiSelectHtml({ label: full, name, options: opts, value: value || (opts[0]?.[0] ?? "") })}</div>`;

/** STAB2: a top-rail menu shown as an icon; its name and tooltip are "label: choice". `icon` is a TOP_ICONS id. */
export const iconChoice = (label, name, opts, icon, value = "") => uiSelectHtml({ label, name, options: opts, value: value || (opts[0]?.[0] ?? ""), icon });

/** A titled group of fields. */
export const group = (title, inner) => `<fieldset class="fe-insp"><legend>${title}</legend>${inner}</fieldset>`;

/** Two fields side by side. */
export const pair = (inner) => `<div class="fe-pair">${inner}</div>`;

/**
 * Show a model `{key, html, text, values}` in `root`. The markup is rebuilt only when `key` differs from `state.key`
 * (then `onRebuild()` runs); every time, `[data-text]` nodes get their text and `[data-field]` inputs their values,
 * except the focused one. A checkbox takes `true`, `false` or `"mixed"`. Returns whether it rebuilt.
 */
export function renderPane(root, model, state, { activeElement = root.ownerDocument?.activeElement, onRebuild } = {}) {
  const rebuilt = model.key !== state.key;
  if (rebuilt) {
    root.innerHTML = model.html;
    if (model.html.includes("data-ui-select")) hydrateSelects(root, root.ownerDocument);
    onRebuild?.();
    state.key = model.key;
  }
  for (const el of root.querySelectorAll("[data-text]")) el.textContent = model.text?.[el.dataset.text] ?? "";
  for (const el of root.querySelectorAll("[data-field]")) {
    if (el === activeElement || !(el.dataset.field in (model.values ?? {}))) continue;
    if (el.type === "checkbox") {
      el.checked = model.values[el.dataset.field] === true;
      el.indeterminate = model.values[el.dataset.field] === "mixed";
    } else el.value = model.values[el.dataset.field];
  }
  // UX2P: programmatic values fire no events, so refresh each float wrapper (same rule as float-field.js syncFloat).
  for (const el of root.querySelectorAll("[data-field]")) {
    const wrap = el.closest?.(".ui-float");
    if (wrap && el.type !== "checkbox") wrap.setAttribute("data-filled", String(el.value ?? "") !== "" || !/^(input|textarea)$/i.test(el.tagName ?? "") ? "1" : "0");
  }
  return rebuilt;
}

/** Send each `change` on a `[data-field]` control to `handler(name, value, target, event)`. Returns the stop function. */
export function onFieldChange(root, handler) {
  const listener = (e) => {
    const name = e.target.dataset?.field;
    if (name) handler(name, e.target.value, e.target, e);
  };
  root.addEventListener("change", listener);
  return () => root.removeEventListener("change", listener);
}
