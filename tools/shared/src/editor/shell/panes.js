// SHELL1.2: the side panes, as data, and the icon rail and flyout that lists them (moved whole from the Schematic Editor's app.js, WB2.3).
// A tool gives a list of pane definitions; the shell draws them as the flyout's contents and builds one rail button per pane the module
// in view lists (its `views`). A pane's open state is its <details open> (or data-open on a div), so older code that opens a pane
// still works. Adding a pane (FSM2, say) is adding a definition: nothing here changes. Pure state is in rail.js; this is the DOM.
//
//   pane definition: { title, cls, views?, name? (panes with one name open one at a time), tip?, html, tag?: "details"|"div", pane?, hidden? }
//   panesHtml(defs)            the flyout's panes
//   mountPanes(ctx)            wires the rail, flyout, keys and listeners; returns { railEl, listedNow, railShow, railSync, railToggle, railClose, openSelectionPane, adopt }
//     ctx: { root, editor, leftEl, rail (the saved rail state, kept in place), getView(), getShown?() (both modules of a split view), sheet, life, save(), onRefit(wasPush, push), selectionPane, win?, doc? }
import { KEEP_FROM, RAIL_ICONS, fitFor, flyoutLayout, hideOrRestore, openFor, paneKey, railPanes, SINGLE_BELOW, togglePane } from "./rail.js";
import { ICONS } from "../../icons.js";
import { BUTTON, esc } from "./html.js";
import { railControlsHtml } from "./rail-controls.js";
import { mountStrip } from "./strip.js";
import { arrangeTopRail } from "./top-rail.js";
import { startTips } from "../../tips.js";
import { DOCK_NAMES, FLOAT_ICONS, SIDES, defaultRect, dockRect, keyAction, moveRect, normalizeFloat, resizeRect, sheetRect, snapSide } from "./float.js";

export const paneHtml = (p) => {
  const views = (p.views ? ` data-views="${p.views.join(" ")}"` : "") + (p.icon ? ` data-icon="${esc(p.icon)}"` : "");
  if (p.tag === "div") return `<div class="${p.cls}"${views}${p.pane ? ` data-pane="${p.pane}"` : ""}${p.title ? ` data-title="${esc(p.title)}"` : ""}>${p.html ?? ""}</div>`;
  return `<details class="${p.cls}"${views}${p.name ? ` name="${p.name}"` : ""}><summary class="label-mono"${p.tip ? ` data-tip="${esc(p.tip)}"` : ""}>${p.title}</summary>${p.html ?? ""}</details>`;
};
export const panesHtml = (defs) => defs.map(paneHtml).join("");
/** SHELL3: the rail holds the shared Undo, Redo and Open control above the pane buttons; it shows at every width, panes or not. */
export const RAIL_HTML = `<nav class="fe-rail" aria-label="Side panes" hidden>${railControlsHtml()}<div class="fe-rail-panes"></div></nav>`;
const ib = (fly, label, icon, extra = "") => `<button type="button" class="${BUTTON} fe-fly-icon" data-fly="${fly}" aria-label="${label}" data-tip="${label}"${extra}><svg class="fe-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${icon}</svg></button>`;
// RAIL1: grip (move), lock (size and place), four docks, close; a corner handle resizes.
const FLY_HEAD = `<div class="fe-fly-head" role="group" aria-label="Side pane">
      ${ib("move", "Move pane", FLOAT_ICONS.move)}${ib("lock", "Locked", ICONS.lock, ' aria-pressed="false"')}${ib("dock-left", DOCK_NAMES.left, ICONS.dockleft)}${ib("dock-right", DOCK_NAMES.right, ICONS.dockright)}
      <button type="button" class="${BUTTON} fe-fly-close" data-fly="close" aria-label="Close pane" data-tip="Close pane"><svg class="fe-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${ICONS.close}</svg></button>
    </div>`;
const FLY_RESIZE = `<button type="button" class="fe-fly-resize" data-fly="resize" aria-label="Resize pane" data-tip="Resize pane"><svg class="fe-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${FLOAT_ICONS.resize}</svg></button>`;
const WRENCH = `<button type="button" class="${BUTTON} fe-wrench" data-wrench aria-label="Workspace" data-tip="Workspace" aria-pressed="false" aria-expanded="false"><svg class="fe-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${FLOAT_ICONS.wrench}</svg></button>`;

export function mountPanes(ctx) {
  const { root, editor, leftEl, rail, getView, sheet: SHEET, life, save: saveOptions, onRefit, selectionPane } = ctx;
  const win = ctx.win ?? window, doc = ctx.doc ?? document;
  if (!root.querySelector(".fe-rail")) leftEl.insertAdjacentHTML("beforebegin", RAIL_HTML);
  const railEl = root.querySelector(".fe-rail");
  const railPanesEl = railEl.querySelector(".fe-rail-panes") ?? railEl;
  if (!root.querySelector(".fe-strip")) mountStrip(root, railEl.querySelector(".fe-rail-ctl"), life);   // UX1g: phone strip, under 600 px
  arrangeTopRail(root);   // RAIL1: Undo, Redo, Open join the toolbar's right group
  const tips = startTips({ win, doc });   // RV1: own handle, ref-counted; stops on destroy
  life.add(() => tips.stop());   // BUG47b: the shell starts the tips itself, so every tool (Workbench, Figure Editor too) shows them on the rail and float
  rail.float = normalizeFloat(rail.float);
  const fl = rail.float;
  const bar = root.querySelector(".fe-toolbar");
  if (bar && !bar.querySelector("[data-wrench]")) bar.insertAdjacentHTML("afterbegin", WRENCH);   // leftmost icon of the top rail
  const wrench = root.querySelector("[data-wrench]");
  const bounds = () => ({ w: editor.clientWidth || 1280, h: editor.clientHeight || 800 });
  const reduced = () => !!win.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  let railLast = [];
  const RAIL = true;
  const isOpen = (el) => (el.matches("details") ? el.open : el.hasAttribute("data-open"));
  const setOpen = (el, yes) => { if (el.matches("details")) el.open = yes; else el.toggleAttribute("data-open", yes); };
  const paneDescs = () => [...leftEl.children].filter((el) => el.matches("[data-views], .fe-warnings")).map((el) => {
    const title = el.dataset.title ?? el.querySelector(":scope > summary")?.textContent.trim() ?? "";
    return { el, key: el.dataset.pane ?? paneKey(title), title, icon: el.dataset.icon || undefined, views: el.dataset.views?.split(" ") ?? null, group: el.getAttribute("name") === "fe-doc", present: !el.hidden };
  });
  const listedNow = () => railPanes(paneDescs(), ctx.getShown?.() ?? getView());   // a split view lists both modules' panes
  /** What a pane's flyout opens by; a closed flyout leaves the Selection pane shut so a selection never moves the drawing. */
  function openSelectionPane() { if (!RAIL || editor.dataset.fly === "open") selectionPane.open = true; }
  /** BUG47c: an unlocked float hides when the selection clears and comes back, same place, on the next selection; a locked one stays. */
  let hadSel = false, hiddenByDeselect = null;
  function selectionChanged(total) {
    const has = total > 0;
    if (has && hiddenByDeselect) { const keys = hiddenByDeselect; hiddenByDeselect = null; for (const p of listedNow()) setOpen(p.el, keys.includes(p.key)); railRecord(); railSync(); }
    else if (has) hiddenByDeselect = null;
    else if (hadSel && !fl.locked && floatMode(editor.clientWidth || 1280) === "float") {
      const open = listedNow().filter((p) => isOpen(p.el)).map((p) => p.key);
      if (open.length) { hiddenByDeselect = open; for (const p of listedNow()) setOpen(p.el, false); railRecord(); railSync(); }
    }
    hadSel = has;
  }
  let railSig = "", railLayoutSig = "", railPush = false;
  function railRecord() {   // the open panes of the module in view, saved
    const listed = listedNow();
    if (!listed.length) return;   // SHELL2.14: a tool still loading lists no pane yet; its saved (or first-visit) state stays
    const open = listed.filter((p) => isOpen(p.el)).map((p) => p.key);
    if (JSON.stringify(rail.open[getView()]) !== JSON.stringify(open)) { rail.open[getView()] = open; saveOptions(); }
  }
  /** RAIL1: where the pane is: a phone sheet, docked to a side (the old flyout) or floating (a rect, or a top/bottom dock). */
  function floatMode(width) { return width < SINGLE_BELOW ? "sheet" : fl.dock === "left" || fl.dock === "right" ? "docked" : "float"; }
  function applyFloat(width) {
    const mode = floatMode(width), b = bounds();
    leftEl.dataset.float = mode; editor.dataset.float = mode;
    const r = mode === "sheet" ? sheetRect(b) : mode === "float" ? (fl.dock ? dockRect(fl.dock, b) : (fl.rect = fl.rect ? moveRect(fl.rect, 0, 0, b, false) : defaultRect(b))) : null;
    for (const k of ["left", "top", "width", "height"]) leftEl.style[k] = "";
    if (r) { leftEl.style.left = `${r.x}px`; leftEl.style.top = `${r.y}px`; leftEl.style.width = `${r.w}px`; leftEl.style.height = `${r.h}px`; }
    return mode;
  }
  /** Draw the rail for the module in view and size the flyout. Called on every change of module, open pane, width or warning. */
  function railSync() {
    const listed = listedNow(), open = listed.filter((p) => isOpen(p.el));
    const width = editor.clientWidth || 1280;
    const L = flyoutLayout({ width, keep: rail.keep, dock: rail.dock, panes: listed.length, open: open.length, sheet: SHEET });
    const mode = applyFloat(width);
    L.flyout = L.flyout && fl.slide; L.push = L.push && L.flyout && mode === "docked";   // only a pane docked left or right pushes the module; a floating one lies over it
    editor.dataset.fit = fitFor(width);   // WB2.4: the layout's width class is the editor's own box (editor.css reads data-fit), not the window's
    editor.toggleAttribute("data-sheet", SHEET && width < SINGLE_BELOW);
    const sig = listed.map((p) => `${p.key}${p.next ? "|" : ""}`).join(" ");
    if (sig !== railSig) {
      railSig = sig;
      railPanesEl.innerHTML = listed.map((p) => `<button type="button" class="${BUTTON} fe-rail-btn${p.next ? " fe-rail-next" : ""}" data-pane="${esc(p.key)}" data-tip="${esc(p.title)}" aria-label="${esc(p.title)}"><svg class="fe-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${p.icon ?? RAIL_ICONS[p.iconKey ?? p.key] ?? RAIL_ICONS.figure}</svg></button>`).join("");
    }
    for (const b of railPanesEl.children) b.setAttribute("aria-pressed", String(open.some((p) => p.key === b.dataset.pane)));
    const railOn = L.rail || !SHEET || width >= SINGLE_BELOW;   // SHELL3: the control stays when there are no panes
    railEl.hidden = !(railOn && fl.slide);   // RAIL1: hidden until the wrench slides it down
    railEl.dataset.slide = fl.slide ? "down" : "up";
    editor.dataset.slide = fl.slide ? "down" : "up";
    if (bar) railEl.style.top = `${bar.offsetTop + bar.offsetHeight}px`;
    if (wrench) { wrench.setAttribute("aria-pressed", String(fl.slide)); wrench.setAttribute("aria-expanded", String(fl.slide)); }
    editor.dataset.floatLocked = fl.locked ? "yes" : "no";
    editor.dataset.rail = railOn ? "on" : "off"; editor.dataset.fly = L.flyout ? "open" : "closed"; editor.dataset.push = L.push ? "yes" : "no"; editor.dataset.dock = L.dock;
    const lock = leftEl.querySelector('[data-fly="lock"]');
    lock.setAttribute("aria-pressed", String(fl.locked));
    const lockName = fl.locked ? "Locked" : "Unlocked"; lock.setAttribute("aria-label", lockName); lock.dataset.tip = lockName;
    lock.querySelector("svg").innerHTML = fl.locked ? ICONS.lock : ICONS.unlock;
    for (const side of SIDES) leftEl.querySelector(`[data-fly="dock-${side}"]`)?.setAttribute("aria-pressed", String(fl.dock === side));
    for (const k of ["move", "resize", ...SIDES.map((x) => `dock-${x}`)]) { const el = leftEl.querySelector(`[data-fly="${k}"]`); if (el) el.disabled = fl.locked || width < SINGLE_BELOW; }
    const now = `${L.rail}${L.flyout}${L.push}${L.dock}${width < KEEP_FROM}${mode}${fl.slide}`;
    if (now !== railLayoutSig) {
      const wasPush = railPush; railPush = L.push; railLayoutSig = now;
      requestAnimationFrame(() => {
        win.dispatchEvent(new Event("resize"));
        onRefit?.(wasPush, L.push);   // the canvas moved with the flyout: the tool fits a view still at its fit again, once
      });
    }   // the module's room changed: canvases and the Timing Diagram re-measure
  }
  /** The module changed: its saved panes open, the others shut, and the rail follows. */
  function railShow() {
    const listed = listedNow(), shown = openFor(rail.open[getView()], listed);
    for (const p of listed) { const want = shown.includes(p.key); if (isOpen(p.el) !== want) setOpen(p.el, want); }
    railRecord();
    railSync();
  }
  function railToggle(key) {
    const listed = listedNow(), next = togglePane(listed.filter((p) => isOpen(p.el)).map((p) => p.key), key, listed);
    for (const p of listed) setOpen(p.el, next.includes(p.key));
    railRecord(); railSync();
  }
  function railClose(returnFocus) {
    const listed = listedNow(), at = listed.find((p) => p.el.contains(doc.activeElement))?.key;
    const open = listed.filter((p) => isOpen(p.el)).map((p) => p.key);
    if (open.length) railLast = open;
    for (const p of listed) setOpen(p.el, false);
    railRecord(); railSync();
    if (returnFocus) (railEl.querySelector(`[data-pane="${at ?? open[0]}"]`) ?? railEl.querySelector("button"))?.focus();
  }
  /** Watch a pane's open state; a host calls it for a pane added after the mount (SHELL2.14). */
  function adopt(el) {
    el.addEventListener("toggle", () => {
      if (isOpen(el)) for (const q of listedNow()) if (q.el !== el && isOpen(q.el)) setOpen(q.el, false);   // WBFX2: whatever opens a pane (rail, selection, code) closes the other
      railRecord(); railSync();
    });
  }
  if (RAIL) {
    leftEl.insertAdjacentHTML("afterbegin", FLY_HEAD);
    editor.dataset.rail = "off"; editor.dataset.fly = "closed"; editor.dataset.push = "no"; editor.dataset.dock = rail.dock;
    for (const p of paneDescs()) adopt(p.el);
    const warnings = leftEl.querySelector(".fe-warnings");   // only a tool with a Warnings pane has one
    if (warnings) life.observe(new MutationObserver(railSync), warnings, { attributes: true, attributeFilter: ["hidden"] });
    life.observe(new ResizeObserver(railSync), editor);
    life.on(win, "pageshow", (e) => { if (e.persisted) { railShow(); win.dispatchEvent(new Event("resize")); } });   // BUG1: a page restored by Back/Forward is drawn again from the saved state
    railEl.addEventListener("click", (e) => {
      const b = e.target.closest("[data-pane]"); if (!b) return;
      railToggle(b.dataset.pane);
      if (e.detail === 0) {   // by keyboard: focus goes into the flyout, so Escape can bring it back
        const pane = listedNow().find((p) => p.key === b.dataset.pane);
        if (pane && isOpen(pane.el)) (pane.el.querySelector("summary, input:not([hidden]), select:not([hidden]), button:not([hidden])") ?? pane.el).focus?.();
      }
    });
    railEl.addEventListener("keydown", (e) => {   // Escape slides the rail back up and returns to the wrench
      if (e.key === "Escape" && !e.ctrlKey && !e.altKey && fl.slide && editor.dataset.fly !== "open") { e.preventDefault(); e.stopPropagation(); slide(false, true); }
    });
    railEl.addEventListener("keydown", (e) => {   // Up and Down move along the rail (the buttons are also reachable by Tab)
      const all = [...railEl.querySelectorAll("button")], at = all.indexOf(doc.activeElement);
      const to = at < 0 ? null : e.key === "ArrowDown" ? (at + 1) % all.length : e.key === "ArrowUp" ? (at - 1 + all.length) % all.length : e.key === "Home" ? 0 : e.key === "End" ? all.length - 1 : null;
      if (to === null) return;
      e.preventDefault(); e.stopPropagation(); all[to].focus();
    });
    leftEl.insertAdjacentHTML("beforeend", FLY_RESIZE);
    const store = () => { saveOptions(); railSync(); };
    const slide = (yes, focus) => {
      fl.slide = yes;
      if (!yes) for (const p of listedNow()) setOpen(p.el, false);
      railRecord(); store();
      if (focus) (yes ? railEl.querySelector("button") : wrench)?.focus();
    };
    wrench?.addEventListener("click", (e) => slide(!fl.slide, e.detail === 0 && !fl.slide));
    leftEl.addEventListener("click", (e) => {
      const b = e.target.closest("[data-fly]"); if (!b || b.disabled || !b.dataset?.fly) return;
      const k = b.dataset.fly;
      if (k === "close") railClose(true);
      else if (k === "lock") { fl.locked = !fl.locked; store(); }
      else if (k.startsWith("dock-")) {
        const side = k.slice(5); fl.dock = fl.dock === side ? null : side;
        if (side === "left" || side === "right") rail.dock = side;
        if (!fl.dock && !fl.rect) fl.rect = defaultRect(bounds());
        store();
      }
    });
    const change = (dx, dy, dw, dh) => {
      if (fl.locked || floatMode(editor.clientWidth || 1280) !== "float") return;
      const b = bounds(), start = fl.dock ? dockRect(fl.dock, b) : fl.rect ?? defaultRect(b);
      fl.dock = null;
      fl.rect = dw || dh ? resizeRect(start, dw, dh, b, false) : moveRect(start, dx, dy, b, false);
      store();
    };
    leftEl.addEventListener("keydown", (e) => {   // Alt+arrow moves 8 px, Alt+Shift+arrow resizes 8 px
      const a = keyAction(e); if (!a) return;
      e.preventDefault(); e.stopPropagation(); change(a.dx, a.dy, a.dw, a.dh);
    });
    let drag = null;
    leftEl.addEventListener("pointerdown", (e) => {
      const h = e.target.closest?.('[data-fly="move"], [data-fly="resize"]');
      if (!h || h.disabled || fl.locked || floatMode(editor.clientWidth || 1280) !== "float") return;
      const b = bounds();
      drag = { kind: h.dataset.fly, x: e.clientX, y: e.clientY, rect: fl.dock ? dockRect(fl.dock, b) : fl.rect ?? defaultRect(b) };
      h.setPointerCapture?.(e.pointerId); e.preventDefault();
    });
    leftEl.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const b = bounds(), dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      fl.dock = null;
      fl.rect = drag.kind === "move" ? moveRect(drag.rect, dx, dy, b, false) : resizeRect(drag.rect, dx, dy, b, false);
      applyFloat(editor.clientWidth || 1280);
    });
    const end = () => {
      if (!drag) return;
      const kind = drag.kind; drag = null;
      const side = kind === "move" && fl.rect ? snapSide(fl.rect, bounds()) : null;   // within 24 px of an edge: snaps there
      if (side) { fl.dock = side; if (side === "left" || side === "right") rail.dock = side; }
      store();
    };
    leftEl.addEventListener("pointerup", end); leftEl.addEventListener("pointercancel", end);
    leftEl.addEventListener("keydown", (e) => {   // Escape in the flyout shuts it and returns to the rail
      if (e.key !== "Escape" || e.ctrlKey || e.altKey || editor.dataset.fly !== "open") return;
      e.preventDefault(); e.stopPropagation(); railClose(true);
    });
    life.on(doc, "pointerdown", (e) => {   // a flyout that lies over the module goes away when the module is used
      if (!fl.locked && editor.dataset.fly === "open" && editor.dataset.push === "no" && e.target.closest?.(".fe-stack") && !leftEl.contains(e.target)) railClose(false);
    }, true);
    root.addEventListener("keydown", (e) => {   // Ctrl+B shows or hides the side pane
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== "b") return;
      if (e.target?.closest?.('input, textarea, [contenteditable="true"]')) return;   // UXFIX-A: the field keeps its own Ctrl+B
      const listed = listedNow(); if (!listed.length) return;
      e.preventDefault(); e.stopPropagation();
      const r = hideOrRestore(listed.filter((p) => isOpen(p.el)).map((p) => p.key), railLast, listed);
      railLast = r.last;
      for (const p of listed) setOpen(p.el, r.open.includes(p.key));
      railRecord(); railSync();
    }, true);
  }
  return { railEl, listedNow, railShow, railSync, railToggle, railClose, openSelectionPane, selectionChanged, isOpen, setOpen, adopt };
}
