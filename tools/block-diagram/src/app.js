// The Block Diagram page: toolbar, canvas, sidebar. The document, drawing and exports are in doc.js and draw.js (no DOM);
// this file only reads pointer and keyboard input and writes the page. Undo, the project name, Copy/Export and the
// project ZIP are the suite's shared ones (tools/shared/src).
import { createHistory } from "../../shared/src/history.js";
import { editableName } from "../../shared/src/shell.js";
import { projectSlug } from "../../shared/src/projectname.js";
import { mountOutputActions } from "../../shared/src/output-actions.js";
import { pngOfPx } from "../../shared/src/svg-png.js";
import { buildProject, openProject } from "../../shared/src/project.js";
import * as D from "./doc.js";
import { diagramBody, diagramSvg, exportFormats, outputName, texNeeded } from "./draw.js";
import { typesetAll } from "../../schematic-editor/src/index.js";

export const STRINGS = {
  select: "Select", port: "Add port", connect: "Connect", undo: "Undo", redo: "Redo", remove: "Delete",
  scaleAll: "Scale all", scaleAllTitle: "Drag a handle to resize every block together (Shift does the same while held)",
  open: "Open", saveProject: "Save project", saveJson: "Save file",
  place: (s) => `Place ${s}`,
  hintSelect: "Click a shape button, then click the canvas to place it. Drag a block to move it; drag a handle to resize. Click a selected block's edge to add a port.",
  hintPort: "Click the edge of a block to add a port.",
  hintConnect: "Drag from one port to another to join them.",
  none: "Nothing selected. Select a block or an edge to edit its labels.",
};

const SHAPE_NAMES = { square: "Square", circle: "Circle", triangle: "Triangle", rounded: "Rounded box", diamond: "Diamond" };
const W = 1200, H = 800;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

export function mount(root, options = {}) {
  const key = options.storage ? `${options.storage}source` : null;
  const store = () => { try { return globalThis.localStorage; } catch { return null; } };
  const listeners = { change: [], status: [] };
  const emit = (k, v) => { for (const f of listeners[k]) f(v); };

  let doc = D.newDoc("Block diagram"), selection = {}, tool = "select", armed = null, scaleAll = false, drag = null, quiet = false;
  const typeset = new Map();   // TeX to the typeset glyphs (MathJax 4, once per distinct label)
  const h = createHistory({ same });
  try { const saved = key && store()?.getItem(key); if (saved) doc = D.parse(saved); } catch { /* a bad saved file starts empty */ }

  root.replaceChildren();
  const status = el("p", { className: "bd-status label-mono", role: "status" });
  status.setAttribute("aria-live", "polite");
  const say = (text, error = false) => { status.textContent = text; status.dataset.error = String(error); emit("status", { text, error }); };

  // ---- toolbar ----
  const title = el("span", { className: "fe-name-title", textContent: doc.title });
  const btn = (label, onclick, props = {}) => el("button", { type: "button", className: "btn btn-sm fe-btn", textContent: label, onclick, ...props });
  const group = (label, ...nodes) => { const g = el("div", { className: "fe-group" }, ...nodes); g.setAttribute("role", "group"); g.setAttribute("aria-label", label); return g; };
  const toolBtns = Object.fromEntries(["select", "port", "connect"].map((t) => [t, btn(STRINGS[t], () => setTool(t), { "aria-pressed": "false" })]));
  const shapeBtns = Object.fromEntries(D.SHAPES.map((s) => [s, btn(SHAPE_NAMES[s], () => { armed = armed === s ? null : s; setTool("select", true); syncBar(); say(armed ? STRINGS.place(SHAPE_NAMES[s]) : STRINGS.hintSelect); }, { "aria-pressed": "false", title: STRINGS.place(SHAPE_NAMES[s]) })]));
  const undoBtn = btn(STRINGS.undo, () => api.undo()), redoBtn = btn(STRINGS.redo, () => api.redo()), delBtn = btn(STRINGS.remove, () => removeSelection());
  const scaleBtn = btn(STRINGS.scaleAll, () => { scaleAll = !scaleAll; syncBar(); }, { title: STRINGS.scaleAllTitle, "aria-pressed": "false" });
  const fileInput = el("input", { type: "file", accept: ".zip,.json,application/zip,application/json", hidden: true });
  fileInput.addEventListener("change", async () => { const f = fileInput.files[0]; fileInput.value = ""; if (f) await openFile(f); });
  const toolbar = el("div", { className: "fe-toolbar bd-toolbar" },
    el("div", { className: "fe-name" }, title),
    group("Tool", ...Object.values(toolBtns)), group("Shapes", ...Object.values(shapeBtns)),
    group("Edit", undoBtn, redoBtn, delBtn, scaleBtn),
    group("File", btn(STRINGS.open, () => fileInput.click()), btn(STRINGS.saveProject, () => saveProject()), btn(STRINGS.saveJson, () => download(D.serialize(doc), `${stem()}_block_diagram.json`, "application/json")), fileInput));
  toolbar.setAttribute("role", "toolbar"); toolbar.setAttribute("aria-label", "Block Diagram");
  const stem = () => projectSlug(doc.title);
  editableName(title, { get: () => doc.title, set: (name) => { const before = doc; doc = { ...doc, title: name }; title.textContent = name; h.record(before, doc); changed(); } });

  // ---- canvas and sidebar ----
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "bd-svg"); svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("role", "application"); svg.setAttribute("aria-label", "Block diagram canvas");
  const canvas = el("div", { className: "bd-canvas" }, svg);
  const side = el("aside", { className: "bd-side" }); side.setAttribute("aria-label", "Selected item");
  root.append(el("div", { className: options.embedded ? "bd bd-embedded" : "bd" }, toolbar, el("div", { className: "bd-body" }, canvas, side), status));
  const actions = mountOutputActions(canvas, {
    label: () => `${stem()}_block_diagram`,
    formats: {
      svg: async () => { await ready(); return exportFormats(() => doc, { stem: stem(), typeset }).svg(); },
      png: async () => { await ready(); return pngOfPx(diagramSvg(doc, { typeset })); },
      latex: () => exportFormats(() => doc, { stem: stem() }).latex(),
      markdown: () => exportFormats(() => doc, { stem: stem() }).markdown(),
    },
  });

  const syncBar = () => {
    for (const [t, b] of Object.entries(toolBtns)) b.setAttribute("aria-pressed", String(tool === t && !armed));
    for (const [s, b] of Object.entries(shapeBtns)) b.setAttribute("aria-pressed", String(armed === s));
    scaleBtn.setAttribute("aria-pressed", String(scaleAll));
    undoBtn.disabled = !h.canUndo; redoBtn.disabled = !h.canRedo;
    delBtn.disabled = !(selection.block || selection.edge);
    svg.dataset.tool = armed ? "place" : tool;
  };
  function setTool(t, keepArmed = false) { tool = t; if (!keepArmed) armed = null; syncBar(); render(); say(t === "port" ? STRINGS.hintPort : t === "connect" ? STRINGS.hintConnect : STRINGS.hintSelect); }

  function render() {
    const rubber = drag?.kind === "connect" && drag.to ? `<path class="bd-rubber" d="M${drag.from.at[0]},${drag.from.at[1]} L${drag.to[0]},${drag.to[1]}" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="4 3"/>` : "";
    svg.innerHTML = diagramBody(doc, { ink: "currentColor", selection, ports: tool !== "select", typeset }) + rubber;
    syncBar();
    if (texNeeded(doc).some((t) => !typeset.has(t))) ready().then((added) => { if (added) render(); });
  }
  /** Typeset the LaTeX labels the diagram has (MathJax loads on first use). Resolves true if something new was typeset. */
  let typesetting = Promise.resolve(false);
  function ready() {
    typesetting = typesetting.then(() => typesetAll(texNeeded(doc), typeset)).catch(() => false);
    return typesetting;
  }
  function changed() {
    try { if (key) store()?.setItem(key, D.serialize(doc)); } catch { /* storage is optional */ }
    if (!quiet) emit("change", { text: () => D.serialize(doc) });
    render();
  }
  /** One edit, one Undo step. */
  function commit(next, message) { if (same(next, doc)) return; h.record(doc, next); doc = next; if (message) say(message); changed(); }

  // ---- sidebar ----
  function field(label, props, onInput) {
    const input = el(props.tag ?? "input", { className: "form-control form-control-sm", ...props.attrs });
    if (props.options) for (const [v, t] of props.options) input.append(el("option", { value: v, textContent: t }));
    input.value = props.value ?? "";
    input.addEventListener("focus", () => h.begin(doc));
    input.addEventListener("input", () => { doc = onInput(input.value); changed(); });
    input.addEventListener("change", () => { h.end(doc); syncBar(); });
    return el("label", { className: "form-label" }, el("span", { className: "fe-grouplabel label-mono", textContent: label }), input);
  }
  function drawSide() {
    side.replaceChildren();
    const b = selection.block && D.block(doc, selection.block), e = selection.edge && D.edge(doc, selection.edge);
    if (b) {
      side.append(el("h2", { className: "bd-side-title label-mono", textContent: `${SHAPE_NAMES[b.shape]} ${b.id}` }),
        field("Name (inside)", { value: b.name }, (v) => D.setBlockField(doc, b.id, "name", v)),
        field("Tag (outside)", { value: b.tag }, (v) => D.setBlockField(doc, b.id, "tag", v)),
        field("Description (under the name)", { value: b.desc }, (v) => D.setBlockField(doc, b.id, "desc", v)),
        field("Link to child diagram", { value: b.link }, (v) => D.setBlockField(doc, b.id, "link", v)));
      for (const p of b.ports) side.append(el("div", { className: "bd-port-row" }, el("span", { textContent: `Port ${p.id}, side ${p.side.toUpperCase()}` }), btn("Remove", () => { commit(D.removePort(doc, b.id, p.id), "Port removed."); drawSide(); })));
    } else if (e) {
      const l = e.label ?? { text: "", mode: "text", t: 0.5 };
      side.append(el("h2", { className: "bd-side-title label-mono", textContent: `Edge ${e.id}` }),
        field("Arrows", { tag: "select", options: [["end", "Arrow at end"], ["start", "Arrow at start"], ["both", "Arrows at both ends"], ["none", "No arrows"]], value: e.arrows }, (v) => D.setEdge(doc, e.id, { arrows: v })),
        field("Label", { value: l.text }, (v) => D.setEdgeLabel(doc, e.id, { text: v })),
        field("Label is", { tag: "select", options: [["text", "Text"], ["tex", "LaTeX"]], value: l.mode }, (v) => D.edge(doc, e.id).label ? D.setEdgeLabel(doc, e.id, { mode: v }) : doc),
        field("Label position along the edge (%)", { attrs: { type: "range", min: 0, max: 100, step: 1 }, value: String(Math.round(l.t * 100)) }, (v) => D.edge(doc, e.id).label ? D.setEdgeLabel(doc, e.id, { t: Number(v) / 100 }) : doc));
    } else side.append(el("p", { className: "fe-hint", textContent: STRINGS.none }));
  }
  function select(next) { selection = next; drawSide(); render(); }
  function removeSelection() {
    if (selection.block) commit(D.removeBlock(doc, selection.block), "Block removed.");
    else if (selection.edge) commit(D.removeEdge(doc, selection.edge), "Edge removed.");
    select({});
  }

  // ---- pointer ----
  const pt = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); return [q.x, q.y]; };
  const snap = (v) => Math.round(v / D.GRID) * D.GRID;
  const blockAt = (at) => [...doc.blocks].reverse().find((b) => at[0] >= b.x - 4 && at[0] <= b.x + b.w + 4 && at[1] >= b.y - 4 && at[1] <= b.y + b.h + 4);

  svg.addEventListener("pointerdown", (e) => {
    const at = pt(e), t = e.target, port = t.closest?.("[data-port]"), handle = t.closest?.("[data-handle]");
    if (armed) { const r = D.addBlock(doc, armed, [at[0] - 40, at[1] - 30]); commit(r.doc, `${SHAPE_NAMES[armed]} placed.`); armed = null; select({ block: r.id }); return; }
    if (tool === "port") {
      for (const b of [...doc.blocks].reverse()) { const hit = D.nearestEdge(b, at); if (hit) { const r = D.addPort(doc, b.id, hit.side, hit.t); commit(r.doc, "Port added."); select({ block: b.id }); return; } }
      say("Click closer to a block's edge."); return;
    }
    if (tool === "connect") {
      if (port) { const b = D.block(doc, port.dataset.block); drag = { kind: "connect", fromRef: { block: b.id, port: port.dataset.port }, from: D.portPoint(doc, b.id, port.dataset.port), to: at }; svg.setPointerCapture(e.pointerId); render(); }
      else say("Start the edge on a port.");
      return;
    }
    if (handle && selection.block) { drag = { kind: "resize", id: selection.block, handle: handle.dataset.handle, start: at, before: doc, all: scaleAll || e.shiftKey, moved: false }; h.begin(doc); svg.setPointerCapture(e.pointerId); return; }
    const label = t.closest?.("[data-edge-label]");
    if (label) { select({ edge: label.dataset.edgeLabel }); drag = { kind: "label", id: label.dataset.edgeLabel, before: doc }; h.begin(doc); svg.setPointerCapture(e.pointerId); return; }
    const bl = t.closest?.("[data-block]"), blk = bl ? D.block(doc, bl.dataset.block) : null;
    if (blk) {
      const wasSelected = selection.block === blk.id;
      if (!wasSelected) select({ block: blk.id });
      drag = { kind: "move", id: blk.id, start: at, before: doc, edgeClick: wasSelected && D.nearestEdge(blk, at, 5), moved: false };
      h.begin(doc); svg.setPointerCapture(e.pointerId); return;
    }
    const ed = t.closest?.("[data-edge]");
    select(ed ? { edge: ed.dataset.edge } : {});
  });
  svg.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const at = pt(e);
    if (drag.kind === "connect") { drag.to = at; render(); return; }
    if (drag.kind === "label") { const ed = D.edge(drag.before, drag.id); doc = D.setEdgeLabel(drag.before, drag.id, { t: D.nearestT(D.edgePath(drag.before, ed), at) }); changed(); return; }
    const dx = at[0] - drag.start[0], dy = at[1] - drag.start[1];
    if (Math.hypot(dx, dy) < 3 && !drag.moved) return;
    drag.moved = true;
    if (drag.kind === "move") doc = D.moveBlock(drag.before, drag.id, snap(dx), snap(dy));
    else {
      const one = D.resizeBlock(drag.before, drag.id, drag.handle, dx, dy);
      if (drag.all) {
        const a = D.block(drag.before, drag.id), b = D.block(one, drag.id);
        const f = drag.handle.length === 1 && "ns".includes(drag.handle) ? b.h / a.h : b.w / a.w;
        doc = D.scaleAll(drag.before, f, [drag.handle.includes("w") ? a.x + a.w : a.x, drag.handle.includes("n") ? a.y + a.h : a.y]);
      } else doc = one;
    }
    changed();
  });
  const finish = (e) => {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.kind === "connect") {
      const over = document.elementFromPoint(e.clientX, e.clientY)?.closest?.("[data-port]");
      if (over && over.dataset.port !== d.fromRef.port) {
        try { const r = D.addEdge(doc, d.fromRef, { block: over.dataset.block, port: over.dataset.port }); commit(r.doc, "Edge added."); select({ edge: r.id }); return; }
        catch (err) { say(err.message, true); }
      } else say("Drop the edge on another port.");
      render(); return;
    }
    h.end(doc);
    if (d.kind === "move" && !d.moved && d.edgeClick) { const r = D.addPort(doc, d.id, d.edgeClick.side, d.edgeClick.t); commit(r.doc, "Port added."); drawSide(); }
    syncBar();
  };
  svg.addEventListener("pointerup", finish);
  svg.addEventListener("pointercancel", () => { if (!drag) return; const b = h.cancel(); drag = null; if (b) { doc = b; changed(); } });
  root.addEventListener("keydown", (e) => {
    if (/^(input|select|textarea)$/i.test(e.target.tagName)) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? api.redo() : api.undo(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); api.redo(); }
    else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); removeSelection(); }
    else if (e.key === "Escape") { armed = null; select({}); }
  });
  svg.tabIndex = 0;

  // ---- files ----
  function download(data, name, type) {
    const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type }));
    const a = el("a", { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    say(`Downloaded ${name}.`);
  }
  async function saveProject() {
    try {
      await ready();
      const { bytes } = await buildProject({ name: doc.title, tool: "block-diagram", files: [
        { path: "diagram.json", role: "diagram", data: D.serialize(doc) },
        { path: outputName(stem(), "svg"), role: "derived", data: diagramSvg(doc, { typeset }) }] });
      download(new Blob([bytes], { type: "application/zip" }), `${stem()}.zip`);
    } catch (err) { say(`Could not save the project: ${err.message}`, true); }
  }
  async function openFile(file) {
    try {
      let text;
      if (/\.zip$/i.test(file.name)) {
        const r = await openProject(new Uint8Array(await file.arrayBuffer()));
        if (!r.ok) throw new Error(r.problems.map((p) => p.message).join(" "));
        const bytes = r.files.get("diagram.json");
        if (!bytes) throw new Error("This project has no block diagram in it.");
        text = new TextDecoder().decode(bytes);
      } else text = await file.text();
      api.load("block-diagram", text);
      say(`Opened ${file.name}.`);
    } catch (err) { say(`Could not open ${file.name}: ${err.message}`, true); }
  }

  const api = {
    get doc() { return doc; },
    load(format, text) { doc = D.parse(text); h.clear(); selection = {}; quiet = true; title.textContent = doc.title; changed(); quiet = false; drawSide(); return { shown: true }; },
    save: () => D.serialize(doc),
    undo() { const p = h.undo(doc); if (p) { doc = p; selection = {}; title.textContent = doc.title; changed(); drawSide(); } },
    redo() { const n = h.redo(doc); if (n) { doc = n; selection = {}; title.textContent = doc.title; changed(); drawSide(); } },
    clear() { commit(D.newDoc(doc.title), "Cleared."); select({}); },
    exportSvg: async () => { await ready(); return diagramSvg(doc, { typeset }); },
    exportPng: async () => { await ready(); return pngOfPx(diagramSvg(doc, { typeset })); },
    stem,
    on: (k, f) => listeners[k]?.push(f), off: (k, f) => { const l = listeners[k]; const i = l?.indexOf(f) ?? -1; if (i >= 0) l.splice(i, 1); },
    destroy() { actions.destroy(); root.replaceChildren(); },
  };
  drawSide(); render(); say(STRINGS.hintSelect);
  return api;
}