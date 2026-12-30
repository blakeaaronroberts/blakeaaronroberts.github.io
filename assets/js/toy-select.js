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
