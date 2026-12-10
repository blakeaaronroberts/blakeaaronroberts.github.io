// The shared editor (EC1.7): createEditor(root, config, options) puts the core parts together from one configuration and
// returns the methods interface 1 needs (tools/shared/src/tool.js). The seam is documented in README.md. Idle until a tool
// (EC1.8, the Block Diagram) mounts it. DOM use is small: createElement, a <svg>, listeners; no layout code.

import { changes, emitter, shown } from "../tool.js";
import { createHistory } from "../history.js";
import { createCamera, WHEEL_FACTOR } from "./camera.js";
import { defineSelection } from "./selection.js";
import { boxRect, createGesture, exceeds, moveDelta, panDelta } from "./gesture.js";
import { hitAt, inBoxOf, within } from "./hit.js";
import { onFieldChange, renderPane } from "./pane.js";
import { editableName } from "../shell.js";
import { createTypesetQueue } from "./typeset.js";
import { bindKeys } from "./keys.js";
import { createStore } from "./store.js";
import { createExports } from "./exports.js";

const SVG = "http://www.w3.org/2000/svg";
const DRAG_PX = 3, HANDLE_PX = 6;
/** onField may return the next document, or {doc, selection} (the selection to hold after the edit, as a rename needs). */
const isFieldResult = (r) => typeof r === "object" && r !== null && "doc" in r && "selection" in r;
const jsonSame = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);

export function createEditor(root, config, options = {}) {
  const { format, units = {}, kinds, connect, modes = [], buttons: extraButtons = [], strings = {} } = config;
  if (!format?.id || !kinds || !config.draw) throw new Error("createEditor: config needs format, kinds and draw");
  const same = format.same ?? jsonSame, names = Object.keys(kinds), sel = defineSelection(names);
  const grid = units.grid ?? 0, snap = (d) => (grid ? d.map((v) => Math.round(v / grid) * grid) : d);
  const providers = names.map((k) => ({
    hits: kinds[k].hits && ((d, p, c) => kinds[k].hits(d, p, c).map((h) => ({ kind: k, ...h }))),
    inBox: kinds[k].inBox && ((d, b, c) => ({ [k]: kinds[k].inBox(d, b, c) })),
  }));
  const bus = emitter({ origin: format.id }), events = changes(bus, format.id);
  const stops = [];
  const on = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); stops.push(() => target.removeEventListener(type, fn, opts)); };

  const home = config.defaultMode ?? null;   // the mode Escape and a second click on a mode button return to
  let doc = format.newDoc(), selection = sel.none(), mode = home, spaceHeld = false, clip = null, destroyed = false;
  const flags = {};   // the toggle buttons' state, by id
  let titleShow = () => {};
  const cache = new Map(), history = createHistory({ same });
  const gesture = createGesture({ history, getDoc: () => doc, setDoc: (d) => { doc = d; render(); }, equal: same });

  // ---- the page ----
  const d = root.ownerDocument;
  const make = (tag, props = {}) => Object.assign(d.createElement(tag), props);
  const bar = make("div", { className: "fe-editor-bar" }), paneEl = make("div", { className: "fe-editor-pane" });
  const svg = d.createElementNS(SVG, "svg"), content = d.createElementNS(SVG, "g"), overlay = d.createElementNS(SVG, "g");
  const box = make("div", { className: "fe-editor-canvas-box" });   // the output actions are placed in it, over the canvas
  const status = make("p", { className: "fe-editor-status", role: "status" });
  svg.setAttribute("class", "fe-editor-canvas"); svg.setAttribute("tabindex", "0");
  svg.append(content, overlay);
  box.append(svg);
  const classes = ["fe-editor", ...String(options.className ?? "").split(/\s+/).filter(Boolean)];
  for (const c of classes) root.classList?.add(c);
  root.replaceChildren(bar, paneEl, box, status);
  const camera = createCamera(svg, { scale: units.scale ?? 1, margin: units.margin ?? 4 });
  const say = (text, error = false) => { status.textContent = text; status.dataset.error = String(error); bus.emit("status", { text, error }); };
  function setMode(id) {
    mode = id ?? home;
    for (const [k, b] of modeButtons) b.setAttribute("aria-pressed", String(k === mode));
    svg.dataset.mode = mode ?? "";
    if (config.onMode) config.onMode(mode, say);
  }

  // ---- the bar: a title to rename, then modes and buttons, in groups when they name one ----
  const groups = new Map();
  const place = (node, name) => {
    if (!name) { bar.append(node); return; }
    if (!groups.has(name)) { const g = make("div", { className: "fe-group" }); g.setAttribute("role", "group"); g.setAttribute("aria-label", name); groups.set(name, g); bar.append(g); }
    groups.get(name).append(node);
  };
  const barButton = (id, label, title) => {
    const b = make("button", { type: "button", className: "btn btn-sm fe-btn", textContent: label });
    if (title) b.title = title;
    return b;
  };
  const modeButtons = new Map(modes.map((m) => {
    const b = barButton(m.id, strings[m.id] ?? m.label ?? m.id, m.title);
    b.addEventListener("click", () => setMode(mode === m.id ? null : m.id));
    place(b, m.group);
    return [m.id, b];
  }));
  const barButtons = new Map(extraButtons.map((x) => {
    const b = barButton(x.id, strings[x.id] ?? x.label ?? x.id, x.title);
    if (x.toggle) { b.setAttribute("aria-pressed", "false"); b.addEventListener("click", () => { flags[x.id] = !flags[x.id]; syncBar(); }); }
    else b.addEventListener("click", () => x.run(buttonCtx()));
    place(b, x.group);
    return [x.id, b];
  }));
  function syncBar() {
    for (const x of extraButtons) {
      const b = barButtons.get(x.id);
      if (x.toggle) b.setAttribute("aria-pressed", String(!!flags[x.id]));
      if (x.enabled) b.disabled = !x.enabled(buttonCtx());
    }
  }
  setMode(null);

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
    if (gesture.kind === "connect" && g.at) {
      const [x, y] = g.from.p;
      out += `<line class="fe-rubber" x1="${x}" y1="${y}" x2="${g.at[0]}" y2="${g.at[1]}" stroke="currentColor" stroke-width="${px}"/>`;
    }
    const one = single();
    for (const h of one && kinds[one.kind].handles?.(doc, one.id) || []) {
      out += `<rect class="fe-handle" data-handle="${h.name}" x="${h.p[0] - HANDLE_PX * px / 2}" y="${h.p[1] - HANDLE_PX * px / 2}" width="${HANDLE_PX * px}" height="${HANDLE_PX * px}" fill="currentColor"/>`;
    }
    return out;
  }
  function render() {
    if (destroyed) return;
    content.innerHTML = config.draw(doc, { selection, cache, scale: camera.cam.scale, mode });
    overlay.innerHTML = overlayMarkup();
    if (config.pane) renderPane(paneEl, config.pane(doc, selection), paneState);
    syncBar();
    titleShow();
  }
  const single = () => {
    const picked = names.flatMap((k) => selection[k].map((id) => ({ kind: k, id })));
    return picked.length === 1 ? picked[0] : null;
  };

  // ---- document changes ----
  const store = createStore({ key: options.storage ? `${options.storage}${format.storageName ?? format.id}` : null, onFail: () => say(strings.storageFailed ?? "Could not save to this browser.", true) });
  function changed() {
    const live = Object.fromEntries(names.map((k) => [k, (id) => kinds[k].list(doc).includes(id)]));
    const next = sel.prune(selection, live);
    if (!sel.equal(next, selection)) { selection = next; bus.emit("selection", { selection }); }
    store.schedule(() => format.serialize(doc));
    events.report(format.id, undefined, () => format.serialize(doc));
    render();
    if (needed().some((t) => !cache.has(t) || cache.get(t).retry)) ready();
  }
  /** One edit, one Undo step. */
  function commit(next, message) {
    if (same(next, doc)) return false;
    history.record(doc, next); doc = next;
    if (message) say(message);
    changed();
    return true;
  }
  const select = (next) => { selection = next; bus.emit("selection", { selection }); render(); };
  function step(from) { if (from === null) return false; doc = from; changed(); return true; }
  const undo = () => step(history.undo(doc)), redo = () => step(history.redo(doc));
  const moveSelected = (base, delta, info) => names.reduce((dc, k) => (selection[k].length ? kinds[k].move(dc, selection[k], delta, info) : dc), base);
  const removeSelected = () => names.reduce((dc, k) => (selection[k].length && kinds[k].remove ? kinds[k].remove(dc, selection[k]) : dc), doc);
  const modeCtx = () => ({ doc, commit, say, select, setMode, snap, selection });
  const buttonCtx = () => ({
    ...modeCtx(), flags, root, canUndo: history.canUndo, canRedo: history.canRedo, undo, redo, remove: () => actions.delete(),
    load: (fmt, text) => api.load(fmt, text), save: () => format.serialize(doc), download, exports: exp, guard, fileName: stem,
    ready, commands: () => commands,
  });

  // ---- pointer ----
  const at = (e) => camera.toWorld(e);
  on(svg, "pointerdown", (e) => {
    svg.focus?.();
    const p = at(e);
    if (e.button === 1 || spaceHeld) { gesture.begin("pan", null, { x: e.clientX, y: e.clientY }); svg.setPointerCapture?.(e.pointerId); return; }
    if (e.button) return;
    svg.setPointerCapture?.(e.pointerId);
    const m = modes.find((x) => x.id === mode);
    if (m?.down && m.down(modeCtx(), p, e) !== false) return;   // a mode with no `down`, or one returning false, leaves the press to the default handling
    const port = connect?.portAt(doc, p, { mode });
    if (port) { gesture.begin("connect", null, { from: port, at: p, to: null }); render(); return; }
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
    if (!gesture.active) return;
    const g = gesture.ctx, p = at(e);
    switch (gesture.kind) {
      case "pan": { const [dx, dy] = panDelta(g, e.clientX, e.clientY); camera.panBy(dx, dy); break; }
      case "move":
        if (!g.moved && !exceeds(g.screen, [e.clientX, e.clientY], DRAG_PX)) return;
        g.moved = true;
        gesture.preview(moveSelected(gesture.base, moveDelta(g.start, p, snap), { p, start: g.start, top: g.top }));
        break;
      case "resize": gesture.preview(kinds[g.kind].resize(gesture.base, g.id, g.handle, moveDelta(g.start, p, snap), { shift: e.shiftKey, flags })); break;
      case "box": {
        if (!g.end && !exceeds(g.screen, [e.clientX, e.clientY], DRAG_PX)) return;
        g.end = p;
        selection = sel.union(g.base, { ...sel.none(), ...inBoxOf(providers, doc, boxRect(g.start, p), { cache }) });
        render();
        break;
      }
      case "connect": g.at = p; g.to = connect.portAt(doc, p, { mode, over: true }); render(); break;
    }
  });
  on(svg, "pointerup", () => {
    if (!gesture.active) return;
    const { kind, ctx, changed: did } = gesture.end();
    if (kind === "connect") {
      if (!ctx.to) { if (strings.connectMiss) say(strings.connectMiss); render(); return; }
      const r = connect.join(doc, ctx.from, ctx.to);
      if (r.error) { say(r.error, true); render(); } else { commit(r.doc, r.message); if (r.selection) select(r.selection); }
    } else if (did) changed();
    else if (kind === "move" && !ctx.moved && config.click) { render(); config.click(modeCtx(), { p: ctx.start, top: ctx.top, wasSelected: ctx.wasSelected, shift: ctx.shift }); }
    else render();
    if (kind === "box") bus.emit("selection", { selection });
  });
  on(svg, "pointercancel", () => { if (gesture.cancel()) render(); });
  on(svg, "wheel", (e) => { e.preventDefault?.(); camera.zoomAt(e.deltaY > 0 ? WHEEL_FACTOR : 1 / WHEEL_FACTOR, e); });

  // ---- keys ----
  const actions = {
    undo, redo,
    selectAll: () => select(Object.fromEntries(names.map((k) => [k, kinds[k].list(doc)]))),
    copy: () => { if (config.copy) clip = config.copy(doc, selection); },
    paste: () => { const r = clip && config.paste?.(doc, clip); if (r && commit(r.doc)) select(r.selection); },
    save: () => commands.saveProject(),
    delete: () => {
      if (!sel.total(selection)) return;
      const first = names.find((k) => selection[k].length);
      commit(removeSelected(), strings.removed?.[first]);
    },
    escape: () => { if (gesture.cancel()) render(); else if (mode !== home) setMode(null); else select(sel.none()); },
    zoomIn: () => camera.zoomAt(1 / WHEEL_FACTOR), zoomOut: () => camera.zoomAt(WHEEL_FACTOR), fit: () => camera.fit(fitBox()),
    move: (a) => commit(moveSelected(doc, a.dir.map((v) => v * (grid || 1)))),
    pan: (a) => camera.panBy(-a.by[0], -a.by[1]),
  };
  stops.push(bindKeys(root, {
    handle: (a, e) => (typeof a === "string" ? actions[a]() : actions[a.action](a, e)),
    letter: (e) => {
      const m = modes.find((x) => x.key && x.key === e.key.toLowerCase());
      if (m && !e.ctrlKey && !e.metaKey) setMode(m.id);
      else config.key?.(e, { ...modeCtx(), setMode });
    },
    ctx: () => ({ selected: sel.total(selection) > 0 }),
    space: (held) => { spaceHeld = held; },
  }));
  if (config.pane) stops.push(onFieldChange(paneEl, (name, value) => {
    const next = config.onField(doc, name, value, selection);
    if (!next) return;
    if (isFieldResult(next)) { if (commit(next.doc) && next.selection) select(next.selection); } else commit(next);   // {doc, selection}: a rename keeps its selection
  }));
  if (config.onAction) {   // a pane button: `data-action` names it, and the rest of its `data-*` come as `args`
    const click = (e) => {
      const el = e.target?.closest?.("[data-action]");
      if (!el) return;
      const r = config.onAction(doc, el.dataset.action, { ...el.dataset }, selection);
      if (r?.doc) commit(r.doc, r.message);
    };
    on(paneEl, "click", click);
  }
  if (config.title) {   // the project name in the bar, renamed in place (shell.js editableName)
    const el = make("span", { className: "fe-name-title" });
    const show = () => { el.textContent = config.title.get(doc); };
    show();
    editableName(el, { get: () => config.title.get(doc), set: (name) => { commit(config.title.set(doc, name)); show(); } });
    const wrap = make("div", { className: "fe-name" }); wrap.append(el);
    bar.prepend(wrap);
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
  const exp = createExports(config.exports, { ready, doc: () => doc, untypeset, name: stem, tool: format.id, cache });
  if (config.exports?.svg && options.actions !== false) exp.mount(svg, config.outputLabel ? () => config.outputLabel(doc) : strings.output ?? "Diagram");
  const guard = (fn) => async () => { try { return await fn(); } catch (e) { say(e.message, true); } };
  const commands = {
    new: () => { history.record(doc, format.newDoc()); doc = format.newDoc(); select(sel.none()); changed(); camera.fit(fitBox()); },
    undo, redo, fit: actions.fit, zoomIn: actions.zoomIn, zoomOut: actions.zoomOut,
    export: guard(async () => download(await exp.svg(), `${stem()}.svg`, "image/svg+xml")),
    exportPng: guard(async () => download(await exp.png(), `${stem()}.png`, "image/png")),
    saveProject: guard(async () => download((await exp.project()).bytes, `${stem()}.zip`, "application/zip")),
  };

  // ---- start ----
  const saved = store.read();
  if (saved) { try { doc = format.parse(saved); } catch { /* a bad saved file starts empty */ } }
  stops.push(store.attach(d.defaultView, d));
  camera.applyCamera();
  camera.fit(fitBox());
  render();
  if (needed().length) ready();

  const api = {
    load(fmt, text) {
      if (fmt !== format.id) throw new Error(`this editor does not load "${fmt}" (it loads: ${format.id})`);
      events.loading(format.id, () => {
        const next = format.parse(String(text));
        doc = next; history.clear(); selection = sel.none(); changed();
      });
      camera.fit(fitBox());
      return shown();
    },
    save(fmt) {
      if (fmt !== format.id) throw new Error(`this editor does not save "${fmt}" (it saves: ${format.id})`);
      return format.serialize(doc);
    },
    undo, redo,
    on: bus.on, off: bus.off,
    command(name, args) {
      if (!commands[name]) throw new Error(`no command "${name}" (commands: ${Object.keys(commands).join(", ")})`);
      return commands[name](args);
    },
    commands: () => Object.keys(commands),
    panes: () => [],
    destroy() {
      if (destroyed) return;
      store.stop();
      destroyed = true;
      for (const stop of stops.splice(0)) stop();
      for (const c of classes) root.classList?.remove(c);
      root.replaceChildren();
    },
    /** For the tool that mounts it, and for tests: the current document, the typeset ready promise, the exports. */
    get doc() { return doc; },
    get selection() { return selection; },
    ready, exports: exp, say, select, commit,
  };
  if (options.initial) api.load(options.initial.format, options.initial.text);
  return api;
}
