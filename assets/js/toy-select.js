// Toy selects (UXFIX-B): every native <select> on a toy page gets the shared ui-select as its visible control.
// The native select stays in the DOM, hidden, as the model: existing ids, .value, .options, .add, .selectedIndex and
// "change" listeners keep working. Picking in the ui-select sets the native value and fires its "change"; setting the
// native value or changing its options updates the ui-select. Colours come from theme roles (ui.css).
import { enhance } from "../../tools/shared/src/editor/ui-select.js";
import { startTips } from "../../tools/shared/src/tips.js";   // UXFIX-T: data-tip tooltips placed in the viewport (TIP1), not clipped by toy panels

/** [value, text, disabled] rows and the current value of a native select (or a stand-in with the same shape). */
export function selectRows(sel) {
  return { options: [...sel.options].map((o) => [o.value, o.textContent, !!o.disabled]), value: sel.value };
}

/** The select's name: its aria-label, or the text of its label (wrapping or label for=) without the controls inside it. */
export function selectName(sel) {
  const own = sel.getAttribute("aria-label");
  if (own) return own;
  const words = (n) => (n.nodeType === 3 ? n.textContent : /^(SELECT|OUTPUT|INPUT|BUTTON)$/.test(n.tagName) ? "" : [...(n.childNodes ?? [])].map(words).join(""));
  return [...(sel.labels ?? [])].map(words).join(" ").replace(/\s+/g, " ").trim();
}

/** Where an open list goes: under its button, or above when there is more room there; always inside the window. */
export function listPlace(b, list, win, gap = 4) {
  const below = win.height - b.bottom - 2 * gap, above = b.top - 2 * gap;
  const up = list.height > below && above > below, height = Math.max(0, Math.min(list.height, up ? above : below));
  return { top: up ? b.top - gap - height : b.bottom + gap, left: Math.max(gap, Math.min(b.left, win.width - list.width - gap)), height };
}

/** Open the list in the top layer, so a scrolling toy panel does not clip it. */
function floatList(root, doc) {
  const list = root.querySelector(".ui-select-list"), button = root.querySelector(".ui-select"), win = doc.defaultView;
  if (!list?.showPopover) return;
  list.setAttribute("popover", "manual");
  const shut = (e) => { if (e.type === "resize" || !list.contains(e.target)) root.close(); };
  new MutationObserver(() => {
    const open = !list.hasAttribute("hidden");
    if (open === list.matches(":popover-open")) return;
    if (!open) { list.hidePopover(); win.removeEventListener("scroll", shut, true); win.removeEventListener("resize", shut); return; }
    const b = button.getBoundingClientRect();
    Object.assign(list.style, { position: "fixed", inset: "auto", margin: "0", minWidth: `${b.width}px`, maxHeight: "" });
    list.showPopover();
    const p = listPlace(b, { width: list.offsetWidth, height: list.offsetHeight }, { width: win.innerWidth, height: win.innerHeight });
    Object.assign(list.style, { top: `${p.top}px`, left: `${p.left}px`, maxHeight: `${p.height}px`, boxSizing: "border-box" });
    win.addEventListener("scroll", shut, true); win.addEventListener("resize", shut);
  }).observe(list, { attributes: true, attributeFilter: ["hidden"] });
}

/** A native select fires "input", then "change"; listeners may use either. */
export function firePick(sel) {
  for (const type of ["input", "change"]) sel.dispatchEvent(new Event(type, { bubbles: true }));
}

export function upgradeSelect(sel, doc = sel.ownerDocument) {
  if (!sel || sel.dataset?.uiSelect === "1" || sel.tagName !== "SELECT") return null;
  sel.dataset.uiSelect = "1";
  const root = doc.createElement("div");
  if (sel.hasAttribute("data-tip")) root.setAttribute("data-tip", sel.getAttribute("data-tip"));
  const label = selectName(sel);
  const rows = selectRows(sel);
  sel.after(root);
  enhance(root, doc, { options: rows.options, value: rows.value, label });
  floatList(root, doc);
  sel.hidden = true; sel.style.display = "none"; sel.setAttribute("tabindex", "-1"); sel.setAttribute("aria-hidden", "true");
  const sync = () => { const r = selectRows(sel); root.options = r.options; root.value = r.value; };
  root.addEventListener("change", (e) => { e.stopPropagation(); sel.value = root.value; firePick(sel); });
  const proto = Object.getPrototypeOf(sel);
  for (const k of ["value", "selectedIndex"]) {
    const d = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, k) ?? Object.getOwnPropertyDescriptor(proto, k);
    if (d) Object.defineProperty(sel, k, { configurable: true, get() { return d.get.call(sel); }, set(v) { d.set.call(sel, v); root.value = sel.value; } });
  }
  new MutationObserver(sync).observe(sel, { childList: true });
  if (sel.disabled) root.disabled = true;
  return root;
}

export function upgradeSelects(scope = document) {
  scope.querySelectorAll("select").forEach((s) => upgradeSelect(s, document));
}

if (typeof document !== "undefined") {
  startTips({ win: window, doc: document });   // ref-counted, page lifetime: places every [data-tip] in the viewport
  const run = () => upgradeSelects(document);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
  new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => {
    if (n.nodeType !== 1) return;
    if (n.tagName === "SELECT") upgradeSelect(n, document); else if (n.querySelectorAll) upgradeSelects(n);
  }))).observe(document.documentElement, { childList: true, subtree: true });
}
