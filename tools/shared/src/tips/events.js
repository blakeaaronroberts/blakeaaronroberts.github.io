// Event wiring: one handler per event type, each independent. tipEvents(ctx) -> [[type, handler], ...]
import { markTip } from "./place.js";
const hit = (e) => e.target?.closest?.("[data-tip]");
export const onMouseOver = ({ win }) => (e) => { const el = hit(e); if (el) markTip(el, win); };
export const onFocusIn = ({ win }) => (e) => { const el = hit(e); if (el) markTip(el, win); };
// Disabled buttons fire no mouseover or focusin: look under the pointer, and only act when the element changes.
export const onPointerMove = ({ win, doc }) => {
  let last = null;
  return (e) => {
    const el = doc.elementFromPoint?.(e.clientX, e.clientY)?.closest?.("[data-tip]:disabled") ?? null;
    if (el !== last) { last = el; if (el) markTip(el, win); }
  };
};
export const tipEvents = (ctx) => [["mouseover", onMouseOver(ctx)], ["focusin", onFocusIn(ctx)], ["pointermove", onPointerMove(ctx)]];
