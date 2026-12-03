// The page frame (E2.3): one measurement of the site navbar, published as the CSS property --ui-top.
// A full-window page (an editor, the Workbench, Timing, a toy with a canvas) sits below the navbar with
// `top: var(--ui-top, var(--ui-navbar))`; nothing else measures the navbar or hard-codes its height.
// The property is written on <html>, so every page and every embedded frame has its own. A page whose navbar is
// hidden (an embed) measures 0. No DOM at import, so tests can read it with a fake one.
//
//   measureTop(doc)       the navbar's bottom edge in CSS px (0 without a navbar, or with it hidden)
//   startFrame({win,doc}) write --ui-top now and again when the navbar's size, the window or the fonts change;
//                         returns { update, stop }; a second call on the same document returns the first
//
// The first paint uses the compact navbar's height (--ui-navbar in custom.scss) until this has run.

export const TOP_PROPERTY = "--ui-top";
export const NAVBAR_SELECTOR = "#quarto-header";

export function measureTop(doc) {
  const header = doc.querySelector(NAVBAR_SELECTOR);
  if (!header) return 0;
  return Math.max(0, Math.round(header.getBoundingClientRect().bottom));
}

const started = new WeakMap();

export function startFrame({ win = window, doc = document } = {}) {
  if (started.has(doc)) return started.get(doc);
  let last = null;
  const update = () => {
    const top = measureTop(doc);
    if (top === last) return top;
    last = top;
    doc.documentElement.style.setProperty(TOP_PROPERTY, `${top}px`);
    return top;
  };
  update();
  const cleanups = [];
  const on = (target, type) => { if (!target?.addEventListener) return; target.addEventListener(type, update); cleanups.push(() => target.removeEventListener(type, update)); };
  on(win, "resize"); on(win, "load"); on(win, "pageshow");
  doc.fonts?.ready?.then?.(update);
  const header = doc.querySelector(NAVBAR_SELECTOR);
  if (header && win.ResizeObserver) {
    const observer = new win.ResizeObserver(update);
    observer.observe(header);
    cleanups.push(() => observer.disconnect());
  }
  const frame = { update, stop() { for (const c of cleanups) c(); started.delete(doc); } };
  started.set(doc, frame);
  return frame;
}
