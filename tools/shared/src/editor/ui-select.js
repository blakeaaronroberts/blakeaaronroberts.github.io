// SEL1: the shared select. No native <select>: a button that opens a listbox. Keyboard: Arrow keys move, Home/End jump, Enter or Space
// picks, Escape closes, a letter jumps to the next option that starts with it. Colours are theme roles only.
//
//   createUiSelect(doc, { options, value, label, role, field, extra })  -> element (the root)
//   uiSelectHtml({ label, name, options, value })                       -> markup; call hydrateSelects(root, doc) after inserting it
//   hydrateSelects(root, doc)                                           -> turns each [data-ui-select] in markup into the live control
//
// STAB2: `icon` (a TOP_ICONS or ICONS id) makes it an icon menu: the button shows the icon, and its name and tooltip are "Label: choice".
// Its list opens in the top layer, so a scrolling toolbar does not clip it.
// A list that a narrow pane would cut off at the side opens in the top layer too; any other list stays in place, as before.
//
// The root holds `value` (get and set; setting does not fire) and fires a bubbling "change" when the user picks, like a native select.
// options: [value, text, disabled?] rows. A value not in the list shows as empty until set.
import { ICONS } from "../icons.js";
import { TOP_ICONS } from "./shell/top-rail.js";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const UI_SELECT_CSS = `
.ui-select-root { position: relative; display: inline-block; min-width: 0; }
.ui-select-root > .ui-select { width: 100%; text-align: left; cursor: pointer; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-select-icon > .ui-select { width: var(--ui-h); height: var(--ui-h); padding: 0; display: inline-flex; align-items: center; justify-content: center; background: transparent; }
.ui-select-icon > .ui-select > svg { width: 16px; height: 16px; pointer-events: none; }
.ui-select-list { position: absolute; z-index: 20; left: 0; min-width: 100%; max-height: 14rem; overflow-y: auto; margin: 2px 0 0; padding: 2px; list-style: none; background: var(--role-raised); color: var(--role-ink); border: 0; border-radius: var(--ui-r-sm); box-shadow: none; }
:is(.ui-select-icon, .ui-select-lifted) > .ui-select-list { position: fixed; right: auto; bottom: auto; min-width: 10rem; max-width: calc(100vw - 8px); margin: 0; }
.ui-select-list[hidden] { display: none; }
.ui-select-list > li { padding: 6px var(--ui-s2); border-radius: var(--ui-r-sm); cursor: pointer; white-space: nowrap; font: var(--ui-fw-text) var(--ui-fs-control)/1.2 var(--ui-font-text); }
.ui-select-list > li[data-active] { background: var(--role-hover); }
.ui-select-list > li[aria-selected="true"] { background: var(--role-accent-soft); }
.ui-select-list > li[aria-disabled="true"] { color: var(--role-muted); cursor: default; }
`;

let styled = new WeakSet();
function addStyle(doc) {
  const head = doc?.head;
  if (!head || styled.has(doc)) return;
  styled.add(doc);
  const s = doc.createElement("style"); s.setAttribute("data-ui-select", ""); s.textContent = UI_SELECT_CSS; head.append(s);
}

/** Make `root` a live select. */
export function enhance(root, doc, { options = [], value = "", label = "", icon = "" } = {}) {
  addStyle(doc);
  let opts = options, current = value ?? "", active = -1, isOpen = false, lifted = false, ready = true;
  root.className = [...new Set(["ui-select-root", ...(root.className || "").split(/\s+/).filter(Boolean)])].join(" ");
  root.setAttribute("data-ready", "");
  if (root.children === undefined) root.children = [];   // test doubles only; a real Element has a read-only children
  if (root.replaceChildren) root.replaceChildren();
  const button = doc.createElement("button"), list = doc.createElement("ul");
  button.setAttribute("type", "button"); button.className = "ui-select";
  button.setAttribute("role", "combobox"); button.setAttribute("aria-haspopup", "listbox"); button.setAttribute("aria-expanded", "false");
  if (label) button.setAttribute("aria-label", label);
  list.className = "ui-select-list"; list.setAttribute("role", "listbox"); list.setAttribute("hidden", "");
  if (label) list.setAttribute("aria-label", label);
  root.append(button, list);
  if (icon) {
    root.className += " ui-select-icon";
    button.innerHTML = `<svg class="fe-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${TOP_ICONS[icon] ?? ICONS[icon] ?? ""}</svg>`;
    list.setAttribute("popover", "manual");
  }
  const textOf = (v) => (opts.find(([x]) => x === v)?.[1] ?? "");
  const items = () => [...list.children];
  function paint() {
    if (icon) { const tip = textOf(current) ? `${label}: ${textOf(current)}` : label; button.setAttribute("aria-label", tip); button.setAttribute("data-tip", tip); }
    else button.textContent = textOf(current);
    list.replaceChildren();
    opts.forEach(([v, t, off], i) => {
      const li = doc.createElement("li");
      li.setAttribute("role", "option"); li.setAttribute("id", `${root.getAttribute("id") ?? "uis"}-o${i}`); li.setAttribute("data-value", v);
      li.setAttribute("aria-selected", String(v === current)); if (off) li.setAttribute("aria-disabled", "true");
      li.textContent = t;
      li.addEventListener("click", (e) => { e.stopPropagation?.(); if (!off) pick(i); });
      list.append(li);
    });
    mark();
  }
  function mark() {
    items().forEach((li, i) => { if (i === active) { li.setAttribute("data-active", ""); button.setAttribute("aria-activedescendant", li.getAttribute("id")); } else li.removeAttribute?.("data-active") ?? delete li.attrs?.["data-active"]; });
  }
  const outside = (e) => { if (!root.contains(e.target)) close(); };
  function open() {
    if (isOpen || root.hasAttribute("disabled")) return;
    root.beforeOpen?.();
    isOpen = true; list.removeAttribute?.("hidden") ?? delete list.attrs?.hidden; button.setAttribute("aria-expanded", "true");
    active = Math.max(0, opts.findIndex(([v]) => v === current)); mark();
    if (icon) place(); else if (cutOff()) { lifted = true; root.classList.add("ui-select-lifted"); list.setAttribute("popover", "manual"); place(); }
    doc.addEventListener?.("click", outside);
  }
  function cutOff() {   // does an ancestor that clips or scrolls hide a side of the open list?
    const win = doc.defaultView, r = list.getBoundingClientRect?.(); if (!r?.width || !win?.getComputedStyle) return false;
    for (let el = root.parentElement; el && el !== doc.body; el = el.parentElement) {
      if (win.getComputedStyle(el).overflowX === "visible") continue;
      const b = el.getBoundingClientRect(), left = b.left + el.clientLeft;
      if (r.right > left + el.clientWidth + 1 || r.left < left - 1) return true;
    }
    return false;
  }
  const scrolled = (e) => { if (!list.contains(e.target)) close(); };   // a lifted list does not follow its button
  function place() {   // under the button, or over it when there is no room below; inside the window
    list.showPopover?.();
    const b = button.getBoundingClientRect?.(), win = doc.defaultView; if (!b || !list.style) return;
    if (lifted) { list.style.minWidth = `${b.width}px`; win?.addEventListener?.("scroll", scrolled, true); }
    const h = list.offsetHeight || 0, up = b.bottom + 2 + h > (win?.innerHeight ?? Infinity) && b.top - 2 - h >= 0;
    list.style.top = `${up ? b.top - 2 - h : b.bottom + 2}px`;
    list.style.left = `${Math.max(4, Math.min(b.left, (win?.innerWidth ?? 1280) - (list.offsetWidth || 0) - 4))}px`;
    win?.addEventListener?.("resize", close, { once: true });
  }
  function close() {
    if (!isOpen) return;
    isOpen = false; if (icon || lifted) list.hidePopover?.(); if (lifted) drop(); list.setAttribute("hidden", ""); button.setAttribute("aria-expanded", "false"); button.removeAttribute?.("aria-activedescendant") ?? delete button.attrs?.["aria-activedescendant"];
    doc.removeEventListener?.("click", outside);
  }
  function drop() {   // back in place
    lifted = false; root.classList.remove("ui-select-lifted"); list.removeAttribute("popover");
    for (const k of ["top", "left", "minWidth"]) list.style[k] = "";
    doc.defaultView?.removeEventListener?.("scroll", scrolled, true);
  }
  function pick(i) {
    const [v, , off] = opts[i] ?? []; if (v === undefined || off) return;
    const changed = v !== current; current = v; paint(); close();
    if (changed) root.dispatchEvent(new (globalThis.Event ?? class { constructor(t) { this.type = t; } })("change", { bubbles: true }));
  }
  const step = (d) => { let i = active; do i += d; while (opts[i]?.[2]); if (i >= 0 && i < opts.length) { active = i; mark(); } };
  button.addEventListener("click", () => (isOpen ? close() : open()));
  button.addEventListener("keydown", (e) => {
    const k = e.key, mod = e.ctrlKey || e.metaKey || e.altKey;   // DGFIX: with a modifier it is a shortcut, never a pick
    if (k === "ArrowDown" || k === "ArrowUp") { e.preventDefault?.(); if (!isOpen) open(); else step(k === "ArrowDown" ? 1 : -1); }
    else if (k === "Home" || k === "End") { if (isOpen) { e.preventDefault?.(); active = k === "Home" ? -1 : opts.length; step(k === "Home" ? 1 : -1); } }
    else if (k === "Enter" || k === " ") { e.preventDefault?.(); if (mod) return; if (!isOpen) open(); else pick(active); }
    else if (k === "Escape") { if (isOpen) { e.preventDefault?.(); e.stopPropagation?.(); close(); } }
    else if (k === "Tab") close();
    else if (k && k.length === 1 && !mod) {
      const n = opts.length; if (!n) return;
      for (let j = 1; j <= n; j++) { const i = ((isOpen ? active : opts.findIndex(([v]) => v === current)) + j) % n; if (!opts[i][2] && String(opts[i][1]).toLowerCase().startsWith(k.toLowerCase())) { if (isOpen) { active = i; mark(); } else pick(i); break; } }
    }
  });
  Object.defineProperty(root, "value", { configurable: true, get: () => current, set: (v) => { current = v ?? ""; if (ready) paint(); } });
  Object.defineProperty(root, "options", { configurable: true, get: () => opts, set: (o) => { opts = o; paint(); } });
  root.open = open; root.close = close;
  root.focus = (o) => button.focus?.(o);
  Object.defineProperty(root, "disabled", { configurable: true, get: () => root.hasAttribute("disabled"), set: (d) => { if (d) { root.setAttribute("disabled", ""); button.setAttribute("disabled", ""); close(); } else { for (const n of [root, button]) n.removeAttribute?.("disabled") ?? delete n.attrs?.disabled; } } });
  if (root.hasAttribute("disabled")) button.setAttribute("disabled", "");
  paint();
  return root;
}

export function createUiSelect(doc, { options = [], value = "", label = "", icon = "", role, field, extra = {} } = {}) {
  const root = doc.createElement("div");
  if (role) root.setAttribute("data-role", role);
  if (field) root.setAttribute("data-field", field);
  for (const [k, v] of Object.entries(extra)) root.setAttribute(k, v);
  return enhance(root, doc, { options, value, label, icon });
}

// attrs: extra attributes ({ "data-strip": "lane" }); name may be empty when attrs carry the identity.
export const uiSelectHtml = ({ label = "", name = "", options = [], value = "", icon = "", attrs = {} }) =>
  `<div class="ui-select-root" data-ui-select${name ? ` data-field="${esc(name)}"` : ""}${Object.entries(attrs).map(([k, v]) => ` ${esc(k)}="${esc(v)}"`).join("")} data-label="${esc(label)}"${icon ? ` data-icon="${esc(icon)}"` : ""} data-options="${esc(JSON.stringify(options))}" data-value="${esc(value)}"></div>`;

export function hydrateSelects(root, doc = root.ownerDocument) {
  for (const el of root.querySelectorAll("[data-ui-select]")) {
    if (el.hasAttribute("data-ready")) continue;
    enhance(el, doc, { options: JSON.parse(el.getAttribute("data-options") || "[]"), value: el.getAttribute("data-value") ?? "", label: el.getAttribute("data-label") ?? "", icon: el.getAttribute("data-icon") ?? "" });
  }
}
