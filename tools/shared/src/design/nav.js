// BUG18: how the Systems tools open each other. One contract, pure functions.
//
//   Standalone pages:  ../<page>/#<id>            e.g. ../interface-definition/#IF-1
//   In the Workbench:  ../workbench/?view=<tab>#<id>   (<tab> is the module's tab id; ?view= is read by the Workbench, see figure-editor/src/workbench.js)
//
// <id> is the record's own id (ER, interface, block or arrow id). The target tool scrolls to and focuses the element with that
// data-id (focusTarget). An unknown or missing id is ignored: the tool still opens. A disconnected (embedded) tool never navigates.
export const TOOL_PAGES = Object.freeze({
  requirements: { page: "requirements", tab: "requirements" },
  interface: { page: "interface-definition", tab: "interface" },
  diagram: { page: "block-diagram", tab: "blocks" },
  docgen: { page: "doc-generator", tab: "docgen" },
});

/** The URL (relative to a sibling tool page) that opens `tool`, at record `id` when given. Null for an unknown tool. */
export function toolHref(tool, id = null, { workbench = false } = {}) {
  const t = TOOL_PAGES[tool];
  if (!t) return null;
  const hash = id ? `#${encodeURIComponent(id)}` : "";
  return workbench ? `../workbench/?view=${encodeURIComponent(t.tab)}${hash}` : `../${t.page}/${hash}`;
}

/** The record id a location hash names, or null. */
export function targetId(hash) {
  const h = String(hash ?? "").replace(/^#/, "");
  if (!h) return null;
  try { return decodeURIComponent(h); } catch { return null; }
}

/** Scroll to and focus the element under `root` whose data-id is `id`. Returns it, or null (nothing changes). */
export function focusTarget(root, id) {
  if (!id || !root?.querySelectorAll) return null;
  const el = [...root.querySelectorAll("[data-id]")].find((e) => e.getAttribute("data-id") === id);
  if (!el) return null;
  if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
  el.scrollIntoView?.({ block: "center" });
  el.focus?.({ preventScroll: true });
  return el;
}

/** Open another tool from this page (a new tab keeps this work in view). Does nothing when embedded or there is no window. */
export function openTool(tool, id, { embedded = false, workbench = false, win = globalThis.window } = {}) {
  const href = toolHref(tool, id, { workbench });
  if (!href || embedded || !win?.open) return false;
  win.open(href, "_blank", "noopener");
  return true;
}
