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
import { arrangeTopRail, centreTools } from "./top-rail.js";
import { createGuidePanel } from "../../guide-panel.js";
import { guideId, guideSlug } from "../../guide-slug.js";
import { STRINGS, SHELLHTML } from "../../strings.js";
import { startTips } from "../../tips.js";
import { mountProps } from "./props.js";
import { DOCK_NAMES, DOCK_W, FLOAT_ICONS, SIDES, normalizeFloat, resizedWidth, sheetRect } from "./float.js";

export const paneHtml = (p) => {
  const views = (p.views ? ` data-views="${p.views.join(" ")}"` : "") + (p.icon ? ` data-icon="${esc(p.icon)}"` : "");
  if (p.tag === "div") return `<div class="${p.cls}"${views}${p.pane ? ` data-pane="${p.pane}"` : ""}${p.title ? ` data-title="${esc(p.title)}"` : ""}>${p.html ?? ""}</div>`;
  return `<details class="${p.cls}"${views}${p.name ? ` name="${p.name}"` : ""}><summary class="label-mono fe-pane-head"${p.tip ? ` data-tip="${esc(p.tip)}"` : ""}>${p.title}</summary>${p.html ?? ""}</details>`;
};
export const panesHtml = (defs) => defs.map(paneHtml).join("");
/** UXREV3 6: the first control a pane offers that is shown: not hidden itself and not inside a hidden block (a display:none ancestor is missed by a [hidden] selector). */
const visibleControl = (el) => [...el.querySelectorAll("summary, input, select, button")].find((c) => !c.hasAttribute("hidden") && !c.closest("[hidden]") && !c.closest(".fe-fly-head")) ?? null;
/** UXREV3 4: a text field, select or editable block keeps its own keys (Ctrl+B included); contenteditable="false" is not one. */
const ownsKeys = (t) => { const f = t?.closest?.("input, textarea, select, [contenteditable]"); return !!f && f.getAttribute?.("contenteditable") !== "false"; };
/** SHELL3: the rail holds the shared Undo, Redo and Open control above the pane buttons; it shows at every width, panes or not. */
export const RAIL_HTML = `<nav class="fe-rail" aria-label="${SHELLHTML.sidePanes}" hidden>${railControlsHtml()}<div class="fe-rail-panes"></div></nav>`;
const ib = (fly, label, icon, extra = "") => `<button type="button" class="${BUTTON} fe-fly-icon" data-fly="${fly}" aria-label="${label}" data-tip="${label}"${extra}><svg class="fe-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${icon}</svg></button>`;
// BUG53: dock left, dock right, close. The pane is always docked to one side (its dock buttons pick it); it has no move or lock. Its width is set by the edge grip (SHELLFIX).
const FLY_HEAD = `<div class="fe-fly-head" role="group" aria-label="${SHELLHTML.sidePane}">
      ${ib("dock-left", DOCK_NAMES.left, ICONS.dockleft)}${ib("dock-right", DOCK_NAMES.right, ICONS.dockright)}
      <button type="button" class="${BUTTON} fe-fly-close" data-fly="close" aria-label="${SHELLHTML.close}" data-tip="${SHELLHTML.close}"><svg class="fe-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${ICONS.close}</svg></button>
    </div>`;
const WRENCH = `<button type="button" class="${BUTTON} fe-wrench" data-wrench aria-label="${SHELLHTML.workspace}" data-tip="${SHELLHTML.workspace}" aria-pressed="false" aria-expanded="false"><svg class="fe-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${FLOAT_ICONS.wrench}</svg></button>`;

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
  // BUG53, SHELLFIX2 2: the dock side is rail.float.dock alone (rail.dock reads it); the rail floats opposite it.
  // SHELLFIX resize: a width the user dragged to (saved in the layout) is the pane's width; the tool's own default is the CSS one.
  if (fl.width) editor.style.setProperty("--fe-left-width", `${fl.width}px`);
  const bar = root.querySelector(".fe-toolbar");
  if (bar && !bar.querySelector("[data-wrench]")) bar.insertAdjacentHTML("afterbegin", WRENCH);   // leftmost icon of the top rail
  const wrench = root.querySelector("[data-wrench]");
  // GUIDE1: the book button, just right of the wrench on every tool and the Workbench; opens the guide for the tool (the active tab's, on the Workbench)
  if (bar && !bar.querySelector("[data-guide]")) {
    const g = `<button type="button" class="${BUTTON} fe-guide" data-guide aria-label="${STRINGS.guide}" data-tip="${STRINGS.guideTip}" aria-expanded="false"><svg class="fe-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${ICONS.book}</svg></button>`;
    if (wrench) wrench.insertAdjacentHTML("afterend", g); else bar.insertAdjacentHTML("afterbegin", g);
    createGuidePanel({ doc, win, button: bar.querySelector("[data-guide]"), life,
      slug: () => guideSlug(ctx.guideTool?.() ?? guideId({ path: win.location?.pathname ?? "", view: getView() })) });
  }
  const bounds = () => ({ w: editor.clientWidth || 1280, h: editor.clientHeight || 800 });
  let railLast = [];
  const RAIL = true;
  const isOpen = (el) => (el.matches("details") ? el.open : el.hasAttribute("data-open"));
  const setOpen = (el, yes) => { if (el.matches("details")) el.open = yes; else el.toggleAttribute("data-open", yes); };
  // SHELL5: the properties pane (.fe-right) is a rail pane (key "selection") that opens in place of the flyout (BDHOT1), saved in float.props.
  const rightEl = ctx.rightEl ?? root.querySelector(".fe-right");
  const propsDesc = () => (rightEl?.dataset.views ? [{ el: rightEl, key: rightEl.dataset.pane ?? "selection", title: rightEl.dataset.title ?? "", icon: rightEl.dataset.icon || undefined, views: rightEl.dataset.views.split(" "), group: false, present: true, props: true }] : []);
  const paneDescs = () => [...leftEl.children].filter((el) => el.matches("[data-views], .fe-warnings")).map((el) => {
    const title = el.dataset.title ?? el.querySelector(":scope > summary")?.textContent.trim() ?? "";
    return { el, key: el.dataset.pane ?? paneKey(title), title, icon: el.dataset.icon || undefined, views: el.dataset.views?.split(" ") ?? null, group: el.getAttribute("name") === "fe-doc", present: !el.hidden };
  });
  const listedNow = () => railPanes([...paneDescs(), ...propsDesc()], ctx.getShown?.() ?? getView());   // a split view lists both modules' panes
  const listedFly = () => listedNow().filter((p) => p.el !== rightEl);   // the flyout's panes: the one-open rule and the saved open lists are theirs alone
  /** What a pane's flyout opens by; a closed flyout leaves the Selection pane shut so a selection never moves the drawing. */
  function openSelectionPane() {
    if (!selectionPane) return;   // WBFIX: createShell already throws when a host drops the props slot
    if (rightEl?.contains(selectionPane)) { if (props?.isOpen() && selectionPane.matches("details")) selectionPane.open = true; return; }   // SHELL5: a selection never opens the properties pane
    if (!RAIL || editor.dataset.fly === "open") selectionPane.open = true;
  }
  /** BUG53: a docked pane stays as it is when the selection clears (BUG47c's hide-on-deselect was for the floating pane). */
  function selectionChanged() {}
  let railSig = "", railLayoutSig = "", railPush = false;
  const props = rightEl && propsDesc().length ? mountProps({ editor, rightEl, leftEl, strip: root.querySelector(".fe-strip"), grip: root.querySelector('[data-resize="right"]'), rail, life, save: saveOptions,
    inView: () => listedNow().some((p) => p.el === rightEl), elsewhere: () => { const p = listedFly().find((x) => x.key === "selection"); if (p) railToggle(p.key); return !!p; },
    sync: () => { if (props?.isOpen() && replaces()) closeFly(); railSync(); }, doc,
    returnTo: () => railEl.querySelector(`[data-pane="${rightEl.dataset.pane}"]`) ?? railEl.querySelector("button") }) : null;
  // BDHOT1: the Selection pane docks on the flyout's side, whichever that is, and the two replace each other (not on a phone, which has no docking).
  const replaces = () => !!props && (editor.clientWidth || 1280) >= SINGLE_BELOW && listedNow().some((p) => p.el === rightEl);
  const flyOpen = () => listedFly().some((p) => isOpen(p.el));
  function closeFly() { if (!flyOpen()) return; for (const p of listedFly()) setOpen(p.el, false); railRecord(); }
  function yieldProps() { if (props?.isOpen() && flyOpen() && replaces()) props.toggle(false); }
  function railRecord() {   // the open panes of the module in view, saved
    const listed = listedFly();
    if (!listed.length) return;   // SHELL2.14: a tool still loading lists no pane yet; its saved (or first-visit) state stays
    const open = listed.filter((p) => isOpen(p.el)).map((p) => p.key);
    if (JSON.stringify(rail.open[getView()]) !== JSON.stringify(open)) { rail.open[getView()] = open; saveOptions(); }
  }
  /** BUG53: where the pane is: a phone sheet, or docked to a side. */
  function floatMode(width) { return width < SINGLE_BELOW ? "sheet" : "docked"; }
  function applyFloat(width) {
    const mode = floatMode(width), b = bounds();
    leftEl.dataset.float = mode; editor.dataset.float = mode;
    const r = mode === "sheet" ? sheetRect(b) : null;
    for (const k of ["left", "top", "width", "height"]) leftEl.style[k] = "";
    if (r) { leftEl.style.left = `${r.x}px`; leftEl.style.top = `${r.y}px`; leftEl.style.width = `${r.w}px`; leftEl.style.height = `${r.h}px`; }
    return mode;
  }
  /** Draw the rail for the module in view and size the flyout. Called on every change of module, open pane, width or warning. */
  function railSync() {
    const listed = listedNow(), open = listed.filter((p) => p.el === rightEl ? !!props?.isOpen() : isOpen(p.el));
    const width = editor.clientWidth || 1280;
    const L = flyoutLayout({ width, keep: rail.keep, dock: rail.dock, panes: listed.length, open: open.filter((p) => p.el !== rightEl).length, sheet: SHEET, props: props ? props.isOpen() : undefined });
    const mode = applyFloat(width);
    L.flyout = L.flyout && fl.slide;
    L.leftPush = L.flyout && L.leftPush !== undefined ? L.leftPush && mode === "docked" : L.push && L.flyout && mode === "docked";
    const propsIn = listed.some((p) => p.el === rightEl);   // the module in view lists it
    const propsOn = !!props && props.isOpen() && propsIn && (fl.slide || mode === "sheet"), propsPush = propsOn && !!L.propsPush && mode === "docked";
    L.push = L.leftPush || propsPush;   // only a pane docked left or right pushes the module; a floating one lies over it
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
    if (bar) centreTools(bar);
    if (bar) railEl.style.top = `${bar.offsetTop + bar.offsetHeight}px`;
    if (wrench) { wrench.setAttribute("aria-pressed", String(fl.slide)); wrench.setAttribute("aria-expanded", String(fl.slide)); }
    editor.dataset.rail = railOn ? "on" : "off"; editor.dataset.fly = L.flyout ? "open" : "closed"; editor.dataset.push = L.push ? "yes" : "no"; editor.dataset.dock = L.dock;
    if (props) { editor.dataset.props = propsOn ? "open" : "closed"; editor.dataset.propsPush = propsPush ? "yes" : "no"; props.phone({ inView: propsIn, sheet: editor.hasAttribute("data-sheet") }); }
    for (const side of SIDES) leftEl.querySelector(`[data-fly="dock-${side}"]`)?.setAttribute("aria-pressed", String(fl.dock === side));
    for (const side of SIDES) { const el = leftEl.querySelector(`[data-fly="dock-${side}"]`); if (el) el.disabled = width < SINGLE_BELOW; }
    const now = `${L.rail}${L.flyout}${L.push}${L.dock}${width < KEEP_FROM}${mode}${fl.slide}${propsOn}${propsPush}`;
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
    const listed = listedFly(), shown = openFor(rail.open[getView()], listed);
    for (const p of listed) { const want = shown.includes(p.key); if (isOpen(p.el) !== want) setOpen(p.el, want); }
    yieldProps(); railRecord();
    railSync();
  }
  function railToggle(key) {
    const all = listedNow(), at = all.find((p) => p.key === key);
    if (at?.el === rightEl && props) { props.toggle(undefined, false); return; }   // SHELL5: the properties pane toggles on its own
    const listed = listedFly(), next = togglePane(listed.filter((p) => isOpen(p.el)).map((p) => p.key), key, listed);
    for (const p of listed) setOpen(p.el, next.includes(p.key));
    yieldProps(); railRecord(); railSync();
  }
  function railClose(returnFocus) {
    const listed = listedFly(), at = listed.find((p) => p.el.contains(doc.activeElement))?.key;
    const open = listed.filter((p) => isOpen(p.el)).map((p) => p.key);
    if (open.length) railLast = open;
    for (const p of listed) setOpen(p.el, false);
    railRecord(); railSync();
    if (returnFocus) (railEl.querySelector(`[data-pane="${at ?? open[0]}"]`) ?? railEl.querySelector("button"))?.focus();
  }
  /** Watch a pane's open state; a host calls it for a pane added after the mount (SHELL2.14). */
  function adopt(el) {
    el.addEventListener("toggle", () => {
      if (isOpen(el)) for (const q of listedFly()) if (q.el !== el && isOpen(q.el)) setOpen(q.el, false);   // WBFX2: whatever opens a pane (rail, selection, code) closes the other
      yieldProps(); railRecord(); railSync();
    });
  }
  if (RAIL) {
    leftEl.insertAdjacentHTML("afterbegin", FLY_HEAD);
    editor.dataset.rail = "off"; editor.dataset.fly = "closed"; editor.dataset.push = "no"; editor.dataset.dock = rail.dock;
    for (const p of paneDescs()) adopt(p.el);   // the properties pane is not adopted: exempt from the one-open rule
    const warnings = leftEl.querySelector(".fe-warnings");   // only a tool with a Warnings pane has one
    if (warnings) life.observe(new MutationObserver(railSync), warnings, { attributes: true, attributeFilter: ["hidden"] });
    const sizes = new ResizeObserver(() => { if (editor.clientWidth) yieldProps(); railSync(); });   // BDHOT1: a phone may show both panes; once wide enough to dock, one
    life.observe(sizes, editor);
   
    if (bar) {   // STAB2: a tool group that comes, goes or changes width re-centres the tools; one added later calls watchGroup
      bar.watchGroup = (g) => sizes.observe(g);
      for (const g of bar.children) if (/\bfe-group\b/.test(g.className)) bar.watchGroup(g);
    }
    life.on(win, "pageshow", (e) => { if (e.persisted) { railShow(); win.dispatchEvent(new Event("resize")); } });   // BUG1: a page restored by Back/Forward is drawn again from the saved state
    railEl.addEventListener("click", (e) => {
      const b = e.target.closest("[data-pane]"); if (!b) return;
      railToggle(b.dataset.pane);
      if (e.detail === 0) {   // by keyboard: focus goes into the flyout, so Escape can bring it back
        const pane = listedNow().find((p) => p.key === b.dataset.pane);
        if (pane && (pane.el === rightEl ? props.isOpen() : isOpen(pane.el))) (visibleControl(pane.el) ?? pane.el).focus?.();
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
    const store = () => { saveOptions(); railSync(); };
    const slide = (yes, focus) => {
      fl.slide = yes;
      if (!yes) for (const p of listedFly()) setOpen(p.el, false);
      railRecord(); store();
      if (focus) (yes ? railEl.querySelector("button") : wrench)?.focus();
    };
    wrench?.addEventListener("click", (e) => slide(!fl.slide, e.detail === 0 && !fl.slide));
    leftEl.addEventListener("click", (e) => {
      const b = e.target.closest("[data-fly]"); if (!b || b.disabled || !b.dataset?.fly) return;
      const k = b.dataset.fly;
      if (k === "close") railClose(true);
      else if (k.startsWith("dock-")) {
        const side = k.slice(5);
        if (SIDES.includes(side)) fl.dock = side;
        yieldProps(); store();
      }
    });
    leftEl.addEventListener("keydown", (e) => {   // Escape in the flyout shuts it and returns to the rail
      if (e.key !== "Escape" || e.ctrlKey || e.altKey || editor.dataset.fly !== "open") return;
      e.preventDefault(); e.stopPropagation(); railClose(true);
    });
    // SHELLFIX resize: drag the pane's edge grip (the shell's own `[data-resize="left"]`) to set the docked pane's width; the width is saved
    // with the layout on release. Only while a docked pane is open (not on a phone sheet).
    const grip = root.querySelector('[data-resize="left"]');
    let drag = null;
    if (grip) life.on(grip, "pointerdown", (e) => {
      if (editor.dataset.fly !== "open" || editor.hasAttribute("data-sheet")) return;
      e.preventDefault?.();
      drag = { x: e.clientX, w: leftEl.getBoundingClientRect?.().width || fl.width || DOCK_W, last: null };
    });
    life.on(doc, "pointermove", (e) => {
      if (!drag) return;
      drag.last = resizedWidth(drag.w, e.clientX - drag.x, fl.dock, editor.clientWidth || 1280);
      editor.style.setProperty("--fe-left-width", `${drag.last}px`);
    });
    // SHELLFIX2 1: a drag ends on pointerup, and also when the browser takes the pointer (pointercancel) or the grip loses capture; the same end.
    const endDrag = () => {
      if (!drag) return;
      if (drag.last !== null) { fl.width = drag.last; saveOptions(); }
      drag = null;
    };
    life.on(doc, "pointerup", endDrag);
    life.on(doc, "pointercancel", endDrag);
    life.on(doc, "lostpointercapture", endDrag);
    life.on(doc, "pointerdown", (e) => {   // a flyout that lies over the module goes away when the module is used
      if (editor.dataset.fly === "open" && editor.dataset.push === "no" && e.target.closest?.(".fe-stack") && !leftEl.contains(e.target)) railClose(false);
    }, true);
    root.addEventListener("keydown", (e) => {   // Ctrl+B shows or hides the side pane
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== "b") return;
      if (ownsKeys(e.target)) return;   // UXFIX-A, UXREV3 4: the field keeps its own Ctrl+B
      const listed = listedFly(); if (!listed.length) return;
      e.preventDefault(); e.stopPropagation();
      const r = hideOrRestore(listed.filter((p) => isOpen(p.el)).map((p) => p.key), railLast, listed);
      railLast = r.last;
      for (const p of listed) setOpen(p.el, r.open.includes(p.key));
      yieldProps(); railRecord(); railSync();
    }, true);
  }
  return { railEl, props, listedNow, railShow, railSync, railToggle, railClose, openSelectionPane, selectionChanged, isOpen, setOpen, adopt };
}
