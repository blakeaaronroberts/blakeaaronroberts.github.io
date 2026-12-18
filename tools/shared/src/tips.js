// BUG46: [data-tip] tooltips that escape clipping. A tip is a CSS ::after (ui.css). Inside a scrolling or clipped bar
// (tab bar, rail, toolbar: overflow auto) an absolute tip is cut off. On hover or focus this sets data-tip-at and the
// position --ui-tip-x / --ui-tip-y on the element; ui.css then draws the tip with position: fixed, so no ancestor clips it.
//
//   tipPlace(rect, view, len)   { x, y, above } in viewport px (pure)
//   startTips({win,doc})        delegated listeners; returns { stop }; a second call on the same document returns the first

const GAP = 8, EDGE = 8, LINE = 24;
export function tipPlace(rect, view, len) {
  const w = Math.min(320, Math.max(24, len * 6.6 + 16));
  const x = Math.min(Math.max(rect.left + rect.width / 2, EDGE + w / 2), Math.max(EDGE + w / 2, view.width - EDGE - w / 2));
  const below = rect.bottom + GAP, fits = below + LINE <= view.height - EDGE;
  return { x: Math.round(x), y: Math.round(fits ? below : Math.max(EDGE, rect.top - GAP - LINE)), above: !fits };
}

const started = new WeakMap();
export function startTips({ win = globalThis, doc = globalThis.document } = {}) {
  if (started.has(doc)) return started.get(doc);
  const place = (e) => {
    const el = e.target?.closest?.("[data-tip]");
    if (!el) return;
    const p = tipPlace(el.getBoundingClientRect(), { width: win.innerWidth, height: win.innerHeight }, (el.getAttribute("data-tip") || "").length);
    el.style.setProperty("--ui-tip-x", `${p.x}px`); el.style.setProperty("--ui-tip-y", `${p.y}px`); el.setAttribute("data-tip-at", "");
  };
  const types = ["mouseover", "focusin"];
  types.forEach((t) => doc.addEventListener(t, place, true));
  const api = { stop() { types.forEach((t) => doc.removeEventListener(t, place, true)); started.delete(doc); } };
  started.set(doc, api);
  return api;
}
