// The shared editor (EC1.7): createEditor(root, config, options) puts the core parts together from one configuration and
// returns the methods interface 1 needs (tools/shared/src/tool.js). The seam is documented in README.md. Idle until a tool
// (EC1.8, the Block Diagram) mounts it. DOM use is small: createElement, a <svg>, listeners; no layout code.

import { EDITOR, EDITORHTML } from "../strings.js";
import { changes, emitter, shown } from "../tool.js";
import { createHistory } from "../history.js";
import { createCamera, WHEEL_FACTOR } from "./camera.js";
import { defineSelection } from "./selection.js";
import { boxRect, createGesture, exceeds, moveDelta, panDelta } from "./gesture.js";
import { alignDelta, alignLines, around } from "./align.js";
import { hitAt, inBoxOf, within } from "./hit.js";
import { onFieldChange, renderPane } from "./pane.js";
import { hydrateSelects } from "./ui-select.js";
import { editableName } from "../shell.js";
import { createTypesetQueue } from "./typeset.js";
import { bindKeys } from "./keys.js";
import { createStore } from "./store.js";
import { STRINGS as SHARED } from "../strings.js";
import { createExports } from "./exports.js";
import { createExportWindow } from "./shell/export-window.js";
import { coreExportProvider } from "./shell/export-provider.js";
import { createShell } from "./shell/index.js";
import { normalizeRail } from "./shell/rail.js";
import { RAIL_CMD_IDS } from "./shell/rail-controls.js";
import { createStatus } from "./status.js";
import { ICONS } from "../icons.js";
import { TOP_ICONS } from "./shell/top-rail.js";
import { mountSymbols } from "./symbols-pane.js";

const SVG = "http://www.w3.org/2000/svg";
const DRAG_PX = 3, HANDLE_PX = 6, SNAP_PX = 6, DOT_R = 1, DOUBLE_MS = 500;
/** onField may return the next document, or {doc, selection, message?, error?} (the selection to hold after the edit, as a rename needs; what to say). */
const isFieldResult = (r) => typeof r === "object" && r !== null && "doc" in r && "selection" in r;
const jsonSame = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);

const fillKey = (text, v) => text.replace(/\{(key|message)\}/g, (_, k) => v[k] ?? "");

export function createEditor(root, config, options = {}) {
  const { format, units = {}, kinds, connect, modes = [], buttons: extraButtons = [], strings = {} } = config;
  if (!format?.id || !kinds || !config.draw) throw new Error("createEditor: config needs format, kinds and draw");
  const same = format.same ?? jsonSame, names = Object.keys(kinds), sel = defineSelection(names);
  // The grid: units.grid is the full step; units.grids lists the steps the Grid cell cycles through (default: half, full).
  const grids = units.grid ? (units.grids ?? [units.grid / 2, units.grid]) : [];
  let grid = units.grid ?? 0;
  const snap = (d) => (grid ? d.map((v) => Math.round(v / grid) * grid) : d);
  const providers = names.map((k) => ({
    hits: kinds[k].hits && ((d, p, c) => kinds[k].hits(d, p, c).map((h) => ({ kind: k, ...h }))),
    inBox: kinds[k].inBox && ((d, b, c) => ({ [k]: kinds[k].inBox(d, b, c) })),
  }));
  const bus = emitter({ origin: format.id }), events = changes(bus, format.id);
  const stops = [];
  const on = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); stops.push(() => target.removeEventListener(type, fn, opts)); };

  const home = config.defaultMode ?? null;   // the mode Escape and a second click on a mode button return to
  let modeArgs = null, doc = format.newDoc(), selection = sel.none(), mode = home, spaceHeld = false, clip = null, pastes = 0, destroyed = false;
  let panes = null;   // the rail and flyout (shell/panes.js), once mounted
  const flags = {};   // the toggle buttons' state, by id
  let titleShow = () => {};
  const cache = new Map(), history = createHistory({ same });
  const gesture = createGesture({ history, getDoc: () => doc, setDoc: (d) => { doc = d; render(); }, equal: same });

  // ---- the page: the shared shell (SHELL1.3): toolbar groups, rail and flyout panes, one viewport section, status bar ----
  const d = root.ownerDocument, win = d.defaultView;
  const make = (tag, props = {}) => Object.assign(d.createElement(tag), props);
  const shellCfg = config.shell ?? {}, view = shellCfg.view ?? "blocks", label = shellCfg.label ?? "Editor";
  const classes = ["fe-editor", ...String(options.className ?? "").split(/\s+/).filter(Boolean)];
  for (const c of classes) root.classList?.add(c);
  const e2 = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const nameOf = (x) => strings[x.id] ?? x.label ?? x.id;
  const ICON_OF = { select: "select", port: "port", connect: "wire", undo: "undo", redo: "redo", remove: "delete", open: "open", saveProject: "projectzip", saveJson: "save", copy: "copy", paste: "paste", exportWindow: "export", zoomOut: "zoomout", zoomIn: "zoomin", fit: "fit", help: "help" };
  const TOP_OF = { arc: "arc" };
  /** A command button: an icon with its name as tooltip and accessible name, or its text when no icon is drawn for it. */
  const cmdHtml = (id, text, { title, pressed, key, iconless, family, art } = {}) => {   // art: a symbol drawn above the text
    const icon = !iconless && (ICONS[ICON_OF[id]] ?? TOP_ICONS[TOP_OF[id]]), tip = (title ? `${text}. ${title}` : text) + (key ? ` (${key.toUpperCase()})` : "");
    return `<button type="button" class="btn btn-sm fe-btn${art ? " fe-part" : ""}" data-cmd="${e2(id)}"${family ? ' data-family="1" aria-haspopup="dialog"' : ""} data-tip="${e2(tip)}" aria-label="${e2(text)}"${pressed === undefined ? "" : ' aria-pressed="false"'}${key ? ` aria-keyshortcuts="${e2(key.toUpperCase())}"` : ""}>${icon ? `<svg class="fe-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${icon}</svg>` : art ? `${art}<span>${e2(text)}</span>` : e2(text)}</button>`;
  };
  const pressedAttr = (x) => (x.toggle || x.pressed ? false : undefined);
  const inSymbols = (m) => !!m.pane;   // a mode that places something: its button lives in the Symbols pane only
  const toolbar = new Map();
  const put = (name, html) => { if (!toolbar.has(name)) toolbar.set(name, []); toolbar.get(name).push(html); };
  for (const m of modes) if (!inSymbols(m)) put(m.group ?? "Tool", cmdHtml(m.id, nameOf(m), { title: m.title, pressed: false, key: m.key }));
  for (const x of extraButtons) if (!x.pane && !RAIL_CMD_IDS.includes(x.id)) put(x.group ?? "Edit", cmdHtml(x.id, nameOf(x), { title: x.title, pressed: pressedAttr(x) }));
  const hasExport = !!config.exports?.svg && options.actions !== false;   // the Export pane (Copy/Export buttons)
  const hasWindow = !!config.exports?.svg;   // the Export window: button, Ctrl+Enter, Keys row
  if (hasWindow) put("File", cmdHtml("exportWindow", EDITOR.export, { title: "Ctrl+Enter", key: "ctrl+enter" }));
  if (config.copy) put("Clipboard", cmdHtml("copy", EDITOR.copy) + cmdHtml("paste", EDITOR.paste));
  put("View", cmdHtml("zoomOut", EDITOR.zoomOut) + cmdHtml("zoomIn", EDITOR.zoomIn) + cmdHtml("fit", EDITOR.fit, { key: "f" }));
  const FILE = "File", END = new Set([FILE]);
  const order = ["Tool", "Edit", "Clipboard", "View", ...[...toolbar.keys()].filter((n) => !["Tool", "Edit", "Clipboard", "View", FILE].includes(n)), FILE];
  const groups = [];
  if (config.title) groups.push({ raw: `<div class="fe-name"><span class="fe-name-title"></span></div>` });
  for (const n of order) if (toolbar.has(n)) groups.push({ label: e2(n), html: toolbar.get(n).join(""), end: END.has(n) });
  groups.push({ label: EDITOR.help, html: cmdHtml("help", EDITOR.keys, { title: "?" }), end: true });

  const symbolModes = modes.filter(inSymbols);
  const paneBtns = extraButtons.filter((x) => x.pane === true);
  const paneDefs = [];
  // SHELL4: a pane may host controls: config.shell.controls = [{ pane, title, html(doc), onField, bypass }], pane -> section -> control. The pane is "symbols" (the States pane) or an info name.
  const controls = (shellCfg.controls ?? []).map((c, i) => ({ ...c, name: `ctl${i}` }));
  const ctlHtml = (pane) => controls.filter((c) => c.pane === pane).map((c) => `<section class="fe-controls" aria-label="${e2(c.title)}"><h3 class="fe-controls-title label-mono">${e2(c.title)}</h3><div class="fe-controls-body" data-ctl="${c.name}"></div></section>`).join("");
  const catalog = shellCfg.catalog, itemTile = (i) => { const m = modes.find((x) => x.id === i.mode); return cmdHtml(i.mode, i.label, { title: i.title, pressed: false, key: m?.key, iconless: true, family: i.family?.length, art: i.art }); };
  if (symbolModes.length && catalog?.length) paneDefs.push({ title: shellCfg.symbols ?? EDITOR.symbols, cls: "fe-pane fe-symbols-pane", views: [view], html: `<input type="search" class="fe-sym-search form-control form-control-sm" placeholder="${e2(shellCfg.search ?? "Search symbols")}" aria-label="${e2(shellCfg.search ?? "Search symbols")}"><div class="fe-sym-list"></div><div class="fe-sym-pop"></div>${ctlHtml("symbols")}` });
  else if (symbolModes.length) paneDefs.push({ title: shellCfg.symbols ?? EDITOR.symbols, cls: "fe-pane fe-symbols-pane", views: [view], html: `<div class="fe-symbols" role="group" aria-label="${e2(shellCfg.symbols ?? "Symbols")}">${symbolModes.map((m) => cmdHtml(m.id, nameOf(m), { title: m.title, pressed: false, key: m.key, iconless: true, art: m.art })).join("")}</div>${ctlHtml("symbols")}` });
  // A button with `pane: "<name>"` lives in a rail pane of its own (SHELL1.9: the Interface views), titled by config.shell.panes[name].
  for (const name of [...new Set(extraButtons.map((x) => x.pane).filter((p) => typeof p === "string"))]) {
    const title = shellCfg.panes?.[name] ?? name[0].toUpperCase() + name.slice(1);
    paneDefs.push({ title, cls: `fe-pane fe-${name}-pane`, views: [view], html: `<section class="fe-views" aria-label="${e2(title)}">${extraButtons.filter((x) => x.pane === name).map((x) => cmdHtml(x.id, nameOf(x), { title: x.title, pressed: pressedAttr(x), iconless: true })).join("")}</section>` });
  }
  const propsDef = ({ title: EDITOR.selection, cls: "fe-pane fe-selection-pane", views: [view], html: `<section class="fe-props" aria-label="${EDITORHTML.selection}">${paneBtns.length ? `<div class="fe-props-tools">${paneBtns.map((x) => cmdHtml(x.id, nameOf(x), { title: x.title, pressed: pressedAttr(x), iconless: true })).join("")}</div>` : ""}<div class="fe-props-body"></div></section>` });   // SHELL5: Selection is the right-docked props pane, not a flyout pane
  // SHELL1.10: read-only rail panes of the tool's own (FSM Tables): config.shell.info = { name: { title, html(doc) } }, redrawn when its text changes.
  const infos = Object.entries(shellCfg.info ?? {});
  for (const [name, x] of infos) paneDefs.push({ title: x.title, icon: x.icon, cls: `fe-pane fe-info-pane fe-${name}-pane`, views: [view], html: `<section class="fe-info-body" data-info="${e2(name)}" aria-label="${e2(x.title)}"></section>${ctlHtml(name)}` });
  if (hasExport) paneDefs.push({ title: EDITOR.export, cls: "fe-pane fe-export-pane", views: [view], name: "fe-doc", html: `<section class="fe-export-body" aria-label="${EDITORHTML.export}"></section>` });
  const toolCell = shellCfg.count ? [{ cls: "fe-sb-tool", text: shellCfg.count(doc) }] : [];
  const cells = [...toolCell, ...(grid ? [{ cls: "fe-sb-grid", text: `Grid ${grid}` }] : []), { cls: "fe-sb-zoom", text: "100%" }];
  const KEYS = [
    ...(shellCfg.keys ?? []),
    ...modes.filter((m) => m.key).map((m) => [m.key.toUpperCase(), `${nameOf(m)} tool`]),
    ["Ctrl+Z, Ctrl+Y", EDITOR.undoRedoCtrlShiftZ],
    ["Ctrl+C, Ctrl+X, Ctrl+V, Ctrl+A", EDITOR.copyCutPasteSelectAll],
    ["Ctrl+S", EDITOR.saveTheProjectAsA],
    ...(hasWindow ? [["Ctrl+Enter", EDITOR.openTheExportWindow]] : []),
    ["Delete, Backspace", EDITOR.deleteTheSelection],
    [EDITOR.arrowKeys, EDITOR.moveTheSelectionOneGrid],
    ["Shift+click", EDITOR.addToOrRemoveFrom],
    [EDITOR.dragOnEmptyCanvas, EDITOR.boxSelect],
    [EDITOR.mouseWheelAnd, EDITOR.zoom],
    [EDITOR.spaceDragMiddleButtonDrag, EDITOR.pan],
    ["F", EDITOR.fitTheDrawingInThe],
    [EDITOR.esc, EDITOR.cancelWhatYouAreDoing],
    ["Ctrl+B", EDITOR.showOrHideTheSide],
    ["?", EDITOR.showOrHideThisList],
  ];
  const stage = `<div class="fe-stage"><svg class="fe-canvas" tabindex="0" role="application" aria-label="${e2(label)}"><g class="fe-content"></g><g class="fe-overlay"></g></svg>${shellCfg.empty ? `<div class="fe-empty" hidden><h2>${e2(shellCfg.empty.title)}</h2><p>${e2(shellCfg.empty.hint)}</p>${shellCfg.empty.starter ? cmdHtml("starter", shellCfg.empty.starter.label) : ""}</div>` : ""}</div>`;
  const shell = createShell(root, { label, openable: !!shellCfg.openable, groups, panes: paneDefs, props: propsDef, sections: [{ name: "editor", html: stage }], status: { cells, keys: KEYS } }, { win, doc: d, embed: options.embed });
  if (classes.some((c) => /embedded/.test(c))) shell.el.setAttribute("data-embedded", "");
  const svg = shell.el.querySelector(".fe-canvas"), content = svg.querySelector(".fe-content"), overlay = svg.querySelector(".fe-overlay");
  const stageEl = svg.parentNode, paneEl = shell.el.querySelector(".fe-props-body"), statusEl = shell.statusEl;
  const starterBtn = shell.el.querySelector('.fe-empty [data-cmd="starter"]');   // config.shell.empty.starter = { label, build(doc), message }: an example, one Undo step
  const infoEls = new Map(infos.map(([name]) => [name, shell.el.querySelector(`[data-info="${name}"]`)])), infoShown = new Map();
  const ctlEls = new Map(controls.map((c) => [c.name, shell.el.querySelector(`[data-ctl="${c.name}"]`)]));
  const cmds = new Map([...shell.el.querySelectorAll("[data-cmd]")].map((b) => [b.dataset.cmd, b]));
  const modeButtons = new Map(modes.map((m) => [m.id, cmds.get(m.id)]));
  const barButtons = new Map(extraButtons.map((x) => [x.id, cmds.get(x.id)]));
  for (const x of extraButtons) if (RAIL_CMD_IDS.includes(x.id) && !x.pane && !x.enabled) { const b = cmds.get(x.id); if (b) b.disabled = false; }   // SHELL3: the rail's control is on for a command the tool has
  /**
   * BUG27: a host that docks this editor's panes (the Workbench) moves each pane's contents out of the pane and the shell, so an
   * event on them never bubbles to either. A pane's listener is therefore also put on the pane's own parts; one event runs it once.
   */
  const seen = new WeakMap();
  const listenPane = (pane, type, fn) => {
    const once = (e) => { const done = seen.get(fn) ?? seen.set(fn, new WeakSet()).get(fn); if (done.has(e)) return; done.add(e); fn(e); };
    on(pane, type, once);
    for (const part of [...(pane.children ?? [])]) if (part.tagName?.toLowerCase() !== "summary") on(part, type, once);
  };
  let symbolsUi = null;   // the Symbols pane's catalog (symbols-pane.js): its tiles are redrawn by the search box and the accordion
  if (catalog?.length) {
    const symPane = shell.el.querySelector(".fe-symbols-pane"), symParts = [...symPane.children];   // BUG27: the parts are kept, for a host moves them out of the pane
    const refresh = () => { for (const b of symParts.flatMap((c) => [...c.querySelectorAll("[data-cmd]")])) { modeButtons.set(b.dataset.cmd, b); b.setAttribute("aria-pressed", String(b.dataset.cmd === mode)); } };
    symbolsUi = mountSymbols(symPane, { catalog, tile: itemTile, place: (m, args) => setMode(m, args), rendered: refresh, listen: listenPane });
  }
  const gridCell = shell.el.querySelector(".fe-sb-grid"), zoomCell = shell.el.querySelector(".fe-sb-zoom"), toolCellEl = shell.el.querySelector(".fe-sb-tool");
  let fitScale = 0, shownTool = "";
  const zoomText = () => `${Math.round(100 * (fitScale || camera.cam.scale) / camera.cam.scale)}%`;
  // The dot grid (units.dots), spaced and coloured as the schematic editor's: one dot per grid step. A CSS background of the
  // canvas, so the drawing's DOM and the exports never hold it.
  let gridView = null, wiring = null, hover = null;
  function layGrid(box = gridView, scaleNow = camera.cam.scale) {
    gridView = box;
    if (!units.dots || !grid || !box) return;
    const k = scaleNow, s = grid / k, r = Math.max(DOT_R / k, 0.6);
    svg.setAttribute("style", `background-image: radial-gradient(circle, var(--fig-grid, var(--role-rule)) ${r}px, transparent ${r}px); background-size: ${s}px ${s}px; background-position: ${-box.x / k - s / 2}px ${-box.y / k - s / 2}px`);
  }
  const camera = createCamera(svg, { scale: units.scale ?? 1, margin: units.margin ?? 4, onApply: (box, cam) => { if (zoomCell) zoomCell.textContent = zoomText(); layGrid(box, cam.scale); } });
  const fitView = () => { camera.fit(fitBox()); fitScale = camera.cam.scale; if (zoomCell) zoomCell.textContent = zoomText(); };
  const statusLine = createStatus(statusEl, { alert: true, onSay: ({ text, error }) => bus.emit("status", { text, error }) });
  let sayTimer = null;
  const say = (text, error = false) => {   // messages fade after 6 s; an error stays until the next message
    statusLine.say(text, error);
    if (sayTimer) { win?.clearTimeout?.(sayTimer); sayTimer = null; }
    if (!error && text && win?.setTimeout) { const rev = statusLine.revision; sayTimer = win.setTimeout(() => { if (rev === statusLine.revision) statusLine.say(""); }, 6000); }
  };
  function setMode(id, args = null) {
    wiring = hover = null;
    mode = id ?? home; modeArgs = id ? args : null;
    for (const [k, b] of modeButtons) b?.setAttribute("aria-pressed", String(k === mode));
    svg.dataset.mode = mode ?? "";
    if (starterBtn) starterBtn.hidden = mode !== home;   // with a tool on, a click there is the tool's
    if (config.onMode) config.onMode(mode, say);
  }
  function syncBar() {
    for (const x of extraButtons) {
      const b = barButtons.get(x.id);
      if (!b) continue;
      if (x.toggle) b.setAttribute("aria-pressed", String(!!flags[x.id]));
      else if (x.pressed) b.setAttribute("aria-pressed", String(!!x.pressed(buttonCtx())));
      if (x.enabled) b.disabled = !x.enabled(buttonCtx());
    }
    const t = shellCfg.count?.(doc) ?? "";
    if (toolCellEl && t !== shownTool) { shownTool = t; toolCellEl.textContent = t; }
  }
  setMode(null);

  // ---- wire-style connect (connect.wire): click a port, the rubber follows the pointer, click the other; drag works too ----
  function cancelWire() { if (!wiring) return false; wiring = hover = null; return true; }
  const toGrid = (p) => (grid ? p.map((v) => Math.round(v / grid) * grid) : p.map(Math.round));
  /** End the wire on empty canvas at p, where the tool allows it (connect.freeAt); a wire that began free needs a port. */
  function endFree(p) {
    const { from, via } = wiring, to = from.free ? null : connect.freeAt?.(doc, p, { mode });
    if (!to) { if (strings.connectMiss) say(strings.connectMiss); return; }
    wiring = hover = null;
    join(from, to, via);
  }
  function addCorner(p) {
    const q = toGrid(p), last = wiring.via[wiring.via.length - 1];
    if (!last || last[0] !== q[0] || last[1] !== q[1]) wiring.via.push(q);
    else if (connect.freeAt) { wiring.via.pop(); endFree(p); render(); return; }   // the same spot twice (a double click) ends the wire there
    overlay.innerHTML = overlayMarkup();
  }
  function join(from, to, via = []) {
    const r = connect.join(doc, from, to, via);
    if (r.error) { say(r.error, true); render(); } else { commit(r.doc, r.message); if (r.selection) select(r.selection); }
  }

  // ---- typesetting: one chain, so an export can wait for everything asked so far ----
  const needed = () => config.texNeeded?.(doc) ?? [];
  const untypeset = (dc) => (config.texNeeded?.(dc) ?? []).filter((t) => !cache.get(t)?.ok).length;
  const queue = createTypesetQueue({ needed, cache, redraw: () => render() });
  let running = Promise.resolve();
  const ready = () => (running = running.then(queue).catch(() => {}));

  // ---- drawing ----
  const fitBox = () => units.fit?.(doc) ?? { min: [0, 0], max: [100, 100] };
  const paneState = { key: null };
  function overlayMarkup() {
    const g = gesture.ctx, px = camera.cam.scale;
    let out = "";
    if (gesture.kind === "box" && g.end) {
      const r = boxRect(g.start, g.end);
      out += `<rect class="fe-rubber" x="${r.min[0]}" y="${r.min[1]}" width="${r.max[0] - r.min[0]}" height="${r.max[1] - r.min[1]}" fill="none" stroke="currentColor" stroke-dasharray="${4 * px} ${3 * px}" stroke-width="${px}"/>`;
    }
    const link = wiring ?? (gesture.kind === "connect" ? g : null);
    if (link?.at) {
      const path = connect.wire && connect.rubber?.(doc, link.from, link.at, link.to, link.via ?? []);
      const [x, y] = link.from.p;
      if (connect.wire) out += `<path class="fe-rubber fe-wire" d="${path || `M ${x} ${y} L ${link.at[0]} ${link.at[1]}`}" fill="none" stroke="currentColor" stroke-dasharray="${4 * px} ${3 * px}" stroke-width="${1.5 * px}"/>`;
      else out += `<line class="fe-rubber" x1="${x}" y1="${y}" x2="${link.at[0]}" y2="${link.at[1]}" stroke="currentColor" stroke-width="${px}"/>`;
    }
    for (const { from, to } of (gesture.kind === "move" && g.guides) || []) out += `<line class="fe-guide" x1="${from[0]}" y1="${from[1]}" x2="${to[0]}" y2="${to[1]}" stroke="currentColor" stroke-dasharray="${6 * px} ${3 * px}" stroke-width="${px}"/>`;
    const snapOn = connect?.wire ? (link ? link.to : hover) : null;
    if (snapOn) out += `<circle class="fe-snap" cx="${snapOn.p[0]}" cy="${snapOn.p[1]}" r="${SNAP_PX * px}" fill="none" stroke="currentColor" stroke-width="${1.5 * px}"/>`;
    const one = single();
    for (const h of one && kinds[one.kind].handles?.(doc, one.id) || []) {
      out += `<rect class="fe-handle" data-handle="${h.name}" x="${h.p[0] - HANDLE_PX * px / 2}" y="${h.p[1] - HANDLE_PX * px / 2}" width="${HANDLE_PX * px}" height="${HANDLE_PX * px}" fill="currentColor"/>`;
    }
    return out;
  }
  // RAIL2: config.railMenus(doc, selection) -> { key, html, values }: selects shown as menus in the top rail (ui-select, data-field, no text but the menu's own).
  const menuState = {}, menuEl = config.railMenus && shell.toolbar ? d.createElement("div") : null;
  if (menuEl) {
    menuEl.setAttribute("class", "fe-group fe-rail-menus"); menuEl.setAttribute("role", "group"); menuEl.setAttribute("aria-label", EDITOR.machineMenus);
    const end = shell.toolbar.querySelector(".fe-rail-ctl");
    shell.toolbar.append(menuEl);
    if (end) shell.toolbar.append(end);
    shell.toolbar.watchGroup?.(menuEl);   // the right group stays last (append moves it)
  }
  const emptyEl = shell.el.querySelector(".fe-empty");   // SHELL1.12: config.shell.empty = { title, hint, is(doc) }; gone at the first item
  function render() {
    if (destroyed) return;
    if (emptyEl) emptyEl.hidden = !shellCfg.empty.is(doc);
    content.innerHTML = config.draw(doc, { selection, cache, scale: camera.cam.scale, mode });
    overlay.innerHTML = overlayMarkup();
    if (config.pane) renderPane(paneEl, config.pane(doc, selection), paneState);
    if (menuEl) renderPane(menuEl, config.railMenus(doc, selection), menuState);
    for (const [name, x] of [...infos, ...controls.map((c) => [c.name, c])]) { const el = infoEls.get(name) ?? ctlEls.get(name), html = x.html(doc, { linked: !options.embed }); if (el && infoShown.get(name) !== html) { infoShown.set(name, html); el.innerHTML = html; hydrateSelects(el, el.ownerDocument); } }
    syncBar();
    titleShow();
  }
  const single = () => {
    const picked = names.flatMap((k) => selection[k].map((id) => ({ kind: k, id })));
    return picked.length === 1 ? picked[0] : null;
  };

  // ---- document changes ----
  const store = createStore({ key: options.storage ? `${options.storage}${format.storageName ?? format.id}` : null, onFail: () => say(strings.storageFailed ?? EDITOR.couldNotSaveToThis, true) });
  function changed() {
    wiring = hover = null;   // the port under the wire may be gone
    const live = Object.fromEntries(names.map((k) => [k, (id) => kinds[k].list(doc).includes(id)]));
    const next = sel.prune(selection, live);
    if (!sel.equal(next, selection)) { selection = next; bus.emit("selection", { selection }); }
    store.schedule(() => format.serialize(doc));
    events.report(format.id, undefined, () => format.serialize(doc));
    render();
    if (needed().some((t) => !cache.has(t) || cache.get(t).retry)) ready();
  }
  /** One edit, one Undo step. */
  function commit(next, message, bypass = false) {
    if (same(next, doc)) return false;
    if (!bypass && config.guard) {   // FSM2.9: a tool may ask first ({ ask, doc }: the question, and the edit to make if the answer is yes)
      const g = config.guard(doc, next);
      if (g) {
        const ask = options.confirm ?? (win?.confirm ? (q) => win.confirm(q) : () => true);
        if (!ask(g.ask)) { if (g.declined) say(g.declined); render(); return false; }
        next = g.doc;
      }
    }
    history.record(doc, next); doc = next;
    if (message) say(message);
    changed();
    return true;
  }
  const select = (next) => { selection = next; bus.emit("selection", { selection }); if (sel.total(next)) panes?.openSelectionPane(); panes?.selectionChanged(sel.total(next)); render(); };
  function step(to) {
    if (to === null) return false;
    const from = doc; doc = to;
    const r = config.onStep?.(from, to);   // BDHOT1: an edit that also changed data outside the document takes that back too
    if (r?.message) say(r.message, r.error);
    changed();
    return true;
  }
  const undo = () => step(history.undo(doc)), redo = () => step(history.redo(doc));
  const moveSelected = (base, delta, info) => names.reduce((dc, k) => (selection[k].length ? kinds[k].move(dc, selection[k], delta, info) : dc), base);
  const removeSelected = () => names.reduce((dc, k) => (selection[k].length && kinds[k].remove ? kinds[k].remove(dc, selection[k]) : dc), doc);
  const modeCtx = () => ({ doc, commit, say, select, setMode, snap, selection, args: modeArgs });
  const buttonCtx = () => ({
    ...modeCtx(), flags, root, canUndo: history.canUndo, canRedo: history.canRedo, undo, redo, remove: () => actions.delete(),
    load: (fmt, text) => api.load(fmt, text), save: () => format.serialize(doc), download, exports: exp, guard, fileName: stem,
    ready, commands: () => commands,
  });

  // ---- alignment guides: config.align = { kind, box(doc, id) -> { min, max } } ----
  /** The drag's own box and the boxes in view it may line up with; null when this drag is not of that kind. */
  function alignment(base, top) {
    const a = config.align, ids = a && top?.kind === a.kind ? selection[a.kind] : [];
    if (!ids.length) return null;
    const v = camera.box(), shownBox = (b) => b.max[0] >= v.x && b.min[0] <= v.x + v.w && b.max[1] >= v.y && b.min[1] <= v.y + v.h;
    const box = (dc) => around(ids.map((id) => a.box(dc, id)));
    return { box, others: kinds[a.kind].list(base).filter((id) => !ids.includes(id)).map((id) => a.box(base, id)).filter(shownBox) };
  }
  /** Double-click: select what is there, open its pane and put the cursor in the pane field config.rename(doc, hit) names. */
  function rename(p) {
    const top = hitAt(providers, doc, p, { cache })[0], name = top && config.rename?.(doc, top);
    if (!name) return;
    select(sel.only(top.kind, top.id));
    const focus = () => { const el = paneEl.querySelector(`[data-field="${name}"]`); el?.focus?.(); el?.select?.(); };
    // A closed pane's field takes no focus, so the pane opens first: the shell's own, or the host's that borrowed its contents (hosted.js dockPanes).
    const host = shell.right?.contains(paneEl) ? null : paneEl.closest?.("details");
    if (host && !host.open) { host.addEventListener("toggle", focus, { once: true }); host.open = true; return; }   // the host's rail shows it on the same event
    if (!host) panes?.props?.toggle(true);
    focus();
  }

  // ---- pointer ----
  const at = (e) => camera.toWorld(e);
  on(svg, "pointerdown", (e) => {
    svg.focus?.();
    const p = at(e);
    if (e.button === 1 || spaceHeld) { gesture.begin("pan", null, { x: e.clientX, y: e.clientY }); svg.dataset.pan = "drag"; svg.setPointerCapture?.(e.pointerId); return; }
    if (e.button) return;
    if (wiring && e.button === 0) {   // the second click of a wire
      const to = connect.portAt(doc, p, { mode, over: true });
      if (!to) {
        if (connect.corners) addCorner(p);   // as the schematic's wires: a click off a port is a corner
        else if (strings.connectMiss) say(strings.connectMiss);
        return;
      }
      const { from, via } = wiring; wiring = hover = null; join(from, to, via); render(); return;
    }
    svg.setPointerCapture?.(e.pointerId);
    const m = modes.find((x) => x.id === mode);
    if (m?.down && m.down(modeCtx(), p, e) !== false) return;   // a mode with no `down`, or one returning false, leaves the press to the default handling
    const port = connect?.portAt(doc, p, { mode, selection }) ?? connect?.freeAt?.(doc, p, { mode, start: true });
    if (port) { gesture.begin("connect", null, { from: port, at: p, to: null, screen: [e.clientX, e.clientY], moved: false, shift: e.shiftKey }); hover = null; render(); return; }
    const one = single(), px = camera.cam.scale;
    const grab = one && (kinds[one.kind].handles?.(doc, one.id) ?? []).find((h) => within(p, { min: [h.p[0] - HANDLE_PX * px, h.p[1] - HANDLE_PX * px], max: [h.p[0] + HANDLE_PX * px, h.p[1] + HANDLE_PX * px] }));
    if (grab) { gesture.begin("resize", doc, { ...one, handle: grab.name, start: p }); return; }
    const top = hitAt(providers, doc, p, { cache })[0];
    if (top) {
      const wasSelected = sel.has(selection, top.kind, top.id);
      if (e.shiftKey) selection = sel.toggle(selection, top.kind, top.id);
      else if (!wasSelected) selection = sel.only(top.kind, top.id);
      bus.emit("selection", { selection });
      gesture.begin("move", doc, { start: p, screen: [e.clientX, e.clientY], moved: false, top, wasSelected, shift: e.shiftKey });
    } else {
      const base = e.shiftKey ? selection : sel.none();
      if (!e.shiftKey) { selection = base; bus.emit("selection", { selection }); }
      gesture.begin("box", null, { start: p, screen: [e.clientX, e.clientY], base, end: null });
    }
    render();
  });
  on(svg, "pointermove", (e) => {
    if (!gesture.active && connect?.wire) {
      const p = at(e), port = connect.portAt(doc, p, { mode, selection, over: !!wiring });
      if (wiring) { wiring.at = p; wiring.to = port; overlay.innerHTML = overlayMarkup(); return; }
      if (port || hover) { hover = port; overlay.innerHTML = overlayMarkup(); }
    }
    if (!gesture.active) { const h = mode === home ? hitAt(providers, doc, at(e), { cache })[0] : null; svg.dataset.hit = h?.kind ?? ""; return; }
    const g = gesture.ctx, p = at(e);
    switch (gesture.kind) {
      case "pan": { const [dx, dy] = panDelta(g, e.clientX, e.clientY); camera.panBy(dx, dy); break; }
      case "move":
        if (!g.moved && !exceeds(g.screen, [e.clientX, e.clientY], DRAG_PX)) return;
        g.moved = true;
        {
          const al = alignment(gesture.base, g.top), snapped = moveDelta(g.start, p, snap);
          const reach = Math.min(SNAP_PX * camera.cam.scale, grid ? grid / 2 : Infinity);   // never past a grid step: only a line off the grid pulls
          const delta = al ? alignDelta(al.box(gesture.base), al.others, moveDelta(g.start, p), snapped, reach) : snapped;
          const next = moveSelected(gesture.base, delta, { p, start: g.start, top: g.top });
          g.guides = al ? alignLines(al.box(next), al.others) : null;
          gesture.preview(next);
        }
        break;
      case "resize": gesture.preview(kinds[g.kind].resize(gesture.base, g.id, g.handle, moveDelta(g.start, p, snap), { shift: e.shiftKey, ctrl: e.ctrlKey || e.metaKey, flags })); break;
      case "box": {
        if (!g.end && !exceeds(g.screen, [e.clientX, e.clientY], DRAG_PX)) return;
        g.end = p;
        selection = sel.union(g.base, { ...sel.none(), ...inBoxOf(providers, doc, boxRect(g.start, p), { cache }) });
        render();
        break;
      }
      case "connect": g.moved ||= exceeds(g.screen, [e.clientX, e.clientY], DRAG_PX); g.at = p; g.to = connect.portAt(doc, p, { mode, over: true }); render(); break;
    }
  });
  on(svg, "pointerup", () => {
    if (!gesture.active) return;
    const { kind, ctx, changed: did } = gesture.end();
    if (kind === "pan") svg.dataset.pan = spaceHeld ? "held" : "";
    if (kind === "connect") {
      if (!ctx.moved && ctx.from.soft) {   // a press on a port that is only a click: select what is there (BUG17)
        const top = hitAt(providers, doc, ctx.at, { cache })[0];
        return select(!top ? sel.none() : ctx.shift ? sel.toggle(selection, top.kind, top.id) : sel.only(top.kind, top.id));
      }
      if (connect.wire && !ctx.moved) { wiring = { from: ctx.from, at: ctx.at, to: null, via: [] }; render(); return; }   // a click: the wire stays on the pointer
      if (!ctx.to && !ctx.from.free) ctx.to = connect.freeAt?.(doc, ctx.at, { mode }) ?? null;
      if (!ctx.to) { if (strings.connectMiss) say(strings.connectMiss); render(); return; }
      join(ctx.from, ctx.to);
    } else if (did) changed();
    else if (kind === "move" && !ctx.moved && config.click) { render(); config.click(modeCtx(), { p: ctx.start, top: ctx.top, wasSelected: ctx.wasSelected, shift: ctx.shift }); }
    else render();
    if (kind === "box") bus.emit("selection", { selection });
  });
  on(svg, "pointercancel", () => { if (gesture.cancel()) render(); svg.dataset.pan = spaceHeld ? "held" : ""; });
  on(svg, "contextmenu", (e) => { if (cancelWire()) { e.preventDefault?.(); render(); } });
  if (config.rename) {   // two clicks in one place. Not "dblclick": the first press redraws what was pressed, and the browser then sends neither click nor dblclick
    let press = null, last = null;
    const near = (a, b) => !!a && !!b && !exceeds(a.at, b.at, DRAG_PX);
    on(svg, "pointerdown", (e) => { press = mode === home && !e.button && !e.shiftKey && !spaceHeld ? { at: [e.clientX, e.clientY], t: e.timeStamp ?? Date.now() } : last = null; });
    on(svg, "pointerup", (e) => {
      const now = press; press = null;
      if (!now || mode !== home || wiring || !near(now, { at: [e.clientX, e.clientY] })) { last = null; return; }
      if (near(last, now) && now.t - last.t <= DOUBLE_MS) { last = null; rename(at(e)); } else last = now;
    });
    on(svg, "pointercancel", () => { press = last = null; });
  }
  on(svg, "wheel", (e) => { e.preventDefault?.(); camera.zoomAt(e.deltaY > 0 ? WHEEL_FACTOR : 1 / WHEEL_FACTOR, e); });

  // ---- keys ----
  const actions = {
    undo, redo,
    selectAll: () => select(Object.fromEntries(names.map((k) => [k, kinds[k].list(doc)]))),
    copy: () => { if (config.copy && sel.total(selection)) { clip = config.copy(doc, selection); pastes = 0; } },
    // Cut is copy then delete, one Undo step. A paste lands one grid step further down and right each time (a cut pastes first in place).
    cut: () => { if (!config.copy || !sel.total(selection)) return; clip = config.copy(doc, selection); pastes = -1; actions.delete(); },
    paste: () => {
      if (!clip || !config.paste) return;
      pastes += 1;
      const step = (units.grid || 1) * pastes, r = config.paste(doc, clip, { offset: [step, step], n: pastes });
      if (r && commit(r.doc)) select(r.selection);
    },
    duplicate: () => {   // config.duplicate: a copy one grid step away, selected; the clipboard keeps what it had
      if (gesture.active) return;
      const step = units.grid || 1, r = sel.total(selection) ? config.paste(doc, config.copy(doc, selection), { offset: [step, step], n: 1 }) : null;
      if (!r) { if (strings.duplicateNone) say(strings.duplicateNone); } else if (commit(r.doc, strings.duplicated)) select(r.selection);
    },
    starter: () => {
      const s = shellCfg.empty?.starter;
      if (!s || !shellCfg.empty.is(doc) || !commit(s.build(doc), s.message)) return;
      fitView(); render(); svg.focus?.({ preventScroll: true });
    },
    grid: () => { if (!grids.length) return; grid = grids[(grids.indexOf(grid) + 1) % grids.length]; if (gridCell) gridCell.textContent = `Grid ${grid}`; layGrid(); say(`Grid ${grid}`); },
    save: () => commands.saveProject(),
    export: () => commands.exportWindow(), exportWindow: () => commands.exportWindow(),   // Ctrl+Enter; the toolbar button
    delete: (e) => {
      if (e?.key === "Backspace" && wiring?.via.length) { wiring.via.pop(); render(); return; }   // takes back one corner
      if (cancelWire()) { render(); return; }
      if (!sel.total(selection)) return;
      const first = names.find((k) => selection[k].length);
      commit(removeSelected(), strings.removed?.[first]);
    },
    escape: () => { if (cancelWire() || gesture.cancel()) render(); else if (mode !== home) setMode(null); else select(sel.none()); },
    zoomIn: () => camera.zoomAt(1 / WHEEL_FACTOR), zoomOut: () => camera.zoomAt(WHEEL_FACTOR), fit: () => fitView(),
    move: (a) => commit(moveSelected(doc, a.dir.map((v) => v * (grid || 1)))),
    pan: (a) => camera.panBy(-a.by[0], -a.by[1]),
  };
  const keys = {
    handle: (a, e) => (typeof a === "string" ? actions[a](e) : actions[a.action](a, e)),
    letter: (e) => {
      if (e.key === "?") { shell.keys.toggle(); return; }
      if (e.key === "Enter" && wiring && connect.freeAt) { endFree(wiring.at); render(); return; }   // as the schematic: Enter ends the wire where it is
      const m = modes.find((x) => x.key && x.key === e.key.toLowerCase());
      if (m && !e.ctrlKey && !e.metaKey) setMode(m.id);
      else config.key?.(e, { ...modeCtx(), setMode });
    },
    ctx: () => ({ selected: sel.total(selection) > 0, duplicate: !!config.duplicate }),
    space: (held) => { spaceHeld = held; if (!gesture.active) svg.dataset.pan = held ? "held" : ""; },
  };
  stops.push(bindKeys(root, keys));
  /** A button that its own click turned off or took away drops the focus to the page, where no key is heard: the canvas takes it. */
  const keepKeys = (b) => {
    const at = svg.ownerDocument?.activeElement;
    if ((b.disabled || b.isConnected === false) && (!at || at === b || at === svg.ownerDocument.body)) svg.focus?.({ preventScroll: true });
  };
  const clicked = new WeakSet();   // BUG27: the shell and a docked pane's parts both hear a click; it runs once
  const onCommandClick = (e) => {   // every command button: toolbar, Symbols pane, Selection pane
    if (clicked.has(e)) return;
    clicked.add(e);
    const b = e.target?.closest?.("[data-cmd]");
    if (!b || b.disabled) return;
    const id = b.dataset.cmd, m = modes.find((x) => x.id === id), x = extraButtons.find((y) => y.id === id);
    if (m) setMode(mode === m.id ? null : m.id);
    else if (x?.toggle) { flags[x.id] = !flags[x.id]; syncBar(); }
    else if (x) x.run(buttonCtx());
    else if (id === "help") shell.keys.toggle();
    else if (actions[id]) actions[id]();
    keepKeys(b);
  };
  on(shell.el, "click", onCommandClick);
  for (const pane of shell.el.querySelectorAll?.(".fe-pane") ?? []) listenPane(pane, "click", onCommandClick);
  on(zoomCell, "click", () => fitView());
  if (gridCell) { on(gridCell, "click", () => actions.grid()); gridCell.setAttribute("data-tip", EDITOR.gridStepClickToChange); }   // the zoom cell resets to Fit
  if (menuEl) stops.push(onFieldChange(menuEl, (name, value) => {
    const next = config.onField(doc, name, value, selection);
    if (!next) return;
    if (isFieldResult(next)) { if (commit(next.doc) && next.selection) select(next.selection); } else commit(next);
  }));
  if (config.pane) stops.push(onFieldChange(paneEl, (name, value, target) => {
    const next = config.onField(doc, name, value, selection);
    if (!next) return;
    if (next.error && isFieldResult(next)) {   // refused: say why and put the field back
      say(next.message, true);
      const values = config.pane(doc, selection).values ?? {};
      if (name in values) target.value = values[name];
      return;
    }
    if (isFieldResult(next)) { if (commit(next.doc) && next.selection) select(next.selection); } else commit(next);   // {doc, selection}: a rename keeps its selection
  }));
  // FSM2.9: an info pane may take edits (a field changed, a button pressed); `bypass: true` skips the tool's guard (the pane that holds the source).
  for (const [name, x] of [...infos, ...controls.map((c) => [c.name, c])]) {
    const el = infoEls.get(name) ?? ctlEls.get(name);
    if (!el || !(x.onField || x.onAction)) continue;
    const apply = (r) => { if (r?.doc) commit(r.doc, r.message, !!x.bypass); else if (r) commit(r, undefined, !!x.bypass); };
    if (x.onField) stops.push(onFieldChange(el, (field, value, target) => apply(x.onField(doc, field, value, { ...(target?.dataset ?? {}) }))));
    if (x.onAction) on(el, "click", (e) => { const b = e.target?.closest?.("[data-action]"); if (b) apply(x.onAction(doc, b.dataset.action, { ...b.dataset }, paneCtx())); });
  }
  if (config.onAction) {   // a pane button: `data-action` names it, and the rest of its `data-*` come as `args`
    const click = (e) => {
      const el = e.target?.closest?.("[data-action]");
      if (!el) return;
      const r = config.onAction(doc, el.dataset.action, { ...el.dataset }, selection);
      if (r?.doc) commit(r.doc, r.message); else if (r?.message) say(r.message, r.error);
      keepKeys(el);
    };
    on(paneEl, "click", click);
  }
  if (config.title) {   // the project name in the bar, renamed in place (shell.js editableName)
    const el = shell.el.querySelector(".fe-name-title");
    const show = () => { el.textContent = config.title.get(doc); };
    show();
    editableName(el, { get: () => config.title.get(doc), set: (name) => { commit(config.title.set(doc, name)); show(); } });
    titleShow = show;
  }

  // ---- files and exports ----
  const stem = () => config.fileStem?.(doc) ?? format.id;
  const download = (data, name, type) => {
    const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type }));
    const a = make("a", { href: url, download: name });
    d.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const exp = createExports(config.exports, { ready, doc: () => doc, untypeset, name: stem, tool: format.id, cache,
    unnamed: () => [config.fileStem?.(format.newDoc()) ?? format.id, "untitled"].includes(stem()) });
  // FSM2.10: what a rail pane's buttons get besides the document: the status line, the file writer, the export gate and the project ZIP.
  const paneCtx = () => ({ linked: !options.embed, say, download, settled: exp.settled, exportAll: async () => (await exp.project()).bytes, name: stem });
  if (config.exports?.svg && options.actions !== false) exp.mount(shell.el.querySelector(".fe-export-body"), config.outputLabel ? () => config.outputLabel(doc) : strings.output ?? EDITOR.diagram, { embed: options.embed });
  // The Export window (SHELL1.5): built when first opened. Figures (SVG, PNG, slide frame) and Project (ZIP), named <id>_<kind>.
  let exportWinNode = null;
  const exportWin = () => exportWinNode ??= createExportWindow({
    root, buttonClass: "btn btn-sm fe-btn", status: (m, err) => say(m, err),
    provider: coreExportProvider({ exports: exp, id: stem, kind: config.exportKind ?? format.id, download }),
  });
  const guard = (fn) => async () => { try { return await fn(); } catch (e) { say(e.message, true); } };
  const commands = {
    new: () => { history.record(doc, format.newDoc()); doc = format.newDoc(); select(sel.none()); changed(); fitView(); },
    undo, redo, grid: actions.grid, fit: actions.fit, zoomIn: actions.zoomIn, zoomOut: actions.zoomOut,
    export: guard(async () => download(await exp.svg(), `${stem()}.svg`, "image/svg+xml")),
    exportPng: guard(async () => download(await exp.png(), `${stem()}.png`, "image/png")),
    exportWindow: () => { if (hasWindow) exportWin().open({ target: "figures" }); },
    saveProject: guard(async () => download((await exp.project()).bytes, `${stem()}.zip`, "application/zip")),
  };

  // ---- start ----
  const saved = store.read();
  // A saved document that will not open (damaged, or from a newer version) is moved aside before anything can write over it.
  if (saved) { try { doc = format.parse(saved); } catch (e) { const key = store.setAside(saved); say(fillKey(key ? SHARED.savedAside : SHARED.savedBlocked, { key, message: e.message }), true); } }
  stops.push(store.attach(d.defaultView, d));
  camera.applyCamera();
  fitView();
  const railKey = `${options.embed ? "embed/" : ""}fe-rail/${format.id}`;
  const rail = normalizeRail((() => { try { return JSON.parse(win?.localStorage?.getItem(railKey) ?? "null") ?? undefined; } catch { return undefined; } })());
  const saveRail = () => { try { win?.localStorage?.setItem(railKey, JSON.stringify(rail)); } catch { /* the layout is not kept */ } };
  panes = shell.mountPanes({ rail, getView: () => view, sheet: false, save: saveRail, onRefit: () => { if (camera.isFitted()) { camera.refit(); fitScale = camera.cam.scale; } }, selectionPane: shell.el.querySelector(".fe-right .fe-selection-pane") });
  panes.railShow();
  // BDHOT1: a host may move toolbar buttons to its own bar, out of the root (figure-editor lendToolbar): each keeps its click, and the
  // editor's keys while it has the focus. Bound here, once the rail's Open is in the toolbar. Space presses the button; Ctrl+S is the host's.
  for (const b of shell.toolbar?.querySelectorAll?.("[data-cmd]") ?? []) {
    on(b, "click", onCommandClick);
    stops.push(bindKeys(b, { ...keys, skip: (e) => root.contains(b) || e.key === " " || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") }));
  }
  shell.life.observe(new ResizeObserver(() => { const fitted = camera.isFitted(); camera.applyCamera(); if (fitted) { camera.refit(); fitScale = camera.cam.scale; } }), stageEl);
  render();
  if (needed().length) ready();

  const api = {
    load(fmt, text) {
      if (fmt !== format.id) throw new Error(`this editor does not load "${fmt}" (it loads: ${format.id})`);
      events.loading(format.id, () => {
        const next = format.parse(String(text));
        doc = next; history.clear(); selection = sel.none(); changed();
      });
      fitView();
      return shown();
    },
    save(fmt) {
      if (fmt !== format.id) throw new Error(`this editor does not save "${fmt}" (it saves: ${format.id})`);
      return format.serialize(doc);
    },
    undo, redo,
    get canUndo() { return history.canUndo; }, get canRedo() { return history.canRedo; },   // BUG41: the rail's Undo/Redo enabled state
    on: bus.on, off: bus.off,
    command(name, args) {
      if (!commands[name]) throw new Error(`no command "${name}" (commands: ${Object.keys(commands).join(", ")})`);
      return commands[name](args);
    },
    commands: () => Object.keys(commands),
    panes: () => (panes ? panes.listedNow().map((p) => ({ key: p.key, title: p.title })) : []),
    destroy() {
      if (destroyed) return;
      store.stop();
      destroyed = true;
      for (const stop of stops.splice(0)) stop();
      if (sayTimer) win?.clearTimeout?.(sayTimer);
      shell.destroy();
      for (const c of classes) root.classList?.remove(c);
      root.replaceChildren();
    },
    /** For the tool that mounts it, and for tests: the current document, the typeset ready promise, the exports. */
    get doc() { return doc; },
    get selection() { return selection; },
    ready, exports: exp, say, select, commit,
    /** Draw again: something the pane shows changed outside the document. */
    refresh() { if (!destroyed) render(); },
  };
  if (options.initial) api.load(options.initial.format, options.initial.text);
  return api;
}
