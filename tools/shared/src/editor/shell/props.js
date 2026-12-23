// SHELL5: the right-docked properties pane. Pure state is in float.js (normalizeProps) and rail.js (flyoutLayout); this is the DOM.
// The pane is `.fe-right` (its own grip `[data-resize="right"]`). It opens apart from the flyout: it is exempt from the one-open rule, its
// open state and width are saved in the rail layout (`rail.float.props`), and selecting never opens it (see panes.js openSelectionPane).
//
//   mountProps({ editor, rightEl, grip?, rail, life, save, sync, otherWidth(), doc?, win? })
//     returns { isOpen(), toggle(open?, focus?), close(returnTo?), width() }
//   Keys: Ctrl+Alt+B toggles (not in a text field); Escape inside the pane closes it and focuses `returnTo`.
//   Width: --fe-right-width on the editor, from the saved width or a drag; clamped with the flyout's width (resizedWidth).
import { DOCK_W, normalizeProps, resizedWidth } from "./float.js";

const visibleControl = (el) => [...el.querySelectorAll("summary, input, select, button")].find((c) => !c.hasAttribute("hidden") && !c.closest("[hidden]")) ?? null;
const ownsKeys = (t) => { const f = t?.closest?.("input, textarea, select, [contenteditable]"); return !!f && f.getAttribute?.("contenteditable") !== "false"; };

export function mountProps({ editor, rightEl, grip, rail, life, save, sync, otherWidth = () => 0, returnTo, doc = document }) {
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
    if (back || had) (typeof returnTo === "function" ? returnTo() : returnTo)?.focus?.();
  }
  life.on(rightEl, "keydown", (e) => {
    if (e.key !== "Escape" || e.ctrlKey || e.altKey || !isOpen()) return;
    e.preventDefault(); e.stopPropagation(); close(true);
  });
  life.on(editor, "keydown", (e) => {
    if (!e.ctrlKey || !e.altKey || e.shiftKey || e.metaKey || e.key.toLowerCase() !== "b" || ownsKeys(e.target)) return;
    e.preventDefault(); e.stopPropagation(); toggle(undefined, true);
  }, true);
  let drag = null;
  if (grip) life.on(grip, "pointerdown", (e) => {
    if (!isOpen() || editor.hasAttribute("data-sheet")) return;
    e.preventDefault?.();
    drag = { x: e.clientX, w: rightEl.getBoundingClientRect?.().width || state().width || DOCK_W, last: null };
  });
  life.on(doc, "pointermove", (e) => {
    if (!drag) return;
    drag.last = resizedWidth(drag.w, e.clientX - drag.x, "right", editor.clientWidth || 1280, "right", otherWidth());
    editor.style.setProperty("--fe-right-width", `${drag.last}px`);
  });
  const end = () => { if (!drag) return; if (drag.last !== null) { state().width = drag.last; save(); } drag = null; };
  for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) life.on(doc, t, end);
  return { isOpen, toggle, close, width };
}
