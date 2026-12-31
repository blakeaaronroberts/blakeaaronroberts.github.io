// E3.1: intents for the drawn timing diagram. DOM-free. The canvas (E3.2) turns pointer targets (hit.js) and keys into
// intents {op, ...}; apply() turns one intent into the next value and a status line; perform() adds the history, so
// one intent is one Undo step (a drag previews with apply() from its start value and records once: history begin/end).
//
// Blake's click rule (2026-12-03): a left click cycles a step's level (0, 1, X, Z, data, as the step editor does); a
// right click (or Shift+F10, the menu key) opens a menu where any WaveDrom character can be picked. A click changes the
// clicked step only: the step after it keeps the value it had.
//
// Status lines and menu labels are on-screen strings once the canvas shows them: unapproved until Blake approves them.

import { STRINGS as STR, fill as tpl } from "./strings.js";
import { addSignal, MAX_STEPS, nextLetter, stepLimit, addSpacer, connect, expandSubCycle, subCycleOf, deleteSteps, EDGE_OPS, edgesOf, removeEdge, setEdge, insertSteps, isClock, LABEL, moveLane, moveTransition, nextValue, paintRange, removeSignal, renameSignal, segmentAt, setClock, setDataLabel, setDelay, charCount, setProp, setSteps, stepCount, transitionLimits, transitionsOf, WAVE } from "./model.js";

/** A node named like a clock is added as one (the step editor's rule, app.js). */
const CLOCK_NAME = /^(clk|clock|ck|phi\d?)$/i;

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
const nameOf = (v, i) => lanesOf(v)[i]?.name || tpl(STR.laneN, { n: i + 1 });
const spacer = (s) => !!s && !s.name && !s.wave;
const steps = (k) => tpl(k === 1 ? STR.kStep : STR.kSteps, { k });
export const LIMIT = tpl(STR.nStepsAtMost, { n: MAX_STEPS });
const fmt = (x) => String(Math.round(x * 100) / 100);

/** The next value for an intent, and a status line ("" when nothing changed). Intents that edit nothing return the value as it was. */
export function apply(value, intent) {
  const i = intent ?? {}, sig = lanesOf(value)[i.lane], name = nameOf(value, i.lane);
  const done = (next, status) => ({ value: next, status: next === value ? "" : status });
  switch (i.op) {
    case "cycle": {
      if (!sig) return { value, status: "" };
      const next = clickLevel(value, i.lane, i.step);
      return done(paintRange(value, i.lane, i.step, i.step, next), tpl(STR.setNameToLevelAt, { name, level: LABEL[next] ?? next, step: i.step + 1 }));
    }
    case "set":
      return done(paintRange(value, i.lane, i.step, i.step, i.value, i.label), tpl(STR.setNameToLevelAt, { name, level: LABEL[i.value] ?? i.value, step: i.step + 1 }));
    case "paint": {
      const a = Math.min(i.from, i.to), b = Math.max(i.from, i.to);
      return done(paintRange(value, i.lane, a, b, i.value, i.label), tpl(STR.paintedNameLevelOverSteps, { name, level: DESCRIBE[i.value] ?? i.value, from: a + 1, to: b + 1 }));
    }
    case "move": {
      const lim = sig && transitionLimits(sig, i.step);
      if (!lim) return { value, status: "" };
      const to = Math.max(lim.min, Math.min(lim.max, Math.round(i.to ?? i.step + (i.by ?? 0))));
      return done(moveTransition(value, i.lane, i.step, to), tpl(STR.movedTheChangeOnName, { name, step: to + 1 }));
    }
    case "insert": { const k = i.count ?? 1; const next = insertSteps(value, i.at, k), added = charCount(next) - charCount(value); return next === value && k > 0 ? { value, status: LIMIT } : done(next, tpl(STR.addedCountAtStepStep, { count: steps(added), step: i.at + 1 })); }
    case "delete": {
      const next = deleteSteps(value, i.at, i.count ?? 1), k = charCount(value) - charCount(next);
      return done(next, tpl(STR.removedCountAtStepStep, { count: steps(k), step: i.at + 1 }));
    }
    case "rename": {
      const next = renameSignal(value, i.lane, i.name), wanted = String(i.name ?? "").trim();
      if (next === value && sig && wanted && wanted !== sig.name) return { value, status: tpl(STR.nameIsAlreadyASignal, { name: wanted }) };
      return done(next, tpl(STR.renamedNameToWanted, { name, wanted: wanted || STR.nothing }));
    }
    case "label": {
      const start = sig ? segmentAt(sig, i.step).start : -1;
      return done(setDataLabel(value, i.lane, i.step, i.label), tpl(STR.labelledTheValueOnName, { name, step: start + 1 }));
    }
    case "connect": {
      const next = connect(value, i.from, i.to, { op: i.shape, label: i.label });
      if (next === value && nextLetter(value) === null) return { value, status: STR.noNodeLettersLeft52 };
      return done(next, tpl(STR.addedAnArrowFromFrom, { from: nameOf(value, i.from?.lane), to: nameOf(value, i.to?.lane) }));
    }
    case "reorder": {   // by: one place (Alt+Up, Alt+Down); to: the place a grip drag dropped it
      const j = Number.isInteger(i.to) ? i.to : i.lane + (i.by ?? 0);
      return done(moveLane(value, i.lane, j), tpl(STR.movedNameDirection, { name: spacer(sig) ? STR.theSpacer : name, direction: j < i.lane ? STR.up : STR.down }));
    }
    case "add": {   // the + Signal menu: one node, or every node (all)
      const names = [...new Set((i.names ?? []).map((x) => String(x ?? "").trim()).filter(Boolean))];
      const fresh = names.filter((x) => !lanesOf(value).some((s) => s?.name === x));
      if (!fresh.length) return { value, status: names.length === 1 && !i.all ? tpl(STR.nameIsAlreadyASignal2, { name: names[0] }) : "" };
      const next = fresh.reduce((v, x) => addSignal(v, x, { clock: CLOCK_NAME.test(x), calculated: !!i.driven?.includes(x) }), value);   // driven: nets the circuit drives
      return { value: next, status: i.all ? STR.addedEveryNode : tpl(STR.addedNames, { names: fresh.join(", ") }) };
    }
    case "add-spacer":
      return { value: addSpacer(value), status: STR.addedASpacer };
    case "plain": {   // TM4: a lane written with WaveDrom's <...> syntax, rewritten as period 0.5 (it draws the same)
      const sub = sig && subCycleOf(sig.wave, sig.period);
      if (!sub) return { value, status: "" };
      if (sub.unsupported) return { value, status: tpl(STR.nameCannotBeConvertedIts, { name }) };
      return { value: expandSubCycle(value, i.lane), status: tpl(STR.nameIsNowPlainPeriod, { name }) };
    }
    case "remove":
      if (!lanesOf(value)[i.lane]) return { value, status: "" };
      return { value: removeSignal(value, i.lane), status: spacer(sig) ? STR.removedTheSpacer : tpl(STR.removedName, { name }) };
    case "steps": {   // the end handle: the diagram has this many steps
      const n = stepCount(value), want = Math.round(Number(i.count) || n), c = Math.max(1, Math.min(stepLimit(value), want));
      if (c === n) return { value, status: want > n ? LIMIT : "" };
      // BUG1: the same operation as the Edit view's Steps buttons (setSteps), so the two can never disagree.
      const next = setSteps(value, c);
      if (!("steps" in (value.config ?? {}))) { delete next.config.steps; if (!Object.keys(next.config).length) delete next.config; }
      return { value: next, status: c > n ? tpl(STR.addedCountAtStepStep, { count: steps(c - n), step: n + 1 }) : tpl(STR.removedCountAtStepStep, { count: steps(n - c), step: c + 1 }) };
    }
    case "edge": case "edge-remove":
      return edit(value, i);
    case "prop":
      return prop(value, i, sig, name);
    case "delay": {
      if (!sig) return { value, status: "" };
      const d = Math.round(((Number(sig.delay) || 0) + (i.by ?? 0)) * 20) / 20;
      if (d === (Number(sig.delay) || 0)) return { value, status: "" };
      return { value: setDelay(value, i.lane, d), status: tpl(STR.delayOfNameValueSteps, { name, value: fmt(d) }) };
    }
    default:
      return { value, status: "" };   // focus, select, menu, cancel and the *-start intents are the canvas's own
  }
}

// ---- E3.4: changes, steps and arrows ----

/** The change that begins the value a step shows (the one a key or a drag moves), or null for the first value. */
export function changeAt(value, lane, step) {
  const sig = lanesOf(value)[lane];
  if (!sig) return null;
  const start = segmentAt(sig, step).start;
  return transitionsOf(sig).includes(start) ? start : null;
}

/** The step a change dragged to x (the drawing's units) belongs at: its slope, the lane's period, phase and delay undone. */
export function changeTarget(g, lane, x) {
  const l = g?.lanes?.[lane];
  if (!l) return null;
  const k = (x - l.slope / 2 - g.x0) / l.w + l.phase - l.delay;
  return Math.max(0, Math.ceil(k - 0.5 - 1e-9));   // a point halfway between two steps goes to the earlier
}

/** E3.5: the touch grips, one on each change of each editable lane and one on the end handle, in the drawing's units.
 *  A change's x is where hitTest finds it; each spans its lane, the end spans every lane. [] without a drawing. */
export function gripsOf(value, g) {
  if (!g?.lanes || !lanesOf(value).length) return [];
  const out = [];
  for (const [lane, l] of g.lanes.entries()) {
    if (l.spacer || l.hidden) continue;
    for (const step of transitionsOf(l)) {
      const x = l.xs[step] + l.slope / 2;
      if (x >= g.x0 && x <= g.plotEnd) out.push({ kind: "transition", lane, step, x, y0: l.top, y1: l.bottom });
    }
  }
  out.push({ kind: "end", x: g.plotEnd, y0: g.lanesTop, y1: g.lanesBottom });
  return out;
}

/** E3.5: the drawing x of a pointer when the name column stays in view over a scrolled drawing. A press inside that column
 *  (scrolled, and within the names' width) means the name column as drawn at scroll 0, not what is scrolled under it. */
export function stickyX(g, { clientX, gridLeft, scrollerLeft, scrollLeft, scale = 1 }) {
  const s = scale || 1, into = clientX - scrollerLeft;
  if (scrollLeft > 0 && into >= 0 && into < (g?.x0 ?? 0) * s) return into / s;
  return (clientX - gridLeft) / s;
}

/** The number of steps after the end handle is pulled dx (the drawing's units) from where n steps end: whole steps, 1 to 64 (or as many as there are). */
export function stepsAfterDrag(g, n, dx) {
  return Math.max(1, Math.min(Math.max(MAX_STEPS, n), n + Math.round(dx / (g?.stepW || 40))));
}

/** The two ends of arrow `index`, {from: {lane, step}, to: {lane, step}}, found from its node letters; null when a letter is on no lane. */
export function edgeEnds(value, index) {
  const e = edgesOf(value)[index];
  if (!e) return null;
  const find = (letter) => {
    for (const [lane, s] of lanesOf(value).entries()) { const step = typeof s?.node === "string" && letter ? s.node.indexOf(letter) : -1; if (step >= 0) return { lane, step }; }
    return null;
  };
  const from = find(e.from), to = find(e.to);
  return from && to ? { from, to } : null;
}
const endNames = (value, index) => {
  const ends = edgeEnds(value, index);
  return ends ? tpl(STR.fromToTo, { from: nameOf(value, ends.from.lane), to: nameOf(value, ends.to.lane) }) : "?";
};

/** The arrow strip's list: "1: D to Q". */
export const edgeChoices = (value) => edgesOf(value).map((_, edge) => ({ edge, label: `${edge + 1}: ${endNames(value, edge)}` }));

/** The arrow strip's state for arrow `index`: its shape (an operator of EDGE_OPS), label and the names of its two lanes. */
export function edgeOptions(value, index) {
  const e = edgesOf(value)[index], ends = edgeEnds(value, index);
  if (!e) return null;
  return { edge: index, shape: e.op, label: e.label, from: ends ? nameOf(value, ends.from.lane) : "?", to: ends ? nameOf(value, ends.to.lane) : "?" };
}

/** An arrow's shape or label (strip), or its removal. Anything that changes nothing comes back as it was. */
function edit(value, i) {
  const same = { value, status: "" }, e = edgesOf(value)[i.edge];
  if (!e) return same;
  const ends = endNames(value, i.edge);
  if (i.op === "edge-remove") return { value: removeEdge(value, i.edge), status: tpl(STR.removedTheArrowFromEnds, { ends }) };
  if (i.shape !== undefined) {
    const shape = EDGE_OPS.find(([op]) => op === i.shape);
    return shape && shape[0] !== e.op ? { value: setEdge(value, i.edge, { op: shape[0] }), status: tpl(STR.arrowFromEndsShape, { ends, shape: shape[1] }) } : same;
  }
  const text = String(i.label ?? "").trim();
  if (text === e.label) return same;
  return { value: setEdge(value, i.edge, { label: text }), status: text ? tpl(STR.labelledTheArrowFromEnds, { ends }) : tpl(STR.clearedTheLabelOfThe, { ends }) };
}

/** One lane option from the context strip: clock, period, phase, group, delay, hidden (the wave) or hideName. */
function prop(value, i, sig, name) {
  const same = { value, status: "" };
  if (!sig || spacer(sig)) return same;
  if (i.key === "clock") {
    const on = !!i.value;
    return on === isClock(sig) ? same : { value: setClock(value, i.lane, on), status: on ? tpl(STR.madeNameAClock, { name }) : tpl(STR.madeNameAPlainSignal, { name }) };
  }
  if (!["period", "phase", "group", "delay", "hidden", "hideName"].includes(i.key)) return same;
  const next = setProp(value, i.lane, i.key, i.value), now = lanesOf(next)[i.lane][i.key];
  if (now === sig[i.key]) return same;
  const status = {
    period: () => tpl(STR.periodOfNameValue, { name, value: fmt(now ?? 1) }),
    phase: () => tpl(STR.phaseOfNameValue, { name, value: fmt(now ?? 0) }),
    delay: () => tpl(STR.delayOfNameValueSteps, { name, value: fmt(now ?? 0) }),
    group: () => tpl(STR.groupOfNameValue, { name, value: now ?? STR.none }),
    hidden: () => tpl(now ? STR.hidTheWaveOfName : STR.showedTheWaveOfName, { name }),
    hideName: () => tpl(now ? STR.hidTheNameOfName : STR.showedTheNameOfName, { name }),
  }[i.key]();
  return { value: next, status };
}

// ---- E3.3: text typed on the drawing, the + Signal menu and the context strip, kept here so they are tested without a browser ----

/** The box of a lane's step, in the drawing's units, cut to the plot (null when it falls outside). */
export function stepBox(g, lane, step) {
  const l = g?.lanes?.[lane];
  if (!l) return null;
  const x = g.x0 + (step - l.phase + l.delay) * l.w, a = Math.max(g.x0, x), b = Math.min(g.plotEnd, x + l.w);
  return b - a > 0.5 ? { x: a, y: l.top, w: b - a, h: l.bottom - l.top } : null;
}

/**
 * The text field a rename-start or label-start intent opens on the drawing: over the name column for a name, over the
 * whole data value (from its first step to its last) for a label. {kind, lane, step, text, box}; step is where the data
 * value starts. Null when there is nothing to type: no drawing, no such lane, a spacer, or a step that is not a data value.
 */
export function textField(value, g, intent) {
  const sig = lanesOf(value)[intent?.lane], l = g?.lanes?.[intent?.lane];
  if (!sig || !l || spacer(sig)) return null;
  if (intent.op === "rename-start") {
    const x = g.groupWidth ?? 0;
    return { kind: "name", lane: intent.lane, step: null, text: sig.name ?? "", box: { x, y: l.top, w: g.x0 - x, h: l.bottom - l.top } };
  }
  if (intent.op !== "label-start" || !Number.isInteger(intent.step)) return null;
  const seg = segmentAt(sig, intent.step);
  if (!/^[=2-9]$/.test(seg.ch)) return null;
  const a = stepBox(g, intent.lane, seg.start), b = stepBox(g, intent.lane, seg.end) ?? a;
  if (!a) return null;
  return { kind: "label", lane: intent.lane, step: seg.start, text: seg.label, box: { x: a.x, y: a.y, w: b.x + b.w - a.x, h: a.h } };
}

/** What a text field's typed text does: a rename (an empty name cancels) or a label (empty is allowed). */
export function fieldIntent(field, text) {
  if (!field) return null;
  const t = String(text ?? "");
  if (field.kind === "name") return t.trim() ? { op: "rename", lane: field.lane, name: t } : null;
  if (field.kind === "label") return { op: "label", lane: field.lane, step: field.step, label: t };
  return null;
}

/** The lane under a point's y on the drawing, held to the first and last lanes. */
export function laneAtY(g, y) {
  const ls = g?.lanes ?? [];
  if (!ls.length) return null;
  const k = ls.findIndex((l) => y >= l.top && y < l.bottom);
  return k >= 0 ? k : y < ls[0].top ? 0 : ls.length - 1;
}

/** The context strip's state for a lane: its options and whether it is first or last. A spacer has only move and remove. */
export function laneOptions(value, lane) {
  const ls = lanesOf(value), s = ls[lane];
  if (!s || !Number.isInteger(lane)) return null;
  const ends = { first: lane === 0, last: lane === ls.length - 1 };
  if (spacer(s)) return { lane, kind: "spacer", name: "", ...ends };
  return {
    lane, kind: "signal", name: s.name ?? "", clock: isClock(s),
    period: Number(s.period) || 1, phase: Number(s.phase) || 0, group: s.group ?? "", delay: Number(s.delay) || 0,
    hidden: s.hidden === true, hideName: s.hideName === true, data: /[=2-9]/.test(s.wave ?? ""), plain: !!subCycleOf(s.wave, s.period), ...ends,
  };
}

/** The strip's list of lanes: "1: D", "2: spacer". */
export const laneChoices = (value) => lanesOf(value).map((s, lane) => ({ lane, label: `${lane + 1}: ${spacer(s) ? "spacer" : s?.name || tpl(STR.laneN, { n: lane + 1 })}` }));

/** The + Signal menu: the circuit's node names once each, marked when the diagram already has them. */
export function signalMenu(value, names) {
  const have = new Set(lanesOf(value).map((s) => s?.name).filter(Boolean));
  return [...new Set((names ?? []).filter((n) => typeof n === "string" && n))].map((name) => ({ name, present: have.has(name) }));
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
  const n = charCount(value), clamp = (k) => Math.max(0, Math.min(n - 1, Math.round(Number(k) || 0)));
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
export function atFocus(intent, focus, value = null) {
  if (!intent || !focus) return intent ?? null;
  const { lane, step, anchor } = focus, ranged = Number.isInteger(anchor) && anchor !== step;
  const lo = ranged ? Math.min(anchor, step) : step, hi = ranged ? Math.max(anchor, step) : step;
  if (intent.op === "move") {   // [ and ]: the change that begins the focused value, one step
    const at = value ? changeAt(value, lane, step) : null;
    return at === null ? null : { op: "move", lane, step: at, by: intent.by };
  }
  if (intent.op === "insert") return { op: "insert", at: Math.max(1, lo), count: hi - lo + 1 };
  if (intent.op === "delete") return { op: "delete", at: lo, count: hi - lo + 1 };
  if (intent.op === "delay") return { ...intent, lane };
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
  return `${tpl(STR.nameStepStepLevel, { name: nameOf(value, lane), step: step + 1, level: DESCRIBE[ch] ?? ch })}${seg.label ? ` ${seg.label}` : ""}${seg.held ? STR.held : ""}`;
}

/** apply() with the history: undo and redo, and one entry for an intent that changed the value. */
export function perform(history, value, intent, link = null, linked = null) {
  // FX3: `linked` (shared/src/history.js linkHistory) also undoes or redoes the circuit when the step was a lane rename that renamed a net label.
  const stack = linked ?? history;
  if (intent?.op === "undo") { const prev = stack.undo(value); return prev === null ? { value, status: STR.nothingToUndo } : { value: prev, status: STR.undidTheLastChange }; }
  if (intent?.op === "redo") { const next = stack.redo(value); return next === null ? { value, status: STR.nothingToRedo } : { value: next, status: STR.redidTheChange }; }
  const r = apply(value, intent);
  let viaCircuit = false;
  // FX2: a lane that is a circuit node is renamed through the circuit (its net label), so the name stays one name; if the circuit refuses, nothing changes.
  if (intent?.op === "rename" && link && r.value !== value) {
    const old = lanesOf(value)[intent.lane]?.name;
    if (old && link.nodes.includes(old)) {
      const x = link.rename(old, String(intent.name).trim());
      if (x?.error) return { value, status: x.error };
      viaCircuit = true;
    }
  }
  if (history.record(value, r.value) && viaCircuit) linked?.mark(value, r.value);
  return r;
}
