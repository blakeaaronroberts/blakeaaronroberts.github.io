// BUG46/RV1: [data-tip] tooltips that escape clipping. The one entry for every host (editor shell, timing, slides, site).
// A tip is a CSS ::after (ui.css); on hover, focus or pointer-over-disabled this sets data-tip-at and --ui-tip-x / --ui-tip-y
// so ui.css draws it position: fixed and no ancestor clips it.
//   tipPlace(rect, view, len)  placement (tips/place.js)      tipEvents(ctx)  per-type handlers (tips/events.js)
//   startTips({win,doc})       ref-counted controller (tips/controller.js); returns its own { stop }
export { tipPlace, markTip } from "./tips/place.js";
export { tipEvents, onMouseOver, onFocusIn, onPointerMove } from "./tips/events.js";
export { startTips } from "./tips/controller.js";
