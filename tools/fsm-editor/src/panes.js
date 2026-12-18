// The FSM editor's rail panes (FSM2.8, FSM2.9): Machine, Encoding, Tables and Equations. Each is { title, html(doc), onField(doc, field, value) }.
// Tables and Equations are entry points: typing in them makes them the source (doc.source) and rebuilds the diagram; the diagram's own
// edits then ask first (config.guard). No DOM: the core puts the html in the rail and sends the fields back.
import { encode } from "../../shared/src/logic/model/fsm/fsm.mjs";
import { fromExpression, variablesOf, parse as parseExpr } from "../../shared/src/logic/model/logic/index.mjs";
import { esc } from "../../shared/src/editor/pane.js";
import { uiSelectHtml } from "../../shared/src/editor/ui-select.js";
import * as D from "./doc.js";
import { analyze, flagText } from "./analysis.js";
import { stateTable, tableToDoc, transitionTable } from "./tabled.js";
import { toEquations } from "./equations.js";
import { fromEquations } from "./fromeq.js";
import { FLIPFLOPS } from "./excitation.js";

export const PANE_STRINGS = {
  machine: "Machine", options: "Options", removing: "Removing states", onRemove: "Connected transitions", onRemoveDelete: "Delete them", onRemoveReconnect: "Keep, reconnect to a state", onRemoveAsk: "Ask each time", reconnectTo: "Reconnect to", askRemove: "Delete the transitions connected to ", encoding: "Encoding", tables: "Tables", equations: "Equations",
  source: "Source", derived: "Derived", tableSource: "Table is now the source.", equationSource: "Equations are now the source.",
  overwriteTables: "Overwrite typed tables?", overwriteEquations: "Overwrite typed equations?",
  stateTable: "State table", transitionTable: "Transition table", raw: "Raw", minimized: "Minimized",
  tablesWait: "Tables need a readable machine: ", equationsWait: "Equations need a complete machine: ",
};
const S = PANE_STRINGS;

const opt = (v, t, cur) => `<option value="${esc(v)}"${v === cur ? " selected" : ""}>${esc(t)}</option>`;
const sel = (label, name, opts, cur) => `<div class="form-label"><span>${esc(label)}</span> ${uiSelectHtml({ label, name, options: opts, value: cur ?? "" })}</div>`;
const inp = (label, name, value, cls = "form-control form-control-sm") => `<label class="form-label"><span>${esc(label)}</span> <input aria-label="${esc(label)}" class="${cls}" data-field="${esc(name)}" spellcheck="false" value="${esc(value)}"></label>`;
const cell = (name, value, label) => `<input aria-label="${esc(label)}" class="form-control form-control-sm fsm-cell" data-field="${esc(name)}" spellcheck="false" value="${esc(value)}">`;
const hint = (t) => `<p class="fsm-hint">${esc(t)}</p>`;

/** "Source" for the pane that holds the typed source, else "Derived". */
const sourceLine = (doc, kind) => `<p class="fsm-source" data-source="${doc.source.kind === kind ? "source" : "derived"}">${esc(doc.source.kind === kind ? S.source : S.derived)}</p>`;

// ---- Machine ----

const OPTION_LABELS = {
  clockEdge: ["Clock edge", [["rising", "Rising"], ["falling", "Falling"]]],
  resetStyle: ["Reset", [["sync", "Synchronous"], ["async", "Asynchronous"]]],
  resetLevel: ["Reset level", [["high", "Active high"], ["low", "Active low"]]],
  unused: ["Unused states", [["reset", "Go to reset"], ["dontcare", "Don't care"]]],
};

export const machinePane = {
  title: S.machine,
  html(doc) {
    const m = doc.machine, o = m.options ?? D.defaultOptions();
    const flags = flagText(doc);
    return sel("Type", "kind", [["moore", "Moore"], ["mealy", "Mealy"]], m.kind)
      + inp("Inputs", "inputs", m.inputs.join(", ")) + inp("Outputs", "outputs", m.outputs.join(", "))
      + sel("Reset state", "reset", doc.states.map((x) => [x.id, x.id]), m.reset)
      + flags.map(hint).join("");
  },
  onField(doc, name) { return name; },   // replaced below
};
/** BUG50: the settings that made the Machine pane taller than 2/3 of the window get their own rail item. */
export const optionsPane = {
  title: S.options,
  html(doc) {
    const m = doc.machine, o = m.options ?? D.defaultOptions();
    return sel("Flip-flop", "flipflop", FLIPFLOPS.map((f) => [f, f === "d" ? "D" : f.toUpperCase()]), m.flipflop ?? "d")
      + sel("Unspecified inputs", "unlisted", [["error", "Flag"], ["stay", "Stay in state"]], m.unlisted ?? "error")
      + Object.entries(OPTION_LABELS).map(([k, [label, opts]]) => sel(label, `opt:${k}`, opts, o[k])).join("");
  },
  onField: null,
};
machinePane.onField = (doc, name, value) => (name.startsWith("opt:") ? D.setOptions(doc, name.slice(4), value) : D.setMachine(doc, name, value));
optionsPane.onField = machinePane.onField;

// ---- Encoding ----

export const encodingPane = {
  title: S.encoding,
  html(doc) {
    let err = "";
    try { encode(D.toFsm(doc)); } catch (e) { err = String(e.message ?? e); }
    return sel("Encoding", "encoding", [["binary", "Binary"], ["gray", "Gray"], ["one_hot", "One-hot"], ["user", "User"]], doc.machine.encoding?.type ?? "binary")
      + doc.states.map((s) => inp(s.id, `code:${s.id}`, D.codeOf(doc, s.id))).join("") + (err ? hint(err) : "");
  },
  onField(doc, name, value) { return name === "encoding" ? D.setEncoding(doc, value) : name.startsWith("code:") ? D.setCode(doc, name.slice(5), value) : doc; },
};

// ---- Tables (an entry point) ----

export const tablesPane = {
  title: S.tables, bypass: true,
  html(doc) {
    let t, st;
    try { t = transitionTable(doc); st = stateTable(doc); } catch (err) { return `${sourceLine(doc, "table")}${hint(S.tablesWait + err.message)}`; }
    const moore = doc.machine.kind === "moore", head = (cols) => `<thead><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead>`;
    const states = `<table><caption>${esc(S.stateTable)}</caption>${head(["State", "Code", ...(moore ? t.outputs : [])])}<tbody>${st.map((r) => `<tr><td>${esc(r.state)}</td><td>${esc(r.code)}</td>${moore ? t.outputs.map((n) => `<td>${cell(`s:${r.state}:out:${n}`, r.outputs[n] ?? "0", `${r.state} ${n}`)}</td>`).join("") : ""}</tr>`).join("")}</tbody></table>`;
    const rows = `<table><caption>${esc(S.transitionTable)}</caption>${head(["State", ...(t.inputs.length ? [t.inputs.join("")] : []), "Next", ...(moore ? [] : t.outputs)])}<tbody>${t.rows.map((r, i) => `<tr data-status="${r.status}"><td>${esc(r.state)}</td>${t.inputs.length ? `<td>${esc(r.inputs)}</td>` : ""}<td>${cell(`t:${i}:next`, r.next, `${r.state} ${r.inputs} next`)}</td>${moore ? "" : t.outputs.map((n) => `<td>${cell(`t:${i}:out:${n}`, r.outputs[n] ?? "-", `${r.state} ${r.inputs} ${n}`)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    return sourceLine(doc, "table") + flagText(doc).map(hint).join("") + states + rows;
  },
  onField(doc, name, value) {
    try {
      const t = transitionTable(doc), v = String(value).trim();
      const rows = t.rows.map((r) => ({ state: r.state, inputs: r.inputs, next: r.next, outputs: { ...r.outputs }, status: r.status }));
      const states = Object.fromEntries(doc.states.map((s) => [s.id, { ...s.outputs }]));
      let m;
      if ((m = /^t:(\d+):next$/.exec(name))) {
        if (v !== "-" && !doc.states.some((s) => s.id === v)) return null;
        rows[Number(m[1])].next = v;
      } else if ((m = /^t:(\d+):out:(.+)$/.exec(name))) rows[Number(m[1])].outputs[m[2]] = v;
      else if ((m = /^s:(.+):out:(.+)$/.exec(name))) { if (!states[m[1]] || !D.LEVELS.includes(v)) return null; states[m[1]][m[2]] = v; }
      else return null;
      const next = tableToDoc(doc, rows, states);
      return { doc: next, message: S.tableSource };
    } catch { return null; }
  },
};

// ---- Equations (an entry point) ----

export const equationsPane = {
  title: S.equations, bypass: true,
  html(doc) {
    const ff = sel("Flip-flop", "flipflop", FLIPFLOPS.map((f) => [f, f === "d" ? "D" : f.toUpperCase()]), doc.machine.flipflop ?? "d");
    if (!analyze(doc).complete) return `${sourceLine(doc, "equations")}${hint(S.equationsWait + (analyze(doc).problems[0] ?? flagText(doc)[0] ?? ""))}${ff}`;
    let eq;
    try { eq = toEquations(doc); } catch (err) { return `${sourceLine(doc, "equations")}${hint(S.equationsWait + err.message)}${ff}`; }
    const one = (f) => `<div class="fsm-eq" data-eq="${esc(f.output)}">${inp(f.output, `eq:${f.output}`, f.minimal.sop[0])}<p class="fsm-hint">${esc(S.raw)}: ${esc(f.sop)}</p></div>`;
    return sourceLine(doc, "equations") + ff + [...eq.next, ...eq.output_functions].map(one).join("");
  },
  onField(doc, name, value) {
    if (name === "flipflop") return D.setMachine(doc, "flipflop", value);
    const m = /^eq:(.+)$/.exec(name);
    if (!m) return null;
    try {
      const eq = toEquations(doc), text = String(value).trim(), all = [...eq.next, ...eq.output_functions], old = all.find((f) => f.output === m[1]);
      if (!old || !text) return null;
      if (variablesOf(parseExpr(text)).some((v) => !old.variables.includes(v))) return null;
      const fn = fromExpression(text, { id: old.id, variables: old.variables, output: old.output, title: old.title });
      const swap = (l) => l.map((f) => (f === old ? fn : f));
      const { doc: made, report } = fromEquations({ ...eq, next: swap(eq.next), output_functions: swap(eq.output_functions) });
      const at = new Map(doc.states.map((s) => [s.id, s]));
      const next = {
        ...made,
        machine: { ...made.machine, id: doc.machine.id, title: doc.machine.title, options: doc.machine.options, ...(doc.machine.flipflop ? { flipflop: doc.machine.flipflop } : {}) },
        states: made.states.map((s) => (at.has(s.id) ? { ...s, x: at.get(s.id).x, y: at.get(s.id).y } : s)),
      };
      return { doc: next, message: [S.equationSource, ...report.unreachableText].join(" ") };
    } catch { return null; }
  },
};

/** Ask first when an edit of the diagram would overwrite what was typed into the tables or the equations. */
export function guard(cur, next) {
  if (cur.source.kind === "diagram" || !cur.source.edited || D.structure(cur) === D.structure(next)) return null;
  return { ask: cur.source.kind === "table" ? S.overwriteTables : S.overwriteEquations, doc: D.setSource(next, "diagram", false) };
}

// ---- Removing states (BUG50) ----

/** What removing a state does to its connected transitions. A session choice, not part of the document. */
export const removePrefs = { how: "delete", to: "" };
export const removingPane = {
  title: S.removing, bypass: true,
  html(doc) {
    const to = doc.states.some((x) => x.id === removePrefs.to) ? removePrefs.to : doc.machine.reset;
    return sel(S.onRemove, "onRemove", [["delete", S.onRemoveDelete], ["reconnect", S.onRemoveReconnect], ["ask", S.onRemoveAsk]], removePrefs.how)
      + (removePrefs.how === "reconnect" ? sel(S.reconnectTo, "reconnectTo", doc.states.map((x) => [x.id, x.id]), to) : "");
  },
  onField(doc, name, value) {
    if (name === "onRemove" && ["delete", "reconnect", "ask"].includes(value)) removePrefs.how = value;
    else if (name === "reconnectTo") removePrefs.to = String(value);
    return null;
  },
};
/** Remove a state by the chosen rule. "Ask" confirms through the page's confirm; with none, or on cancel, it removes nothing. */
export function removeByPref(doc, id) {
  let how = removePrefs.how;
  if (how === "ask") {
    const ok = typeof globalThis.confirm === "function" && globalThis.confirm(S.askRemove + id + "?");
    if (!ok) return doc;
    how = "delete";
  }
  const to = removePrefs.to !== id && doc.states.some((x) => x.id === removePrefs.to) ? removePrefs.to : doc.states.find((x) => x.id !== id)?.id;
  return D.removeState(doc, id, how, to);
}
