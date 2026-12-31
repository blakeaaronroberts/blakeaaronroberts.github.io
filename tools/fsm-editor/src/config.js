// The FSM editor as a configuration of the shared editor core: what a state and an arc are, how a click finds them, what the
// modes and buttons do, the sidebar, and the exports. The page, pointer handling, history, autosave, typesetting queue and
// Copy/Export are tools/shared/src/editor. No DOM here except the file picker the Open button makes.
import { untangle } from "./layout.js";
import * as D from "./doc.js";
import { distToArc, geometry } from "./arcs.js";
import { arcTex, diagramBody, diagramSvg, labelBox, plainPack, typesetNeeded } from "./draw.js";
import { latexOf } from "./tables.js";
import { createOutputPane } from "./output.js";
import { createRun } from "./run.js";
import { extraFiles } from "./files.js";
import { convertLabel } from "./labels.js";
import { encodingPane, equationsPane, guard, machinePane, optionsPane, removeByPref, removingPane, setKind, tablesPane } from "./panes.js";
import { iconChoice, esc, field, group } from "../../shared/src/editor/pane.js";
import { within } from "../../shared/src/editor/hit.js";
import { projectSlug } from "../../shared/src/projectname.js";
import { openProject } from "../../shared/src/project.js";

export const STRINGS = {
  select: "Select", state: "State", arc: "Arc", undo: "Undo", redo: "Redo", remove: "Delete",
  open: "Open", saveProject: "Save project", saveJson: "Save file",
  hintSelect: "Choose State, then click the canvas to place a state. Drag a state to move it. Choose Arc, then drag from one state to another.",
  hintState: "Click the canvas to place a state.",
  hintArc: "Drag from one state to another to join them. Drop on the same state for a loop.",
  none: "Nothing selected. Select a state or an arc to edit it.",
  tooClose: "Too close to another state.",
  startArc: "Start the arc on a state.",
  copy: "Copy", paste: "Paste",
  tables: "Tables", stateEncoding: "State encoding", stateTransitions: "State transitions",
};

/** How near a click must be to a state or an arc, in px. */
export const STATE_PICK = 4, ARC_PICK = 6;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** The state under p (within its circle and a little more): { p: its centre, state } or null. */
function stateAt(doc, p) {
  let best = null;
  for (const s of doc.states) { const d = dist([s.x, s.y], p); if (d <= D.RADIUS + STATE_PICK && (!best || d < best.d)) best = { d, p: [s.x, s.y], state: s.id }; }
  return best && { p: best.p, state: best.state };
}

const state = {
  list: (d) => d.states.map((s) => s.id),
  hits: (d, p) => d.states.map((s) => ({ id: s.id, d: dist([s.x, s.y], p), part: "body" })).filter((h) => h.d <= D.RADIUS + STATE_PICK),
  inBox: (d, box) => d.states.filter((s) => within([s.x, s.y], box)).map((s) => s.id),
  move: (d, ids, [dx, dy]) => ids.reduce((acc, id) => D.moveState(acc, id, dx, dy), D.shiftCorners(d, ids, dx, dy)),
  remove: (d, ids) => ids.reduce((acc, id) => removeByPref(acc, id), d),
};

// An arc's route is worked out, never stored (arcs.js), so an arc cannot be moved: its states move it.
const arc = {
  list: (d) => d.arcs.map((a) => a.id),
  hits(d, p, ctx) {
    const geo = geometry(d), out = [];
    for (const a of d.arcs) {
      const g = geo.get(a.id);
      if (!g) continue;
      if (within(p, labelBox(g.label, arcTex(d, a), ctx?.cache, D.whenText(a.when)))) out.push({ id: a.id, d: 0, part: "label" });
      else { const dd = distToArc(g, p); if (dd <= ARC_PICK) out.push({ id: a.id, d: dd, part: "line" }); }
    }
    return out;
  },
  inBox(d, box) { const geo = geometry(d, D.RADIUS, { labels: false }); return d.arcs.filter((a) => geo.get(a.id)?.samples.every((q) => within(q, box))).map((a) => a.id); },
  move: (d) => d,
  remove: (d, ids) => ids.reduce((acc, id) => D.removeArc(acc, id), d),
  // The curve handle (FSM2.8): one square on the middle of the selected arc; dragging it sideways bends the arc (one Undo step per drag).
  // An arc with corners (BUG9) has a square on each corner instead.
  handles(d, id) {
    const via = D.arc(d, id)?.via;
    if (via?.length) return via.map((p, i) => ({ name: `corner${i}`, p }));
    const g = geometry(d, D.RADIUS, { labels: false }).get(id);
    return g && g.kind !== "loop" ? [{ name: "curve", p: g.handle }] : [];
  },
  resize(base, id, handle, [dx, dy]) {
    if (handle !== "curve") { const i = Number(handle.slice(6)), q = D.arc(base, id).via[i]; return D.moveCorner(base, id, i, [q[0] + dx, q[1] + dy]); }
    const g = geometry(base, D.RADIUS, { labels: false }).get(id);
    return g && g.kind !== "loop" ? D.setCurve(base, id, g.peak + dx * g.nrm[0] + dy * g.nrm[1]) : base;
  },
};

/** The state's symbol in the left pane: the circle it draws. */
const STATE_ART = '<svg class="fsm-art" width="40" height="40" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';

// BUG50, SHELL4: each rail pane carries its own line drawing (16-unit, 1.5 px stroke); the shared rail draws pane.icon first.
const ICON = {
  machine: '<rect x="2" y="3" width="12" height="10"/><circle cx="6" cy="8" r="2"/><path d="M8 8h4"/>',
  options: '<path d="M2 4h12M2 8h12M2 12h12"/><circle cx="5" cy="4" r="1.5"/><circle cx="11" cy="8" r="1.5"/><circle cx="7" cy="12" r="1.5"/>',
  encoding: '<path d="M2 4h3M7 4h1M10 4h4M2 8h1M5 8h4M11 8h3M2 12h4M8 12h2M12 12h2"/>',
  tables: '<rect x="2" y="3" width="12" height="10"/><path d="M2 7h12M2 10h12M7 3v10"/>',
  equations: '<path d="M3 5h4M3 9h4M10 3v10M10 8h4"/>',
  run: '<circle cx="8" cy="8" r="6"/><path d="M6.5 5.5l4 2.5-4 2.5z"/>',
  output: '<path d="M2 3h8v10H2zM10 8h4M12 6l2 2-2 2"/>',
};

const modes = [
  { id: "select", label: STRINGS.select, group: "Tool" },
  {
    id: "state", label: STRINGS.state, pane: true, key: "s", art: STATE_ART,
    down({ doc, commit, say, select }, p) {
      if (doc.states.some((s) => dist([s.x, s.y], p) < 2 * D.RADIUS)) { say(STRINGS.tooClose); return true; }
      const r = D.addState(doc, p);
      commit(r.doc, "State placed.");
      select({ state: [r.id], arc: [] });
      return true;
    },
  },
  {
    id: "arc", label: STRINGS.arc, group: "Tool", key: "w",
    down({ doc, say }, p) {
      if (stateAt(doc, p)) return false;   // the core starts the arc from this state
      say(STRINGS.startArc);
      return true;
    },
  },
];

// ---- the sidebar ----

const only = (sel) => ({
  state: sel.state.length === 1 && !sel.arc.length ? sel.state[0] : null,
  arc: !sel.state.length && sel.arc.length === 1 ? sel.arc[0] : null,
});
const LEVEL_OPTIONS = [["0", "0"], ["1", "1"], ["-", "- (either)"]];

// RAIL2: the selects of the side pane are menus in the top rail. Each keeps its data-field name, so onField and saved docs are unchanged.
const KIND_OPTIONS = [["moore", "Moore"], ["mealy", "Mealy"]], ENC_OPTIONS = [["binary", "Binary"], ["gray", "Gray"], ["one_hot", "One-hot"], ["user", "User"]];
const menu = (label, name, opts, value, icon = "output") => iconChoice(label, name, opts, icon, value);
/** The top rail's drop-downs for the machine and the selection. */
export function railMenus(doc, selection) {
  const one = only(selection), m = doc.machine, a = one.arc && D.arc(doc, one.arc), s = one.state && D.state(doc, one.state);
  let html = "", key = `m:${m.kind}:${m.outputs.join(",")}:${doc.states.map((x) => x.id).join(",")}`;
  const values = { kind: m.kind, reset: m.reset, encoding: m.encoding?.type ?? "binary" };
  html += menu("Type", "kind", KIND_OPTIONS, values.kind, "machine") + menu("Reset state", "reset", doc.states.map((x) => [x.id, x.id]), values.reset, "resetstate") + menu("Encoding", "encoding", ENC_OPTIONS, values.encoding, "encoding");
  const outs = (names, outputs) => names.map((n) => { values[`out:${n}`] = outputs?.[n] ?? "0"; return menu(n, `out:${n}`, LEVEL_OPTIONS, values[`out:${n}`]); }).join("");
  if (s && m.kind === "moore" && m.outputs.length) { key += `:s:${s.id}`; html += outs(m.outputs, s.outputs); }
  if (a) {
    key += `:a:${a.id}`; values.labelMode = a.labelMode ?? (Array.isArray(a.when) ? "vector" : "expression");
    html += menu("Label", "labelMode", [["expression", "Expression"], ["vector", "Input patterns"]], values.labelMode, "labelmode");
    if (m.kind === "mealy" && m.outputs.length) html += outs(m.outputs, a.outputs);
  }
  return { key, html, values };
}

function pane(doc, selection) {
  const one = only(selection), m = doc.machine, s = one.state && D.state(doc, one.state), a = one.arc && D.arc(doc, one.arc);
  if (s) {
    return {
      key: `state:${s.id}:${m.kind}:${m.outputs.join(",")}`,
      html: `<h2 class="fsm-side-title label-mono">State ${esc(s.id)}</h2>${field("Name", "name")}${field("Code", "code")}`,
      values: { name: s.id, code: D.codeOf(doc, s.id) },
    };
  }
  if (a) {
    return {
      key: `arc:${a.id}:${m.kind}:${m.outputs.join(",")}`,
      html: `<h2 class="fsm-side-title label-mono">Arc ${esc(a.from)} to ${esc(a.to)}</h2>${field("Condition", "when")}${a.from === a.to ? "" : field("Curve", "curve")}`,
      values: { when: D.whenText(a.when), curve: a.curve ?? "" },
    };
  }
  if (selection.state.length || selection.arc.length) return { key: "many", html: `<p class="fsm-hint">${esc(STRINGS.none)}</p>`, values: {} };
  return {
    key: `machine:${doc.states.map((x) => x.id).join(",")}`,
    html: `<h2 class="fsm-side-title label-mono">Machine</h2>${field("Inputs", "inputs")}${field("Outputs", "outputs")}<p class="fsm-hint">${esc(STRINGS.none)}</p>`,
    values: { inputs: m.inputs.join(", "), outputs: m.outputs.join(", ") },
  };
}

function onField(doc, name, value, selection) {
  const one = only(selection);
  const level = name.startsWith("out:") ? name.slice(4) : null;
  if (one.state) {
    if (name === "name") return D.renameState(doc, one.state, value);
    if (name === "code") return D.setCode(doc, one.state, value);
    return level ? D.setStateOutput(doc, one.state, level, value) : doc;
  }
  if (one.arc) {
    if (name === "when") return D.setWhen(doc, one.arc, value);
    if (name === "labelMode") return convertLabel(doc, one.arc, value);
    if (name === "curve") return D.setCurve(doc, one.arc, value);
    return level ? (value === "-" ? D.setArcDontCare(doc, one.arc, level, true) : D.setArcOutput(doc, one.arc, level, value)) : doc;
  }
  return D.setMachine(doc, name, value);
}

/** A rail pane as this editor's host answers it: a flag's button selects what it is about, and { refused } from a field says why and puts the field back. */
const wired = (pane, icon, host) => ({
  ...pane, icon,
  ...(pane.onField ? { onField(doc, name, value, data) { const r = pane.onField(doc, name, value, data); if (!r?.refused) return r; host.refuse?.(r.refused, name); return null; } } : {}),
  onAction(doc, action, data, ctx) {
    host.settle?.();
    if (action !== "flag") return pane.onAction?.(doc, action, data, ctx) ?? null;
    const arcs = data.arcs ? data.arcs.split(" ") : [];
    host.select?.({ state: arcs.length ? [] : [data.state], arc: arcs });
    return null;
  },
});

// ---- files ----

async function openFile(c, file) {
  try {
    let doc;
    if (/\.zip$/i.test(file.name)) {
      const r = await openProject(new Uint8Array(await file.arrayBuffer()));
      if (!r.ok) throw new Error(r.problems.map((p) => p.message).join(" "));
      const bytes = r.files.get("fsm.json"), side = r.files.get("fsm-layout.json"), opts = r.files.get("fsm-options.json"), dec = new TextDecoder();
      if (!bytes) throw new Error("This project has no state machine in it.");
      doc = D.readAny(dec.decode(bytes), side ? dec.decode(side) : "", opts ? dec.decode(opts) : "");
    } else doc = D.readAny(await file.text());
    c.load("fsm-diagram", D.serialize(doc));
    c.say(`Opened ${file.name}.`);
  } catch (err) { c.say(`Could not open ${file.name}: ${err.message}`, true); }
}

function pickFile(c) {
  const d = c.root.ownerDocument;
  let input = c.root.querySelector?.("input.fsm-file");
  if (!input) {
    input = Object.assign(d.createElement("input"), { type: "file", accept: ".zip,.json,application/zip,application/json", hidden: true, className: "fsm-file" });
    input.addEventListener("change", async () => { const f = input.files[0]; input.value = ""; if (f) await openFile(c, f); });
    c.root.append(input);
  }
  input.click();
}

const buttons = [
  { id: "undo", label: STRINGS.undo, group: "Edit", run: (c) => c.undo(), enabled: (c) => c.canUndo },
  { id: "redo", label: STRINGS.redo, group: "Edit", run: (c) => c.redo(), enabled: (c) => c.canRedo },
  { id: "remove", label: STRINGS.remove, group: "Edit", run: (c) => c.remove(), enabled: (c) => c.selection.state.length + c.selection.arc.length > 0 },
  { id: "open", label: STRINGS.open, group: "File", run: pickFile },
  {
    id: "saveProject", label: STRINGS.saveProject, group: "File",
    run: (c) => c.guard(async () => {
      const { bytes } = await c.exports.project();
      c.download(bytes, `${c.fileName()}.zip`, "application/zip");
      c.say(`Downloaded ${c.fileName()}.zip.`);
    })(),
  },
  {
    // The machine alone, as fsm/0.1: what every other tool reads. The positions are in the project.
    id: "saveJson", label: STRINGS.saveJson, group: "File",
    run: (c) => { const name = `${c.fileName()}_fsm.json`; c.download(D.toFsmText(D.parse(c.save())), name, "application/json"); c.say(`Downloaded ${name}.`); },
  },
];

// ---- the configuration ----

/** The extent to show: the machine with room round it, never smaller than a working area. */
function fit(d) {
  const pts = [...d.states.map((s) => [s.x, s.y]), ...d.arcs.flatMap((a) => a.via ?? [])], xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), pad = D.RADIUS + 70;
  let [x0, y0, x1, y1] = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad];
  if (x1 - x0 < 600) { const c = (x0 + x1) / 2; x0 = c - 300; x1 = c + 300; }
  if (y1 - y0 < 400) { const c = (y0 + y1) / 2; y0 = c - 200; y1 = c + 200; }
  return { min: [x0, y0], max: [x1, y1] };
}

/** The configuration for the editor core; `pack` is a loaded symbol pack (its line weight and theme draw the states), or none for the built-in line weight.
 *  `host`: what one mounted editor gives its panes ({ refresh(action), select(selection), refuse(sentence, field), settle() }, all optional; `say` is put there for them); the run session is this configuration's own. */
export const createConfig = (pack = plainPack, host = {}) => { const run = createRun(host); return ({
  // The editor's own document, with positions. The machine alone is fsm/0.1 (index.js load and save "fsm").
  format: { id: "fsm-diagram", storageName: "fsm", newDoc: () => D.newDoc("Machine"), parse: D.parse, serialize: D.serialize },
  units: { dots: true, grid: D.GRID, scale: 1, margin: 0, fit },
  kinds: { state, arc },
  connect: {
    wire: true,
    portAt: (d, p, { mode }) => (mode === "arc" ? stateAt(d, p) : null),
    corners: true,
    // Over a state the rubber is the arc (or loop) it will make; elsewhere the corners so far, then the pointer.
    rubber(d, from, at, to, via = []) {
      if (!to) return via.length ? `M ${[from.p, ...via, at].map((q) => q.join(" ")).join(" L ")}` : null;
      const r = D.addArc(d, from.state, to.state, via);
      return geometry(r.doc, D.RADIUS, { labels: false }).get(r.id)?.path;
    },
    join(d, from, to, via) {
      try {
        const r = D.addArc(d, from.state, to.state, via);
        return { doc: untangle(r.doc), message: "Arc added.", selection: { state: [], arc: [r.id] } };
      } catch (err) { return { error: err.message }; }
    },
  },
  defaultMode: "select",
  shell: { label: "State machine editor", openable: true, view: "fsm", symbols: "States", empty: { title: "Empty state machine", hint: "Add a state with the State tool, then click the canvas.", is: (d) => !d.states.length }, info: { machine: wired(machinePane, ICON.machine, host), options: wired(optionsPane, ICON.options, host), encoding: wired(encodingPane, ICON.encoding, host), tables: wired(tablesPane, ICON.tables, host), equations: wired(equationsPane, ICON.equations, host), run: { ...run, icon: ICON.run }, output: { ...createOutputPane(), icon: ICON.output } }, controls: [{ pane: "symbols", ...removingPane }], count: (d) => `States ${d.states.length}`, keys: [["Click a state or an arc", "Select it; the Selection pane edits it"]] },
  guard,
  modes,
  buttons,
  onMode(mode, say) { host.say = say; say(mode === "state" ? STRINGS.hintState : mode === "arc" ? STRINGS.hintArc : STRINGS.hintSelect); },
  // Copy and paste (SHELL1.10): states, and the arcs between them; the core supplies the offset and the Undo step.
  copy: (d, s) => D.copyStates(d, s.state),
  paste(d, clip, { offset }) {
    if (!clip.states.length) return null;
    const r = D.pasteStates(d, clip, offset);
    return { doc: r.doc, selection: { state: r.states, arc: r.arcs } };
  },
  draw: (d, { selection, cache }) => diagramBody(d, { pack, ink: "currentColor", selection, typeset: cache, flags: true, current: run.view(d).state }),
  texNeeded: typesetNeeded,
  pane,
  railMenus,
  onField(d, name, value, selection) {
    if (name === "reset" || name === "encoding") return D.setMachine(d, name, value);   // top-bar menus: the machine's own, whatever is selected
    if (name !== "kind") return onField(d, name, value, selection);
    const r = setKind(d, value);   // the Type menu
    if (r.message) host.say?.(r.message);
    return r.doc;
  },
  title: { get: (d) => d.machine.title, set: (d, name) => D.setMachine(d, "title", name) },
  fileStem: (d) => projectSlug(d.machine.title),
  exportKind: "fsm",
  outputLabel: (d) => `${projectSlug(d.machine.title)}_fsm`,
  exports: {
    slides: true,
    svg: (d, { cache }) => diagramSvg(d, { pack, typeset: cache }),
    latex: (d) => latexOf(d, `${projectSlug(d.machine.title)}_fsm`),
    projectFiles(d, { cache }) {
      const stem = projectSlug(d.machine.title);
      const files = [
        { path: "fsm.json", role: "source", data: D.toFsmText(d) },
        { path: "fsm-layout.json", role: "diagram", data: D.layoutText(d) },
        { path: `${stem}_fsm.svg`, role: "derived", data: diagramSvg(d, { pack, typeset: cache }) },
      ];
      files.push({ path: "fsm-options.json", role: "settings", data: D.optionsText(d) });   // the editor's own options, until fsm/0.2 carries them
      if (!D.problems(d).length) files.push({ path: `${stem}_fsm.tex`, role: "derived", data: latexOf(d, `${stem}_fsm`) }, ...extraFiles(d, { stem }));   // tables, code and steps only for a machine that is complete
      return files;
    },
  },
  strings: {
    removed: { state: "State removed.", arc: "Arc removed." },
    connectMiss: "Drop the arc on a state.",
    storageFailed: "Could not save to this browser.",
  },
}); };

export const config = createConfig();
