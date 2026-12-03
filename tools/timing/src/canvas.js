// E3.2: the drawn diagram as the editor (beta). DOM. An overlay over drawTiming's SVG (never inside it, so exports are
// unchanged): pointer and keys become intents (commands.js), edits go through the host's `show`, and the overlay never
// changes the value itself.
//
//   const canvas = mountCanvas(area, { value, geometry, history, show, say })
//     area      the Diagram view: holds the Undo and Redo bar and the .td-canvas grid (shell.js)
//     value()   the current value; geometry() the geometry of the drawing on screen (drawTiming)
//     history   the tool's history (tools/shared/src/history.js); show(next, status, {record}) commits a value
//     canvas.update()  after every redraw: rebuilds the grid's rows and cells and the Undo and Redo states
//
// Pointer (Blake, 2026-12-03): a left click cycles the clicked step only; a drag along a lane paints the level that click
// would set over the steps passed (one Undo step); a right click opens a menu of every level. Touch: a tap sets, a
// one-finger pan scrolls. Keys: the canvas is one role="grid" with aria-activedescendant on the focused step; arrows
// move, Ctrl+arrows jump, Shift+arrows extend, a level key sets or paints, Space cycles, Shift+F10 opens the menu,
// Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z undo and redo, Escape cancels a drag or a range. Changes, names, data labels, arrows and
// steps are edited in later batches (E3.3, E3.4): those hits and keys do nothing here yet.

import { hitTest } from "./hit.js";
import { apply, atFocus, cellName, dragIntent, editableLanes, intentForKey, intentForPointer, LEVEL_MENU, moveFocus, perform } from "./commands.js";
import { segmentAt, stepCount } from "./model.js";

let instances = 0;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const pct = (a, b) => `${Math.round((a / b) * 1e5) / 1e3}%`;
const menuKey = (v) => (/^[xzhlud]$/.test(v) ? v.toUpperCase() : v);

export function mountCanvas(area, { value, geometry, history, show, say }) {
  const grid = area.querySelector(".td-canvas"), rows = grid.querySelector(".td-canvas-rows"), box = grid.querySelector(".td-canvas-focus");
  const undoBtn = area.querySelector("[data-do=undo]"), redoBtn = area.querySelector("[data-do=redo]");
  const uid = `td-c${++instances}`;
  let focus = null, drag = null, menu = null;

  const cellId = (lane, step) => `${uid}-${lane}-${step}`;
  /** The box of a lane's step, in the drawing's units, cut to the plot. */
  function cellBox(g, lane, step) {
    const l = g.lanes?.[lane];
    if (!l) return null;
    const x = g.x0 + (step - l.phase + l.delay) * l.w, a = Math.max(g.x0, x), b = Math.min(g.plotEnd, x + l.w);
    return b - a > 0.5 ? { x: a, y: l.top, w: b - a, h: l.bottom - l.top } : null;
  }
  /** A pointer event as a point on the drawing (the overlay covers the SVG exactly; any CSS scale is undone). */
  function pointOf(e, g) {
    const r = grid.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * g.width) / (r.width || 1), y: ((e.clientY - r.top) * g.height) / (r.height || 1) };
  }

  function update() {
    const v = value(), g = geometry();
    const lanes = g && v.signal.length ? editableLanes(v) : [];
    grid.hidden = !g || !v.signal.length;
    if (grid.hidden) { rows.innerHTML = ""; grid.removeAttribute("aria-activedescendant"); return syncButtons(); }
    const n = stepCount(v);
    focus = moveFocus(v, focus);
    grid.setAttribute("aria-rowcount", String(lanes.length));
    grid.setAttribute("aria-colcount", String(n));
    rows.innerHTML = lanes.map((li, r) => {
      const cells = [];
      for (let k = 0; k < n; k++) {
        const c = cellBox(g, li, k);
        if (!c) continue;
        const selected = focus && focus.lane === li && inRange(k);
        cells.push(`<div role="gridcell" id="${cellId(li, k)}" class="td-canvas-cell" aria-colindex="${k + 1}" aria-selected="${!!selected}" aria-label="${esc(cellName(v, li, k))}" style="left:${pct(c.x, g.width)};top:${pct(c.y, g.height)};width:${pct(c.w, g.width)};height:${pct(c.h, g.height)}"></div>`);
      }
      return `<div role="row" aria-rowindex="${r + 1}" data-lane="${li}">${cells.join("")}</div>`;
    }).join("");
    placeFocus();
    syncButtons();
  }
  const inRange = (k) => {
    if (!focus) return false;
    const a = Number.isInteger(focus.anchor) ? focus.anchor : focus.step;
    return k >= Math.min(a, focus.step) && k <= Math.max(a, focus.step);
  };
  /** The focus box: a hairline in the accent role plus a dashed inset (so colour is not the only sign), over the step or the Shift range. */
  function placeFocus(scroll = false) {
    const g = geometry();
    const cell = focus && document.getElementById(cellId(focus.lane, focus.step));
    if (!g || !cell) { box.hidden = true; grid.removeAttribute("aria-activedescendant"); return; }
    grid.setAttribute("aria-activedescendant", cell.id);
    const a = Number.isInteger(focus.anchor) ? focus.anchor : focus.step;
    const from = cellBox(g, focus.lane, Math.min(a, focus.step)) ?? cellBox(g, focus.lane, focus.step), to = cellBox(g, focus.lane, Math.max(a, focus.step)) ?? from;
    box.hidden = false;
    Object.assign(box.style, { left: pct(from.x, g.width), top: pct(from.y, g.height), width: pct(to.x + to.w - from.x, g.width), height: pct(from.h, g.height) });
    if (scroll) cell.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  function setFocus(next, scroll = false) {
    focus = next;
    for (const c of rows.querySelectorAll('[aria-selected="true"]')) c.setAttribute("aria-selected", "false");
    if (focus) for (const c of rows.querySelectorAll(`[data-lane="${focus.lane}"] [role=gridcell]`)) if (inRange(Number(c.getAttribute("aria-colindex")) - 1)) c.setAttribute("aria-selected", "true");
    placeFocus(scroll);
  }
  function syncButtons() {
    undoBtn?.setAttribute("aria-disabled", String(!history.canUndo));
    redoBtn?.setAttribute("aria-disabled", String(!history.canRedo));
  }

  /** One intent, one Undo step (perform records it); undo and redo say what they did. */
  function run(intent) {
    if (!intent) return;
    const before = value(), r = perform(history, before, intent);
    if (r.value !== before) show(r.value, r.status || null, { record: false });
    else if (r.status) say(r.status);
    syncButtons();
  }

  // ---- pointer: click, drag to paint, tap ----
  function preview() {
    const r = apply(drag.v0, dragIntent(drag.v0, drag.lane, drag.from, drag.to));
    if (r.value !== value()) show(r.value, null, { record: false });
    setFocus({ lane: drag.lane, step: drag.to, anchor: drag.from === drag.to ? null : drag.from });
  }
  function cancelDrag() {
    if (!drag) return false;
    if (!drag.touch) {
      const start = history.cancel();
      if (start !== undefined && start !== value()) show(start, null, { record: false });
    }
    drag = null;
    syncButtons();
    return true;
  }
  grid.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
    closeMenu();
    const g = geometry();
    if (!g) return;
    // Tolerance 0: until changes can be dragged (E3.4), a press near a change still reaches the step under it.
    const hit = hitTest(g, pointOf(e, g), { tolerance: 0 }), intent = intentForPointer(hit, { button: 0 });
    if (intent?.op !== "cycle" || !editableLanes(value()).includes(hit.lane)) return;
    e.preventDefault();
    grid.focus({ preventScroll: true });
    cancelDrag();
    drag = { lane: hit.lane, from: hit.step, to: hit.step, v0: value(), id: e.pointerId, touch: e.pointerType === "touch" };
    if (drag.touch) { setFocus({ lane: hit.lane, step: hit.step, anchor: null }); return; }   // a tap sets on release; a pan scrolls and cancels it
    try { grid.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ }
    history.begin(drag.v0);
    preview();
  });
  grid.addEventListener("pointermove", (e) => {
    if (!drag || drag.touch || e.pointerId !== drag.id) return;
    const g = geometry(), l = g?.lanes?.[drag.lane];
    if (!l) return;
    const hit = hitTest(g, { x: Math.max(g.x0, Math.min(g.plotEnd - 0.01, pointOf(e, g).x)), y: l.ym }, { tolerance: 0 });   // along the lane the drag began on
    if (hit?.kind !== "cell" || hit.lane !== drag.lane || hit.step === drag.to) return;
    drag.to = hit.step;
    preview();
  });
  grid.addEventListener("pointerup", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    const intent = dragIntent(d.v0, d.lane, d.from, d.to);
    if (d.touch) return run(intent);
    const r = apply(d.v0, intent);
    history.end(value());
    if (r.status) say(r.status);
    syncButtons();
  });
  grid.addEventListener("pointercancel", (e) => { if (drag && e.pointerId === drag.id) cancelDrag(); });

  // ---- the level menu: every WaveDrom character, for a right click or Shift+F10 ----
  function closeMenu(refocus = false) {
    if (!menu) return;
    const m = menu;
    menu = null;   // first: removing it moves the focus out, and that closes it again
    m.remove();
    if (refocus) grid.focus({ preventScroll: true });
  }
  function openMenu(at, x, y) {
    closeMenu();
    const v = value(), sig = v.signal[at.lane];
    if (!sig) return;
    const cur = segmentAt(sig, at.step).ch, now = cur === "2" ? "=" : cur, name = sig.name || `lane ${at.lane + 1}`;
    menu = document.createElement("div");
    menu.className = "td-level-menu";
    menu.setAttribute("role", "menu");
    menu.setAttribute("aria-label", `Level of ${name} at step ${at.step + 1}`);
    menu.innerHTML = LEVEL_MENU.map((m) => `<button type="button" role="menuitemradio" aria-checked="${m.value === now}" data-level="${esc(m.value)}" tabindex="-1"><span class="td-level-key">${esc(menuKey(m.value))}</span> ${esc(m.label)}</button>`).join("");
    document.body.append(menu);
    const r = menu.getBoundingClientRect();
    Object.assign(menu.style, { left: `${Math.max(4, Math.min(x, window.innerWidth - r.width - 4))}px`, top: `${Math.max(4, Math.min(y, window.innerHeight - r.height - 4))}px` });
    const items = [...menu.querySelectorAll("button")];
    (items.find((b) => b.getAttribute("aria-checked") === "true") ?? items[0]).focus();
    menu.addEventListener("click", (e) => {
      const b = e.target.closest("[data-level]");
      if (!b) return;
      closeMenu(true);
      run(atFocus({ op: "set", value: b.dataset.level }, focus));
    });
    menu.addEventListener("keydown", (e) => {
      e.stopPropagation();   // the menu's keys are its own, not the host's
      const i = items.indexOf(document.activeElement);
      const go = (j) => { e.preventDefault(); items[(j + items.length) % items.length].focus(); };
      if (e.key === "ArrowDown") return go(i + 1);
      if (e.key === "ArrowUp") return go(i - 1);
      if (e.key === "Home") return go(0);
      if (e.key === "End") return go(items.length - 1);
      if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); closeMenu(true); }
    });
    menu.addEventListener("focusout", (e) => { if (menu && !menu.contains(e.relatedTarget)) closeMenu(); });
  }
  grid.addEventListener("contextmenu", (e) => {
    const g = geometry();
    const hit = g && hitTest(g, pointOf(e, g), { tolerance: 0 }), intent = intentForPointer(hit, { button: 2 });
    if (intent?.op !== "menu" || !intent.items.length || !editableLanes(value()).includes(intent.lane)) return;   // other menus come with their batches
    e.preventDefault();
    cancelDrag();
    grid.focus({ preventScroll: true });
    const keep = focus && focus.lane === intent.lane && inRange(intent.step);   // inside the Shift range: the level paints the range
    setFocus(keep ? focus : { lane: intent.lane, step: intent.step, anchor: null });
    openMenu(focus, e.clientX, e.clientY);
  });
  document.addEventListener("pointerdown", (e) => { if (menu && !menu.contains(e.target)) closeMenu(); }, true);

  // ---- keys: on the grid, and Undo and Redo anywhere in the Diagram view (never the host's: Ctrl+Z reaches this pane only) ----
  area.addEventListener("keydown", (e) => {
    if (e.target.closest("input, textarea, select, .td-level-menu")) return;
    const intent = intentForKey(e), onGrid = e.target === grid;
    if (intent?.op === "undo" || intent?.op === "redo") {
      e.preventDefault(); e.stopPropagation();
      if (cancelDrag()) return;   // inside a drag, undo drops the drag (the value goes back to where it began)
      return run(intent);
    }
    if (!onGrid || e.key === "Tab") return;
    e.stopPropagation();   // the canvas has the keyboard: the host's hotkeys (W, P, T, Delete, ...) do not act behind it
    if (!intent) return;
    const v = value();
    switch (intent.op) {
      case "focus": e.preventDefault(); if (!drag) setFocus(moveFocus(v, focus, intent), true); return;
      case "set": case "cycle": e.preventDefault(); if (!drag && focus) { run(atFocus(intent, focus)); setFocus({ ...focus, anchor: null }); } return;
      case "menu": {
        e.preventDefault();
        if (drag || !focus) return;
        const r = document.getElementById(cellId(focus.lane, focus.step))?.getBoundingClientRect();
        if (r) openMenu(focus, r.left, r.bottom);
        return;
      }
      case "cancel": e.preventDefault(); if (!cancelDrag() && focus?.anchor !== null) setFocus({ ...focus, anchor: null }); return;
      default: return;   // move, insert, delete, reorder, delay, rename, label and arrow keys arrive with E3.3 and E3.4
    }
  });
  grid.addEventListener("focus", () => { if (!focus) { focus = moveFocus(value(), null); placeFocus(); } });
  area.addEventListener("click", (e) => {
    const act = e.target.closest("[data-do]")?.dataset.do;
    if (act === "undo" || act === "redo") { cancelDrag(); run({ op: act }); }
  });

  return { update, get focus() { return focus; } };
}
