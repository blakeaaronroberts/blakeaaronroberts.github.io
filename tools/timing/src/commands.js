// E3.1: intents for the drawn timing diagram. DOM-free. The canvas (E3.2) turns pointer targets (hit.js) and keys into
// intents {op, ...}; apply() turns one intent into the next value and a status line; perform() adds the history, so
// one intent is one Undo step (a drag previews with apply() from its start value and records once: history begin/end).
//
// Blake's click rule (2026-12-03): a left click cycles a step's level (0, 1, X, Z, data, as the step editor does); a
// right click (or Shift+F10, the menu key) opens a menu where any WaveDrom character can be picked. A click changes the
// clicked step only: the step after it keeps the value it had.
//
// Status lines and menu labels are on-screen strings once the canvas shows them: unapproved until Blake approves them.

import { connect, deleteSteps, insertSteps, LABEL, moveSignal, moveTransition, nextValue, paintRange, renameSignal, segmentAt, setDataLabel, setDelay, stepCount, transitionLimits, transitionsOf, WAVE } from "./model.js";

/** The right-click menu for a step: every WaveDrom character, with what it means. */
export const LEVEL_MENU = WAVE.map(([value, label]) => ({ value, label }));
const DESCRIBE = Object.fromEntries(WAVE);

const levelKeys = ["0", "1", "x", "z", "h", "l", "u", "d", "=", "3", "4", "5", "6", "7", "8", "9", "p", "n", "P", "N", ".", "|"];
const caseless = new Set(["x", "z", "h", "l", "u", "d"]);

/**
 * The keys of the canvas, as a table (the Keys panel lists `keys`). `key` is KeyboardEvent.key; ctrl means Ctrl or Cmd.
 * Rows are matched in order with exact modifiers.
 */
export const KEYMAP = [
  { keys: "Ctrl+Z", key: "z", ctrl: true, intent: { op: "undo" } },
  { keys: "Ctrl+Y", key: "y", ctrl: true, intent: { op: "redo" } },
  { keys: "Ctrl+Shift+Z", key: "z", ctrl: true, shift: true, intent: { op: "redo" } },
  // A level key is the character typed, whatever Shift did to make it (| and P need Shift on most keyboards).
  ...levelKeys.map((c) => ({ keys: caseless.has(c) ? c.toUpperCase() : c, key: c, char: true, caseless: caseless.has(c), intent: { op: "set", value: c } })),
  { keys: "Space", key: " ", intent: { op: "cycle" } },
  { keys: "Shift+F10", key: "F10", shift: true, intent: { op: "menu" } },
  { keys: "Menu", key: "ContextMenu", intent: { op: "menu" } },
  { keys: "Enter", key: "Enter", intent: { op: "label-start" } },
  { keys: "F2", key: "F2", intent: { op: "rename-start" } },
  { keys: "Escape", key: "Escape", intent: { op: "cancel" } },
  { keys: "A", key: "a", intent: { op: "arrow-start" } },
  { keys: "[", key: "[", char: true, intent: { op: "move", by: -1 } },
  { keys: "]", key: "]", char: true, intent: { op: "move", by: 1 } },
  { keys: "Ctrl+Insert", key: "Insert", ctrl: true, intent: { op: "insert", count: 1 } },
  { keys: "Ctrl+Delete", key: "Delete", ctrl: true, intent: { op: "delete", count: 1 } },
  { keys: "Alt+Up", key: "ArrowUp", alt: true, intent: { op: "reorder", by: -1 } },
  { keys: "Alt+Down", key: "ArrowDown", alt: true, intent: { op: "reorder", by: 1 } },
  { keys: "Shift+Alt+Left", key: "ArrowLeft", alt: true, shift: true, intent: { op: "delay", by: -0.05 } },
  { keys: "Shift+Alt+Right", key: "ArrowRight", alt: true, shift: true, intent: { op: "delay", by: 0.05 } },
  ...[["Left", -1, 0], ["Right", 1, 0], ["Up", 0, -1], ["Down", 0, 1]].flatMap(([k, dx, dy]) => [
    { keys: k, key: `Arrow${k}`, intent: { op: "focus", dx, dy } },
    { keys: `Ctrl+${k}`, key: `Arrow${k}`, ctrl: true, intent: { op: "focus", dx, dy, jump: true } },
    { keys: `Shift+${k}`, key: `Arrow${k}`, shift: true, intent: { op: "focus", dx, dy, extend: true } },
  ]),
];

/** The intent for a key event ({key, ctrlKey, metaKey, shiftKey, altKey}), or null. */
export function intentForKey(ev) {
  const ctrl = !!(ev?.ctrlKey || ev?.metaKey), shift = !!ev?.shiftKey, alt = !!ev?.altKey, key = ev?.key ?? "";
  for (const row of KEYMAP) {
    if (!!row.ctrl !== ctrl || !!row.alt !== alt) continue;
    if (row.caseless ? key.toLowerCase() !== row.key : key !== row.key && !(row.key === "z" && row.ctrl && key === "Z")) continue;
    if (!row.char && !!row.shift !== shift) continue;
    return structuredClone(row.intent);
  }
  return null;
}

/** The intent for a click on a hit target: button 0 (left) or 2 (right); detail 2 is a double click. */
export function intentForPointer(hit, { button = 0, detail = 1 } = {}) {
  if (!hit) return null;
  if (button === 2) return hit.kind === "cell" ? { op: "menu", lane: hit.lane, step: hit.step, items: LEVEL_MENU } : { op: "menu", target: hit, items: [] };
  if (button !== 0) return null;
  if (hit.kind === "cell") return detail >= 2 && hit.data ? { op: "label-start", lane: hit.lane, step: hit.step } : { op: "cycle", lane: hit.lane, step: hit.step };
  if (hit.kind === "name" && detail >= 2) return { op: "rename-start", lane: hit.lane };
  return { op: "select", target: hit };
}

const lanesOf = (v) => (Array.isArray(v?.signal) ? v.signal : []);
const nameOf = (v, i) => lanesOf(v)[i]?.name || `lane ${i + 1}`;
const steps = (k) => `${k} step${k === 1 ? "" : "s"}`;
const fmt = (x) => String(Math.round(x * 100) / 100);

/** The next value for an intent, and a status line ("" when nothing changed). Intents that edit nothing return the value as it was. */
export function apply(value, intent) {
  const i = intent ?? {}, sig = lanesOf(value)[i.lane], name = nameOf(value, i.lane);
  const done = (next, status) => ({ value: next, status: next === value ? "" : status });
  switch (i.op) {
    case "cycle": {
      if (!sig) return { value, status: "" };
      const next = clickLevel(value, i.lane, i.step);
      return done(paintRange(value, i.lane, i.step, i.step, next), `Set ${name} to ${LABEL[next] ?? next} at step ${i.step + 1}.`);
    }
    case "set":
      return done(paintRange(value, i.lane, i.step, i.step, i.value, i.label), `Set ${name} to ${LABEL[i.value] ?? i.value} at step ${i.step + 1}.`);
    case "paint": {
      const a = Math.min(i.from, i.to), b = Math.max(i.from, i.to);
      return done(paintRange(value, i.lane, a, b, i.value, i.label), `Painted ${name} ${DESCRIBE[i.value] ?? i.value} over steps ${a + 1} to ${b + 1}.`);
    }
    case "move": {
      const lim = sig && transitionLimits(sig, i.step);
      if (!lim) return { value, status: "" };
      const to = Math.max(lim.min, Math.min(lim.max, Math.round(i.to ?? i.step + (i.by ?? 0))));
      return done(moveTransition(value, i.lane, i.step, to), `Moved the change on ${name} to step ${to + 1}.`);
    }
    case "insert": { const k = i.count ?? 1; return done(insertSteps(value, i.at, k), `Added ${steps(k)} at step ${i.at + 1}.`); }
    case "delete": {
      const next = deleteSteps(value, i.at, i.count ?? 1), k = stepCount(value) - stepCount(next);
      return done(next, `Removed ${steps(k)} at step ${i.at + 1}.`);
    }
    case "rename": {
      const next = renameSignal(value, i.lane, i.name), wanted = String(i.name ?? "").trim();
      if (next === value && sig && wanted && wanted !== sig.name) return { value, status: `${wanted} is already a signal name.` };
      return done(next, `Renamed ${name} to ${wanted || "nothing"}.`);
    }
    case "label": {
      const start = sig ? segmentAt(sig, i.step).start : -1;
      return done(setDataLabel(value, i.lane, i.step, i.label), `Labelled the value on ${name} at step ${start + 1}.`);
    }
    case "connect": {
      const next = connect(value, i.from, i.to, { op: i.shape, label: i.label });
      const used = new Set(lanesOf(value).flatMap((s) => [...(s.node ?? "")].filter((c) => c !== "." && c !== " ")));
      if (next === value && used.size >= 52) return { value, status: "No node letters left (52 in use)." };
      return done(next, `Added an arrow from ${nameOf(value, i.from?.lane)} to ${nameOf(value, i.to?.lane)}.`);
    }
    case "reorder": {
      const j = i.lane + (i.by ?? 0);
      if (!sig || !i.by || j < 0 || j >= lanesOf(value).length) return { value, status: "" };
      return { value: moveSignal(value, i.lane, i.by), status: `Moved ${name} ${i.by < 0 ? "up" : "down"}.` };
    }
    case "delay": {
      if (!sig) return { value, status: "" };
      const d = Math.round(((Number(sig.delay) || 0) + (i.by ?? 0)) * 20) / 20;
      if (d === (Number(sig.delay) || 0)) return { value, status: "" };
      return { value: setDelay(value, i.lane, d), status: `Delay of ${name}: ${fmt(d)} steps.` };
    }
    default:
      return { value, status: "" };   // focus, select, menu, cancel and the *-start intents are the canvas's own
  }
}

// ---- E3.2: the canvas's grid (lanes are rows, steps are cells), kept here so it is tested without a browser ----

/** The rows of the canvas's grid, as indices into value.signal: the lanes with a wave to edit (no spacers, no hidden waves). */
export function editableLanes(value) {
  return lanesOf(value).flatMap((s, i) => (s && (s.name || s.wave) && s.hidden !== true ? [i] : []));
}

/** The level a left click sets on a step: the next in the cycle 0, 1, X, Z, data (a level outside it goes to 0). */
export function clickLevel(value, lane, step) {
  const sig = lanesOf(value)[lane];
  if (!sig) return null;
  const cur = segmentAt(sig, step).ch;
  return nextValue(cur === "2" ? "=" : cur);
}

/**
 * A press and drag along a lane, from step `from` to step `to`, computed from the value when the press began: no drag
 * is the click (the clicked step cycles, the step after keeps its value); a drag paints the level that click would set
 * over every step passed. The canvas previews it with apply() and records it once (history begin and end).
 */
export function dragIntent(value, lane, from, to) {
  if (from === to) return { op: "cycle", lane, step: from };
  const level = clickLevel(value, lane, from);
  return level === null ? null : { op: "paint", lane, from, to, value: level };
}

/**
 * Where the keyboard focus goes: focus is {lane, step, anchor} (anchor: where a Shift range began, or null), intent a
 * "focus" intent from the key table. Arrows move one step or one row, Ctrl+Left and Ctrl+Right jump to the lane's next
 * change (else to the end), Ctrl+Up and Ctrl+Down to the first or last row, Shift extends a range. With no intent the
 * focus is only brought back onto the grid (after an undo, say). Null when no lane has a wave to edit.
 */
export function moveFocus(value, focus, intent = null) {
  const rows = editableLanes(value);
  if (!rows.length) return null;
  const n = stepCount(value), clamp = (k) => Math.max(0, Math.min(n - 1, Math.round(Number(k) || 0)));
  let lane = rows.includes(focus?.lane) ? focus.lane : rows.find((r) => r >= (Number(focus?.lane) || 0)) ?? rows[rows.length - 1];
  let step = clamp(focus?.step);
  const from = step, dx = Math.sign(intent?.dx || 0), dy = Math.sign(intent?.dy || 0);
  if (dy) {
    const r = rows.indexOf(lane);
    lane = rows[intent.jump ? (dy < 0 ? 0 : rows.length - 1) : Math.max(0, Math.min(rows.length - 1, r + dy))];
  }
  if (dx) {
    if (intent.jump) {
      const ts = transitionsOf(lanesOf(value)[lane]);
      step = dx > 0 ? ts.find((t) => t > step) ?? n - 1 : [...ts].reverse().find((t) => t < step) ?? 0;
    } else step = clamp(step + dx);
  }
  const kept = focus?.anchor === null || focus?.anchor === undefined ? null : clamp(focus.anchor);
  const anchor = intent ? (intent.extend ? kept ?? from : null) : kept;
  return { lane, step, anchor };
}

/** A key's intent at the focus: a level sets the focused step (or paints the Shift range), Space cycles it, the menu key opens the level menu. */
export function atFocus(intent, focus) {
  if (!intent || !focus) return intent ?? null;
  const { lane, step, anchor } = focus, ranged = Number.isInteger(anchor) && anchor !== step;
  if (intent.op === "set") return ranged ? { op: "paint", lane, from: Math.min(anchor, step), to: Math.max(anchor, step), value: intent.value } : { op: "set", lane, step, value: intent.value };
  if (intent.op === "cycle") return { op: "cycle", lane, step };
  if (intent.op === "menu") return { op: "menu", lane, step, items: LEVEL_MENU };
  return intent;
}

/** A step's name for a screen reader: "D, step 4, high", with the data label and ", held" when it continues the step before. */
export function cellName(value, lane, step) {
  const sig = lanesOf(value)[lane];
  if (!sig) return "";
  const seg = segmentAt(sig, step), ch = seg.ch === "2" ? "=" : seg.ch;
  return `${nameOf(value, lane)}, step ${step + 1}, ${DESCRIBE[ch] ?? ch}${seg.label ? ` ${seg.label}` : ""}${seg.held ? ", held" : ""}`;
}

/** apply() with the history: undo and redo, and one entry for an intent that changed the value. */
export function perform(history, value, intent) {
  if (intent?.op === "undo") { const prev = history.undo(value); return prev === null ? { value, status: "Nothing to undo." } : { value: prev, status: "Undid the last change." }; }
  if (intent?.op === "redo") { const next = history.redo(value); return next === null ? { value, status: "Nothing to redo." } : { value: next, status: "Redid the change." }; }
  const r = apply(value, intent);
  history.record(value, r.value);
  return r;
}
