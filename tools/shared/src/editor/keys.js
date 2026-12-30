// The shared key map (EC1.7). `keyAction` is pure: a keyboard event (anything with key, ctrlKey, metaKey, shiftKey) and what the
// editor knows give back an action or null. `bindKeys` is the small DOM part. A tool adds its letter keys through `letter`.
//
// Actions: export (Ctrl+Enter), undo, redo, copy, cut, paste, duplicate (Ctrl+D, only where the tool has it), selectAll, save, delete, escape, zoomIn, zoomOut, fit,
//          { action: "move", dir: [dx, dy] } (one step of the tool's grid: the tool scales it),
//          { action: "pan", by: [dx, dy] } (screen pixels; arrows with nothing selected).

export const PAN_STEP = 40;
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** What a key press means, or null. `ctx.selected`: is anything selected; `ctx.duplicate`: does the tool duplicate. */
export function keyAction(e, { selected = false, duplicate = false } = {}) {
  const mod = e.ctrlKey || e.metaKey, k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (mod) {
    if (k === "Enter") return "export";
    if (k === "z") return e.shiftKey ? "redo" : "undo";
    if (k === "d") return duplicate && !e.shiftKey ? "duplicate" : null;
    return { y: "redo", c: "copy", x: "cut", v: "paste", a: "selectAll", s: "save" }[k] ?? null;
  }
  if (e.altKey) return null;
  if (k === "Delete" || k === "Backspace") return "delete";
  if (k === "Escape") return "escape";
  if (k === "+" || k === "=") return "zoomIn";
  if (k === "-" || k === "_") return "zoomOut";
  if (k === "f") return "fit";
  const dir = ARROWS[k];
  if (dir) return selected ? { action: "move", dir } : { action: "pan", by: dir.map((v) => v * PAN_STEP) };
  return null;
}

const FORM = /^(input|select|textarea)$/i;

/**
 * Listen on `target` (the editor root). `handle(action, e)` gets each mapped action (default prevented); `letter(e)` gets any
 * other key (the tool's letter map); `ctx()` gives { selected, duplicate }; `space(held)` hears Space go down and up (pan by drag).
 * Keys typed into form controls are left alone. Returns the stop function.
 */
export function bindKeys(target, { handle, letter, ctx = () => ({}), space, skip }) {
  const down = (e) => {
    if (FORM.test(e.target?.tagName ?? "") || skip?.(e)) return;
    if (e.key === " " && !e.ctrlKey && !e.metaKey) { e.preventDefault?.(); if (!e.repeat) space?.(true); return; }
    const a = keyAction(e, ctx());
    if (a) { e.preventDefault?.(); handle(a, e); } else letter?.(e);
  };
  const up = (e) => { if (e.key === " " && !skip?.(e)) space?.(false); };
  target.addEventListener("keydown", down);
  target.addEventListener("keyup", up);
  return () => { target.removeEventListener("keydown", down); target.removeEventListener("keyup", up); };
}
