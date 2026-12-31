// SHELL5: the properties pane, docked on the flyout's side (BDHOT1). Pure state is in float.js (normalizeProps) and rail.js (flyoutLayout); this is the DOM.
// The pane is `.fe-right` (its own grip `[data-resize="right"]`). It and the flyout replace each other (panes.js); its
// open state and width are saved in the rail layout (`rail.float.props`), and selecting never opens it (see panes.js openSelectionPane).
//
//   mountProps({ editor, rightEl, grip?, leftEl?, strip?, rail, life, save, sync, returnTo?, inView?, elsewhere?, doc? })
//     returns { isOpen(), toggle(open?, focus?), close(returnTo?), width(), phone({ inView, sheet }) }
//   Phone (under 600 px), no docking: with no sheet the rail or strip button opens a bottom overlay (CSS); with a sheet (the Workbench)
//   the pane is the sheet's second tab ("Tools" and the pane's title), and Escape is left to the host, which closes the sheet.
//   Keys: Ctrl+Alt+B toggles (not in a text field); Escape inside the pane closes it and focuses `returnTo`.
//   Width: --fe-right-width on the editor, from the saved width or a drag; clamped by resizedWidth.
import { SHELLUI, SHELLHTML } from "../../strings.js";
import { BUTTON, esc } from "./html.js";
import { RAIL_ICONS } from "./rail.js";
import { addStripToggle } from "./strip.js";
import { DOCK_W, normalizeProps, resizedWidth } from "./float.js";

const visibleControl = (el) => [...el.querySelectorAll("summary, input, select, button")].find((c) => !c.hasAttribute("hidden") && !c.closest("[hidden]") && !c.closest(".fe-fly-head")) ?? null;
const ownsKeys = (t) => { const f = t?.closest?.("input, textarea, select, [contenteditable]"); return !!f && f.getAttribute?.("contenteditable") !== "false"; };

export function mountProps({ editor, rightEl, leftEl, strip, grip, rail, life, save, sync, returnTo, inView = () => true, elsewhere = () => false, doc = document }) {
  const fl = rail.float;
  const state = () => (fl.props ??= normalizeProps({}));
  const isOpen = () => rightEl.hasAttribute("data-open");
  const width = () => (isOpen() ? rightEl.getBoundingClientRect?.().width || state().width || DOCK_W : 0);
  const apply = (yes) => rightEl.toggleAttribute("data-open", yes);
  // First visit is closed; a saved layout opens it again.
  if (state().width) editor.style.setProperty("--fe-right-width", `${state().width}px`);
  apply(state().open === true);

  function toggle(open = !isOpen(), focus = false) {
    if (open === isOpen()) return;
    apply(open); state().open = open; save(); sync();
    if (open && focus) (visibleControl(rightEl) ?? rightEl).focus?.();
  }
  function close(back) {
    const had = rightEl.contains(doc.activeElement);
    toggle(false);
    if (!(back || had)) return;
    const onStrip = editor.dataset.float === "sheet" && stripBtn;
    (onStrip ? stripBtn : typeof returnTo === "function" ? returnTo() : returnTo)?.focus?.();
  }
  const title = rightEl.dataset.title || SHELLUI.selection;
  const stripBtn = strip ? addStripToggle(strip, title, RAIL_ICONS.selection, (e) => toggle(undefined, e.detail === 0)) : null;
  // The sheet's tab bar heads whichever of the two panes the sheet is showing.
  let bar = null;
  const setTab = (tab) => {
    if (!bar) return;
    editor.dataset.sheetTab = tab;
    for (const b of bar.querySelectorAll("[data-sheet-tab]")) b.setAttribute("aria-selected", String(b.dataset.sheetTab === tab));
    const host = tab === "selection" ? rightEl : leftEl;
    if (bar.parentNode !== host) { bar.remove(); host.prepend(bar); }
  };
  if (leftEl) {
    const tab = (id, name) => `<button type="button" class="${BUTTON} fe-sheet-tab" role="tab" data-sheet-tab="${id}">${esc(name)}</button>`;
    leftEl.insertAdjacentHTML("afterbegin", `<div class="fe-sheet-tabs" role="tablist" aria-label="${SHELLHTML.sheet}" hidden>${tab("controls", "Tools")}${tab("selection", title)}</div>`);
    bar = leftEl.querySelector(".fe-sheet-tabs");
    for (const b of bar.querySelectorAll("[data-sheet-tab]")) b.addEventListener("click", () => { setTab(b.dataset.sheetTab); b.focus?.(); });
    setTab("controls");
  }
  /** `inView`: the module in view lists the pane; `sheet`: the host's sheet holds the panes now. */
  function phone({ inView, sheet }) {
    if (stripBtn) { stripBtn.hidden = !inView || sheet; stripBtn.setAttribute("aria-pressed", String(isOpen())); }
    if (!bar) return;
    bar.hidden = !inView || !sheet;
    if (bar.hidden) setTab("controls");
  }
  life.on(rightEl, "click", (e) => { if (e.target.closest?.("[data-props-close]")) close(true); });   // STAB2 A3
  life.on(rightEl, "keydown", (e) => {
    if (e.key !== "Escape" || e.ctrlKey || e.altKey || !isOpen() || editor.hasAttribute("data-sheet")) return;
    e.preventDefault(); e.stopPropagation(); close(true);
  });
  life.on(editor, "keydown", (e) => {
    if (!e.ctrlKey || !e.altKey || e.shiftKey || e.metaKey || e.key.toLowerCase() !== "b" || ownsKeys(e.target)) return;
    const here = inView();
    if (!here && !elsewhere()) return;   // BDHOT1: on a tab that has its own Selection pane, that one toggles
    e.preventDefault(); e.stopPropagation(); if (here) toggle(undefined, true);
  }, true);
  let drag = null;
  if (grip) life.on(grip, "pointerdown", (e) => {
    if (!isOpen() || editor.hasAttribute("data-sheet")) return;
    e.preventDefault?.();
    drag = { x: e.clientX, w: rightEl.getBoundingClientRect?.().width || state().width || DOCK_W, last: null };
  });
  life.on(doc, "pointermove", (e) => {
    if (!drag) return;
    drag.last = resizedWidth(drag.w, e.clientX - drag.x, fl.dock, editor.clientWidth || 1280);
    editor.style.setProperty("--fe-right-width", `${drag.last}px`);
  });
  const end = () => { if (!drag) return; if (drag.last !== null) { state().width = drag.last; save(); } drag = null; };
  for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) life.on(doc, t, end);
  return { isOpen, toggle, close, width, phone };
}
