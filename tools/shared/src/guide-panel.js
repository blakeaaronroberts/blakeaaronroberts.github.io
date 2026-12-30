// GUIDE1: the in-page guide overlay. A small book button on the top rail opens a panel holding the guide for the current tool.
//   createGuidePanel({ doc?, win?, button, slug: () => string, base?, life? }) -> { open(), close(), toggle(), isOpen, el }
//     button   the rail's book button; focus returns to it on close
//     slug()   the guide slug now (read at each open, so a Workbench tab change picks the new guide)
//     base     the site root URL; default is derived from tools.js (the folder above tools/)
//   The iframe's src is set on open (never before), to <base>guides/<slug>.html?embed=1; it reloads only when the slug changed.
//   Esc closes. The header drags the panel (pointer events on the header, not on its close button).
import { TOOLS_BASE } from "./tools.js";
import { STRINGS } from "./strings.js";
import { ICONS } from "./icons.js";

/** The address of one guide page, shown without the site's navbar and footer. */
export const guideUrl = (slug, base = new URL("../", TOOLS_BASE)) => `${new URL(`guides/${slug}.html`, base).href}?embed=1`;

export function createGuidePanel({ doc = document, win = window, button, slug, base, life } = {}) {
  let el = null, frame = null, shown = false, loaded = "";
  const build = () => {
    el = doc.createElement("div");
    el.className = "ui-guide";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", STRINGS.guideTitle);
    el.hidden = true;
    el.innerHTML = `<div class="ui-guide-head" data-tip="${STRINGS.guideMove}"><span class="ui-guide-title">${STRINGS.guideTitle}</span>` +
      `<button type="button" class="btn btn-sm fe-btn ui-guide-close" data-tip="${STRINGS.guideClose}" aria-label="${STRINGS.guideClose}"><svg class="fe-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${ICONS.close}</svg></button></div>` +
      `<iframe class="ui-guide-frame" title="${STRINGS.guideFrame}"></iframe>`;
    (doc.body ?? doc.documentElement).append(el);
    frame = el.querySelector("iframe");
    el.querySelector(".ui-guide-close").addEventListener("click", close);
    drag(el.querySelector(".ui-guide-head"));
  };
  const drag = (head) => {
    let from = null;
    head.addEventListener("pointerdown", (e) => {
      if (e.target?.closest?.(".ui-guide-close")) return;
      from = { x: e.clientX, y: e.clientY, l: el.offsetLeft, t: el.offsetTop };
      head.setPointerCapture?.(e.pointerId);
    });
    head.addEventListener("pointermove", (e) => {
      if (!from) return;
      el.style.left = `${from.l + e.clientX - from.x}px`; el.style.top = `${Math.max(0, from.t + e.clientY - from.y)}px`;
      el.style.right = "auto";
    });
    const end = () => { from = null; };
    head.addEventListener("pointerup", end); head.addEventListener("pointercancel", end);
  };
  const onKey = (e) => { if (shown && e.key === "Escape") { e.stopPropagation?.(); close(); } };
  function open() {
    if (!el) build();
    const s = slug() || "index";
    if (s !== loaded) { frame.src = guideUrl(s, base); loaded = s; }
    el.hidden = false; shown = true;
    button?.setAttribute("aria-expanded", "true");
    el.querySelector(".ui-guide-close").focus?.();
  }
  function close() {
    if (!shown) return;
    el.hidden = true; shown = false;
    button?.setAttribute("aria-expanded", "false");
    button?.focus?.();
  }
  const toggle = () => (shown ? close() : open());
  button?.addEventListener("click", toggle);
  doc.addEventListener("keydown", onKey);
  life?.add?.(() => { doc.removeEventListener("keydown", onKey); button?.removeEventListener("click", toggle); el?.remove?.(); });
  return { open, close, toggle, get isOpen() { return shown; }, get el() { return el; } };
}
