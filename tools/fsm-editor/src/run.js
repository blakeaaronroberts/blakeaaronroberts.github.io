// The Run pane (F23.4): step the machine through an input sequence, one clock edge at a time, and show the current state in the live
// drawing. No DOM. The session { text, step, on } belongs to one mounted editor, never to the document: nothing here is saved, exported
// or on Undo. Everything shown is worked out from the document as it is now, so an edit or an Undo under a run is safe.
import { esc } from "../../shared/src/editor/pane.js";
import * as D from "./doc.js";
import { MAX_CYCLES, parseSequence, runSequence } from "./timing.js";

export const RUN_STRINGS = {
  title: "Run", sequence: "Input sequence", start: "Start", step: "Step", back: "Back", reset: "Reset", stop: "Stop",
  hint: "One 0 or 1 per input in each cycle, for example 1011.", noSequence: "Type an input sequence first, for example 1011.",
  end: "End of the sequence.", cycle: "Cycle", state: "State", next: "Next", caption: "Cycles so far",
};
const S = RUN_STRINGS, SHOWN = 8;   // the last cycles listed in the pane

/**
 * The pane and its session. `host.refresh(action)` (optional, set by the mount) redraws the editor after the run has moved:
 * `action` is the button pressed, or null when the sequence was typed.
 */
export function createRun(host = {}) {
  const st = { text: "", step: 0, on: false };
  let last = null;   // the last view, for one document and one position

  function work(doc) {
    const off = { live: false, state: null, rows: [], error: "", end: false, position: 0 };
    if (!st.on) return off;
    const m = doc.machine, free = !m.inputs.length && !m.reset_input;   // no inputs at all: every cycle is the same
    try {
      const cycles = free ? Array.from({ length: Math.min(st.step + 1, MAX_CYCLES) }, () => ({})) : parseSequence(st.text, m.inputs, m.reset_input ?? null);
      if (!cycles.length) return { ...off, error: S.noSequence };
      const r = runSequence(doc, cycles.slice(0, st.step + 1), { partial: true });
      const done = !r.error && r.cycles.length <= st.step;   // every cycle taken: the state after the last edge
      return { live: true, state: r.error || done ? r.final : r.cycles.at(-1).state, rows: r.cycles, error: r.error ?? "", end: done, position: Math.min(st.step, r.cycles.length) };
    } catch (err) { return { ...off, error: String(err.message ?? err) }; }
  }
  /** { live, state (the one to mark, or null), rows (the cycles up to now), error, end, position }. */
  function view(doc) {
    const key = JSON.stringify(st);
    if (last?.doc !== doc || last.key !== key) last = { doc, key, view: work(doc) };
    return last.view;
  }

  const btn = (action, label, off = false) => `<button type="button" class="btn btn-sm fe-btn" data-action="${action}"${off ? " disabled" : ""}>${esc(label)}</button>`;
  const names = (doc) => [...doc.machine.inputs, ...(doc.machine.reset_input ? [doc.machine.reset_input] : [])];
  function table(doc, v) {
    const ins = names(doc), outs = doc.machine.outputs, head = [S.cycle, S.state, ...ins, ...outs, S.next];
    const row = (c, i, all) => `<tr${!v.end && !v.error && i === all.length - 1 ? ' aria-current="step"' : ""}>${[c.cycle, c.state, ...ins.map((n) => c.inputs[n]), ...outs.map((n) => c.outputs[n] ?? "-"), c.next].map((x) => `<td>${esc(x)}</td>`).join("")}</tr>`;
    return v.rows.length ? `<table class="fsm-run"><caption>${esc(S.caption)}</caption><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${v.rows.slice(-SHOWN).map(row).join("")}</tbody></table>` : "";
  }

  return {
    title: S.title,
    view,
    html(doc) {
      const v = view(doc);
      const field = names(doc).length ? `<label class="form-label"><span>${esc(S.sequence)}</span> <input aria-label="${esc(S.sequence)}" class="form-control form-control-sm" data-field="sequence" spellcheck="false" value="${esc(st.text)}"></label><p class="fsm-hint">${esc(S.hint)}</p>` : "";
      const buttons = v.live ? btn("run-back", S.back, v.position === 0) + btn("run-step", S.step, v.end || !!v.error || v.position >= MAX_CYCLES - 1) + btn("run-reset", S.reset, v.position === 0) + btn("run-stop", S.stop) : btn("run-start", S.start);
      const now = v.live && doc.machine.kind === "moore" ? D.state(doc, v.state)?.outputs ?? {} : {};   // a Moore state's outputs hold now, also after the last cycle
      const say = [v.live ? `${S.state} ${v.state}${Object.entries(now).map(([n, level]) => `, ${n}=${level}`).join("")}.` : "", v.end ? S.end : "", v.error].filter(Boolean).join(" ");
      return `${field}<div class="fsm-run-buttons" role="group" aria-label="${esc(S.title)}">${buttons}</div>${say ? `<p class="fsm-run-line" role="status">${esc(say)}</p>` : ""}${table(doc, v)}`;
    },
    onField(doc, name, value) {
      if (name !== "sequence" || String(value) === st.text) return null;
      st.text = String(value); st.step = 0;
      if (st.on) host.refresh?.(null);
      return null;
    },
    onAction(doc, action) {
      const v = view(doc), at = v.position;
      if (action === "run-start") { st.on = true; st.step = 0; }
      else if (action === "run-stop") { st.on = false; st.step = 0; }
      else if (action === "run-reset") st.step = 0;
      else if (action === "run-back") st.step = Math.max(0, at - 1);
      else if (action === "run-step") { if (v.end || v.error) return null; st.step = at + 1; }
      else return null;
      host.refresh?.(action);
      return null;
    },
  };
}
