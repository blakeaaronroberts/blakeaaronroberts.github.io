// UX1g: the phone strip. Under 600 px the rail is out of reach, so a small always-visible Undo, Redo and Open strip repeats it.
// It carries the same data-cmd ids, so the tool's own click handling (the rail's wiring, BUG38/40/41) runs unchanged as the click bubbles;
// the strip only mirrors each rail button's `disabled` state. CSS shows it under 600 px (editor-shell.css).
//   stripHtml()                       the strip's html
//   mountStrip(root, railCtl, life?)  appends it to `root`, after the rail, so the tool's first [data-cmd] match stays the rail's button, mirrors the rail control; returns { sync() }
import { ICONS } from "../../icons.js";
import { BUTTON, esc } from "./html.js";
import { RAIL_CONTROLS } from "./rail-controls.js";

export const stripHtml = () => `<div class="fe-strip" role="group" aria-label="Undo, redo and open">${RAIL_CONTROLS.map(([id, name, icon]) =>
  `<button type="button" class="${BUTTON} fe-strip-cmd" data-cmd="${id}" aria-label="${esc(name)}" disabled><svg class="fe-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${ICONS[icon]}</svg></button>`).join("")}</div>`;

/** SHELL5: the strip's button for the properties pane (a tool with no sheet reaches it here on a phone). */
export function addStripToggle(strip, label, icon, onClick) {
  strip.insertAdjacentHTML("beforeend", `<button type="button" class="${BUTTON} fe-strip-cmd fe-strip-props" aria-label="${esc(label)}" aria-pressed="false"><svg class="fe-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${icon}</svg></button>`);
  const b = strip.querySelector(".fe-strip-props");
  b.addEventListener("click", onClick);
  return b;
}

export function mountStrip(root, railCtl, life) {
  if (!railCtl) return { sync() {} };
  root.insertAdjacentHTML("beforeend", stripHtml());
  const strip = root.querySelector(".fe-strip");
  const sync = () => { for (const b of strip.querySelectorAll("[data-cmd]")) { const r = railCtl.querySelector(`[data-cmd="${b.dataset.cmd}"]`); b.disabled = r ? !!r.disabled : true; b.hidden = r ? !!r.hidden : false; }   /* BUG42: hidden Open stays hidden */ };
  const obs = new MutationObserver(sync);
  obs.observe(railCtl, { attributes: true, attributeFilter: ["disabled"], subtree: true });
  life?.add?.(() => obs.disconnect());
  strip.addEventListener("click", () => queueMicrotask(sync));   // the tool's handler runs as the click bubbles; read the rail after it
  sync();
  return { sync };
}
