// E3.2: the drawn diagram as the editor (beta). DOM. An overlay over drawTiming's SVG (never inside it, so exports are
// unchanged): pointer and keys become intents (commands.js), edits go through the host's `show`, and the overlay never
// changes the value itself.
//
//   const canvas = mountCanvas(area, { value, geometry, history, show, say })
//     area      the Diagram view: holds the Undo and Redo bar and the .td-canvas grid (shell.js)
//     value()   the current value; geometry() the geometry of the drawing on screen (drawTiming)
//     history   the tool's history (tools/shared/src/history.js); show(next, status, {record}) commits a value
//     canvas.update()  after every redraw: rebuilds the grid's rows and cells and the Undo and Redo states
//
// Pointer (Blake, 2026-12-03): a left click cycles the clicked step only; a drag along a lane paints the level that click
// would set over the steps passed (one Undo step); a right click opens a menu of every level. Touch: a tap sets, a
// one-finger pan scrolls. Keys: the canvas is one role="grid" with aria-activedescendant on the focused step; arrows
// move, Ctrl+arrows jump, Shift+arrows extend, a level key sets or paints, Space cycles, Shift+F10 opens the menu,
// Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z undo and redo, Escape cancels a drag or a range.
//
// E3.3: text is typed on the drawing: F2 or a double click on a name renames the lane; Enter or a double click on a data
// value types its label (Enter keeps, Escape cancels, leaving the field keeps). + Signal opens a menu of the circuit's
// nodes (and All, Other…, Spacer). The strip above the drawing shows the chosen lane's options (a name clicked, the
// lane picked in its list, or the lane of the focused step): rename, label, move, remove, clock, period, phase, group,
// delay, hide wave, hide name. Alt+Up and Alt+Down move the focused lane; dragging a name moves it to the lane dropped
// on. Every change is one Undo step.
//
// E3.4: a change is dragged along its lane (the mouse; [ and ] move the change at the focus, touch drags a change or the end by its grip, E3.5);
// the end of the drawing is dragged to add or remove steps, a click on the ruler picks a step, Add step and Remove step
// (Ctrl+Insert, Ctrl+Delete) act on the chosen step or the Shift range. An arrow is drawn with the Arrow button or A: press
// the first step and drag (or click, then click the second; from the keyboard, A, move, Enter). A click on an arrow
// chooses it: the arrow strip sets its shape and label, Delete removes it. Every gesture is one Undo step.

import { STRINGS as STR, fill as tpl } from "./strings.js";
import { lifetime } from "../../shared/src/editor/lifetime.js";
import { arrowGuide, hitTest } from "./hit.js";
import { apply, atFocus, cellName, changeTarget, dragIntent, edgeChoices, edgeOptions, editableLanes, fieldIntent, gripsOf, intentForKey, intentForPointer, laneAtY, laneChoices, laneOptions, LEVEL_MENU, moveFocus, perform, signalMenu, stepBox, stepsAfterDrag, stickyX, textField } from "./commands.js";
import { EDGE_OPS, edgesOf, charCount, segmentAt, stepCount, transitionLimits } from "./model.js";
import { floatTimingFields, setFloatHidden } from "./floatfields.js";

let instances = 0;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const pct = (a, b) => `${Math.round((a / b) * 1e5) / 1e3}%`;
const menuKey = (v) => (/^[xzhlud]$/.test(v) ? v.toUpperCase() : v);

/** A part that hides while it has the focus drops it to the page, out of reach of the pane's keys: move it first. */
export function keepKeys(active, hiding, to) {
  if (active && hiding.some((el) => el?.contains(active))) to?.focus({ preventScroll: true });
}

export function mountCanvas(area, { value, geometry, history, show, say, nodes = () => [], driven = () => [], renameNode = null, linked = null, typesetNames = null, onStep = null }) {
  const life = lifetime();   // the document listener below; destroy() gives it back
  const grid = area.querySelector(".td-canvas"), rows = grid.querySelector(".td-canvas-rows"), box = grid.querySelector(".td-canvas-focus");
  const wrap = area.querySelector(".td-canvas-wrap"), scroller = wrap?.parentElement ?? null;   // the scroller is #WaveDrom_Display_0
  const undoBtn = area.querySelector("[data-do=undo]"), redoBtn = area.querySelector("[data-do=redo]");
  const addBtn = area.querySelector("[data-signal-menu]");
  floatTimingFields(area);
  const nameIn = area.querySelector("[data-signal-name]"), strip = area.querySelector(".td-strip"), laneSel = strip?.querySelector("[data-strip=lane]"), props = strip?.querySelector(".td-strip-props");
  const uid = `td-c${++instances}`;
  let focus = null, drag = null, menu = null;
  let stripLane = null, field = null, laneDrag = null, addMenu = null, lastClick = null, choicesKey = null;
  // E3.4: a change, the end or an arrow being dragged (grab); the arrow tool (armed, and the step it began on); the chosen arrow
  const arrowStripEl = area.querySelector(".td-strip-arrow"), edgeSel = arrowStripEl?.querySelector("[data-arrow=edge]"), shapeSel = arrowStripEl?.querySelector("[data-arrow=shape]");
  const labelIn = arrowStripEl?.querySelector("[data-arrow=label]"), edgeRemove = arrowStripEl?.querySelector("[data-arrow-do=remove]"), arrowBtn = area.querySelector("[data-do=arrow]");
  let grab = null, armed = false, arrowFrom = null, selEdge = null, edgesKey = null;
  const TOLERANCE = 4;   // a mouse or pen press this close to a change, an arrow or the end takes it (Blake, E3.4); a touch press takes a change only by its grip
  const TAP = 6;         // E3.5: a press on a grip that moves less than this many screen px is a tap, not a drag
  const SVG = "http://www.w3.org/2000/svg";
  const overlay = document.createElementNS(SVG, "svg");
  overlay.setAttribute("class", "td-overlay");
  overlay.setAttribute("aria-hidden", "true");
  overlay.setAttribute("preserveAspectRatio", "none");
  grid.append(overlay);
  // E3.5: the grips (a touch handle on each change and on the end) and the name column that stays in view over a scrolled drawing
  const gripsEl = document.createElement("div");
  gripsEl.className = "td-grips";
  gripsEl.setAttribute("aria-hidden", "true");
  grid.append(gripsEl);
  let grips = [];
  const names = document.createElement("div");
  names.className = "td-names";
  names.setAttribute("aria-hidden", "true");
  names.hidden = true;
  wrap?.prepend(names);
  let selNames = new Set();   // the lanes whose nets the schematic has selected
  const hint = area.querySelector(".td-canvas-hint");
  if (hint) { hint.id ||= `${uid}-hint`; grid.setAttribute("aria-describedby", hint.id); }   // the grid's instructions, read with its name
  if (shapeSel) shapeSel.options = EDGE_OPS.map(([op, label]) => [op, label]);
  const busy = () => !!(drag || grab);

  const cellId = (lane, step) => `${uid}-${lane}-${step}`;
  const cellBox = stepBox;
  /** A pointer event as a point on the drawing (the overlay covers the SVG exactly; any CSS scale is undone). */
  function pointOf(e, g) {
    const r = grid.getBoundingClientRect(), scale = (r.width || 1) / g.width;
    // E3.5: while the name column stays in view over a scrolled drawing, a press over it means the name column
    const x = stickyX(g, { clientX: e.clientX, gridLeft: r.left, scrollerLeft: scroller ? scroller.getBoundingClientRect().left + scroller.clientLeft : 0, scrollLeft: names.hidden || !scroller ? 0 : scroller.scrollLeft, scale });
    return { x, y: ((e.clientY - r.top) * g.height) / (r.height || 1) };
  }

  // ---- E3.5: the name column stays in view when the drawing scrolls sideways (a clipped copy of the drawing, shown only then) ----
  const scaleOf = (g) => (grid.getBoundingClientRect().width || g.width) / g.width;
  function buildNames() {
    names.replaceChildren();
    const svg = wrap?.querySelector(".td-drawing > svg"), g = geometry();
    if (!svg || !g || !(g.x0 > 0)) return;
    const clone = svg.cloneNode(true), plate = document.createElement("div");
    clone.removeAttribute("id");
    for (const el of clone.querySelectorAll("[id]")) el.removeAttribute("id");   // the copy is decoration: no second element with an id
    plate.className = "td-names-plate";
    Object.assign(plate.style, { width: `${g.x0 * scaleOf(g)}px`, height: `${grid.getBoundingClientRect().height}px`, background: getComputedStyle(area).backgroundColor });
    plate.append(clone);
    names.append(plate);
  }
  function syncNames(rebuild = false) {
    const g = geometry(), on = !!(scroller && g && !grid.hidden && g.x0 > 0 && scroller.scrollLeft > 0);
    if (!on) { if (!names.hidden || names.firstChild) { names.hidden = true; names.replaceChildren(); } if (scroller) scroller.style.scrollPaddingLeft = ""; return; }
    if (scroller) scroller.style.scrollPaddingLeft = `${g.x0 * scaleOf(g)}px`;   // a step scrolled into view stays clear of the names
    if (rebuild || names.hidden || !names.firstChild) buildNames();
    names.hidden = false;
  }
  scroller?.addEventListener("scroll", () => syncNames(), { passive: true });

  /** E3.5: the touch grips, one on each change and on the end handle (commands.gripsOf), as percentages of the drawing. */
  function buildGrips(g, v) {
    grips = gripsOf(v, g);
    gripsEl.innerHTML = grips.map((q, i) => `<span class="td-grip td-grip-${q.kind}" data-grip="${i}" style="left:${pct(q.x, g.width)};top:${pct(q.y0, g.height)};height:${pct(q.y1 - q.y0, g.height)}"></span>`).join("");
  }

  function update() {
    const v = value(), g = geometry();
    const lanes = g && v.signal.length ? editableLanes(v) : [];
    if (!g || !v.signal.length) keepKeys(document.activeElement, [grid, strip, arrowStripEl], addBtn);
    grid.hidden = !g || !v.signal.length;
    if (grid.hidden) { rows.innerHTML = ""; gripsEl.innerHTML = ""; grips = []; syncNames(); grid.removeAttribute("aria-activedescendant"); closeField(false); syncStrip(); syncArrows(); return syncButtons(); }
    const n = charCount(v);
    focus = moveFocus(v, focus);
    grid.setAttribute("aria-rowcount", String(lanes.length));
    grid.setAttribute("aria-colcount", String(n));
    rows.innerHTML = lanes.map((li, r) => {
      const cells = [];
      for (let k = 0; k < n; k++) {
        const c = cellBox(g, li, k);
        if (!c) continue;
        const selected = focus && focus.lane === li && inRange(k);
        cells.push(`<div role="gridcell" id="${cellId(li, k)}" class="td-canvas-cell" aria-colindex="${k + 1}" aria-selected="${!!selected}" aria-label="${esc(cellName(v, li, k))}" style="left:${pct(c.x, g.width)};top:${pct(c.y, g.height)};width:${pct(c.w, g.width)};height:${pct(c.h, g.height)}"></div>`);
      }
      return `<div role="row" aria-rowindex="${r + 1}" data-lane="${li}">${cells.join("")}</div>`;
    }).join("");
    buildGrips(g, v);
    syncNames(true);
    placeFocus();
    placeField();
    syncStrip();
    syncArrows();
    syncButtons();
  }
  const inRange = (k) => {
    if (!focus) return false;
    const a = Number.isInteger(focus.anchor) ? focus.anchor : focus.step;
    return k >= Math.min(a, focus.step) && k <= Math.max(a, focus.step);
  };
  /** The focus box: a hairline in the accent role plus a dashed inset (so colour is not the only sign), over the step or the Shift range. */
  function placeFocus(scroll = false) {
    const g = geometry();
    const cell = focus && document.getElementById(cellId(focus.lane, focus.step));
    if (!g || !cell) { box.hidden = true; grid.removeAttribute("aria-activedescendant"); return; }
    grid.setAttribute("aria-activedescendant", cell.id);
    const a = Number.isInteger(focus.anchor) ? focus.anchor : focus.step;
    const from = cellBox(g, focus.lane, Math.min(a, focus.step)) ?? cellBox(g, focus.lane, focus.step), to = cellBox(g, focus.lane, Math.max(a, focus.step)) ?? from;
    box.hidden = false;
    Object.assign(box.style, { left: pct(from.x, g.width), top: pct(from.y, g.height), width: pct(to.x + to.w - from.x, g.width), height: pct(from.h, g.height) });
    if (scroll) cell.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  function setFocus(next, scroll = false) {
    focus = next;
    for (const c of rows.querySelectorAll('[aria-selected="true"]')) c.setAttribute("aria-selected", "false");
    if (focus) for (const c of rows.querySelectorAll(`[data-lane="${focus.lane}"] [role=gridcell]`)) if (inRange(Number(c.getAttribute("aria-colindex")) - 1)) c.setAttribute("aria-selected", "true");
    placeFocus(scroll);
    if (focus) { stripLane = focus.lane; syncStrip(); }
  }
  function syncButtons() {
    undoBtn?.setAttribute("aria-disabled", String(!history.canUndo));
    redoBtn?.setAttribute("aria-disabled", String(!history.canRedo));
  }

  /** One intent, one Undo step (perform records it); undo and redo say what they did. */
  function run(intent) {
    if (!intent) return;
    const before = value(), r = perform(history, before, intent, renameNode ? { nodes: nodes() ?? [], rename: renameNode } : null, linked);
    if (r.value !== before) show(r.value, r.status || null, { record: false });
    else if (r.status) say(r.status);
    syncButtons();
  }

  // ---- pointer: click, drag to paint, tap ----
  function preview() {
    const r = apply(drag.v0, dragIntent(drag.v0, drag.lane, drag.from, drag.to));
    if (r.value !== value()) show(r.value, null, { record: false });
    setFocus({ lane: drag.lane, step: drag.to, anchor: drag.from === drag.to ? null : drag.from });
  }
  function cancelDrag() {
    if (grab) {   // a change, the end or a new arrow: the value goes back to where it began
      const g0 = grab;
      grab = null;
      if (g0.v0 && g0.recording) {
        const start = history.cancel();
        if (start !== undefined && start !== value()) show(start, null, { record: false });
      }
      drawOverlay();
      syncButtons();
      return true;
    }
    if (!drag) return false;
    if (!drag.touch) {
      const start = history.cancel();
      if (start !== undefined && start !== value()) show(start, null, { record: false });
    }
    drag = null;
    syncButtons();
    return true;
  }

  // ---- E3.4: changes, the end handle and arrows dragged; the arrow tool; the chosen arrow ----
  const editableIn = (lane) => editableLanes(value()).includes(lane);
  /** The cursor over a change, an arrow or the end (CSS reads data-over). */
  function hover(e) {
    const g = geometry();
    if (!g) return;
    const hit = hitTest(g, pointOf(e, g), { tolerance: TOLERANCE }), k = armed ? (hit?.kind === "cell" || hit?.kind === "transition" ? "arrow-from" : "") : hit?.kind;
    const over = ["transition", "end", "arrow", "arrow-from"].includes(k) ? k : "";
    if ((grid.dataset.over ?? "") !== over) { if (over) grid.dataset.over = over; else delete grid.dataset.over; }
    if (arrowFrom && !grab) { arrowFrom.pointer = pointOf(e, g); drawOverlay(); }
  }
  /** A press on a change (drag it), the end (drag to add or remove steps) or an arrow (choose it). */
  function pressGrab(e, g, hit) {
    e.preventDefault();
    closeMenu();
    cancelDrag();
    grid.focus({ preventScroll: true });
    if (hit.kind === "arrow") {
      selEdge = hit.edge;
      syncArrows();
      return;
    }
    const v0 = value();
    if (hit.kind === "end") {
      const r = grid.getBoundingClientRect();
      grab = { kind: "end", v0, n: stepCount(v0), x: e.clientX, stepPx: g.stepW * (r.width / (g.width || 1)), id: e.pointerId, recording: true, status: "" };
    } else {
      if (!editableIn(hit.lane)) return;
      setFocus({ lane: hit.lane, step: hit.step, anchor: null });
      grab = { kind: "move", v0, lane: hit.lane, step: hit.step, id: e.pointerId, recording: true, status: "" };
    }
    if (selEdge !== null) { selEdge = null; syncArrows(); }
    try { grid.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ }
    history.begin(v0);
  }
  function moveGrab(e) {
    const g = geometry();
    if (!g || !grab) return;
    if (grab.tap) { if (Math.hypot(e.clientX - grab.tap.x, e.clientY - grab.tap.y) < TAP) return; grab.tap = null; }   // a press on a grip that has not moved yet may still be a tap
    if (grab.kind === "arrow") { grab.pointer = pointOf(e, g); if (arrowFrom) arrowFrom.pointer = grab.pointer; drawOverlay(); return; }
    let intent;
    if (grab.kind === "end") intent = { op: "steps", count: stepsAfterDrag({ stepW: grab.stepPx }, grab.n, e.clientX - grab.x) };
    else {
      const to = changeTarget(g, grab.lane, pointOf(e, g).x);
      if (to === null) return;
      intent = { op: "move", lane: grab.lane, step: grab.step, to };
    }
    const r = apply(grab.v0, intent);
    grab.status = r.status;
    if (r.value !== value()) show(r.value, null, { record: false });
    if (grab.kind === "move") {
      const lim = transitionLimits(grab.v0.signal[grab.lane], grab.step);
      if (lim) setFocus({ lane: grab.lane, step: Math.max(lim.min, Math.min(lim.max, intent.to)), anchor: null });
    }
  }
  function releaseGrab(e) {
    const d = grab;
    grab = null;
    if (d.tap) return tapGrip(e);
    if (d.kind === "arrow") {
      const g = geometry(), c = g && hitTest(g, pointOf(e, g), { tolerance: 0 });
      drawOverlay();
      if (c?.kind === "cell" && editableIn(c.lane) && (c.lane !== d.from.lane || c.step !== d.from.step)) finishArrow({ lane: c.lane, step: c.step });
      else if (arrowFrom) { say(tpl(STR.arrowFromLaneStepStep, { lane: laneName(arrowFrom.lane), step: arrowFrom.step + 1 })); drawOverlay(); }
      return;
    }
    history.end(value());
    if (d.status) say(d.status);
    syncButtons();
  }
  /** E3.5: a press on a grip (touch, or a mouse once touch has been seen): a drag moves the change or the end as for the mouse;
   *  a press that does not move is a tap, and the step under the finger is set (the grip covers steps, so a tap must pass through). */
  function pressGrip(e, g, i) {
    const q = grips[i];
    if (!q) return;
    pressGrab(e, g, q.kind === "end" ? { kind: "end" } : { kind: "transition", lane: q.lane, step: q.step });
    if (grab) grab.tap = { x: e.clientX, y: e.clientY };
  }
  function tapGrip(e) {
    const start = history.cancel();   // nothing moved: the gesture that began on the press is dropped, and the tap is one step of its own
    if (start !== undefined && start !== value()) show(start, null, { record: false });
    syncButtons();
    const g = geometry(), c = g && hitTest(g, pointOf(e, g), { tolerance: 0 });
    if (c?.kind !== "cell" || !editableIn(c.lane)) return;
    onStep?.(c.step);
    setFocus({ lane: c.lane, step: c.step, anchor: null });
    run(dragIntent(value(), c.lane, c.step, c.step));
  }
  const laneName = (lane) => value().signal[lane]?.name || tpl(STR.laneN, { n: lane + 1 });
  /** The Arrow button, the A key: arm or disarm the tool; `from` (the keyboard) names the first step at once. */
  function setArmed(on, from = null) {
    armed = on;
    arrowFrom = on && from ? { ...from, pointer: null } : null;
    arrowBtn?.setAttribute("aria-pressed", String(on));
    if (on) { delete grid.dataset.over; grid.dataset.tool = "arrow"; } else delete grid.dataset.tool;
    drawOverlay();
  }
  /** A press with the arrow tool: the first step (drag or click on), or the second. */
  function pressArrow(e, g, p) {
    const c = hitTest(g, p, { tolerance: 0 });
    if (c?.kind !== "cell" || !editableIn(c.lane)) return;
    e.preventDefault();
    grid.focus({ preventScroll: true });
    cancelDrag();
    if (arrowFrom) {
      if (c.lane === arrowFrom.lane && c.step === arrowFrom.step) return;
      return finishArrow({ lane: c.lane, step: c.step });
    }
    arrowFrom = { lane: c.lane, step: c.step, pointer: p };
    grab = { kind: "arrow", from: { lane: c.lane, step: c.step }, id: e.pointerId, pointer: p, recording: false };
    try { grid.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ }
    setFocus({ lane: c.lane, step: c.step, anchor: null });
    drawOverlay();
  }
  /** Draw the arrow from the first step to `to`: one Undo step; the new arrow is chosen and the tool is put down. */
  function finishArrow(to) {
    const from = arrowFrom && { lane: arrowFrom.lane, step: arrowFrom.step }, n = edgesOf(value()).length;
    setArmed(false);
    if (!from) return;
    run({ op: "connect", from, to });
    const m = edgesOf(value()).length;
    selEdge = m > n ? m - 1 : null;
    setFocus({ lane: to.lane, step: to.step, anchor: null });
    syncArrows();
  }
  /** The overlay: the chosen arrow's outline, the first step of a new arrow and the line being drawn. */
  function drawOverlay() {
    const g = geometry();
    if (!g || grid.hidden) { overlay.replaceChildren(); return; }
    overlay.setAttribute("viewBox", `0 0 ${g.width} ${g.height}`);
    let out = "";
    if (selNames.size) value().signal.forEach((s, i) => { const l = g.lanes?.[i]; if (l && s?.name && selNames.has(s.name)) out += `<rect class="td-ov-node" x="1" y="${l.top}" width="${g.width - 2}" height="${l.bottom - l.top}"/>`; });   // the schematic's selected nets
    const e = selEdge !== null ? g.edges?.find((x) => x.index === selEdge) : null;
    if (e) out += `<polyline class="td-ov-edge" points="${e.points.map((q) => q.join(",")).join(" ")}"/>`;
    if (arrowFrom) {
      const c = cellBox(g, arrowFrom.lane, arrowFrom.step);
      if (c) {
        out += `<rect class="td-ov-from" x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}"/>`;
        const q = arrowFrom.pointer ?? grab?.pointer, gl = arrowGuide(g, arrowFrom, q);   // TM7b: from the edge the arrow attaches to
        if (q && gl) out += `<line class="td-ov-rubber" x1="${gl.x1}" y1="${gl.y1}" x2="${gl.x2}" y2="${gl.y2}"/>`;
      }
    }
    overlay.innerHTML = out;
  }
  /** The arrow strip: the arrows listed, the chosen one's shape and label. It shows only when the diagram has arrows. */
  function syncArrows() {
    if (!arrowStripEl) return drawOverlay();
    const v = value(), choices = edgeChoices(v);
    if (selEdge !== null && selEdge >= choices.length) selEdge = null;
    arrowStripEl.hidden = !choices.length || grid.hidden;
    if (!arrowStripEl.hidden) {
      const key = choices.map((c) => c.label).join("\u0001");
      if (key !== edgesKey) { edgesKey = key; edgeSel.options = [["", STR.noneChosen], ...choices.map((c) => [String(c.edge), c.label])]; }
      edgeSel.value = selEdge === null ? "" : String(selEdge);
      const o = selEdge === null ? null : edgeOptions(v, selEdge);
      shapeSel.disabled = labelIn.disabled = !o;
      edgeRemove.setAttribute("aria-disabled", String(!o));
      if (o) {
        shapeSel.value = o.shape;
        if (labelIn !== document.activeElement) labelIn.value = o.label ?? "";
      } else { shapeSel.value = EDGE_OPS[0][0]; if (labelIn !== document.activeElement) labelIn.value = ""; }
    }
    drawOverlay();
  }
  arrowStripEl?.addEventListener("change", (e) => {
    const t = e.target.closest("[data-arrow]");
    if (!t) return;
    if (t.dataset.arrow === "edge") { selEdge = t.value === "" ? null : Number(t.value); return syncArrows(); }
    if (selEdge === null) return;
    if (t.dataset.arrow === "shape") run({ op: "edge", edge: selEdge, shape: t.value });
    if (t.dataset.arrow === "label") run({ op: "edge", edge: selEdge, label: t.value });
    syncArrows();
  });
  arrowStripEl?.addEventListener("click", (e) => {
    const b = e.target.closest("[data-arrow-do]");
    if (b && b.getAttribute("aria-disabled") !== "true") removeChosenArrow();
  });
  function removeChosenArrow() {
    if (selEdge === null) return;
    const at = selEdge;
    selEdge = null;
    run({ op: "edge-remove", edge: at });
    syncArrows();
    grid.focus({ preventScroll: true });
  }
  grid.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
    closeMenu();
    const g = geometry();
    if (!g) return;
    // A mouse or pen press within TOLERANCE of a change, an arrow or the end takes it; touch keeps tolerance 0 (a tap sets a step)
    // and takes a change or the end by its grip (E3.5).
    const touch = e.pointerType === "touch", p = pointOf(e, g);
    if (touch) grid.dataset.touch = "";   // CSS shows the grips from the first touch
    const grip = e.target.closest?.(".td-grip");
    if (grip && !armed && p.x >= g.x0) return pressGrip(e, g, Number(grip.dataset.grip));   // not under the name column that stays in view
    const hit = hitTest(g, p, { tolerance: touch ? 0 : TOLERANCE }), intent = intentForPointer(hit, { button: 0 });
    if (hit && (hit.kind === "name" || hit.kind === "lane")) return pressName(e, hit);
    if (armed) return pressArrow(e, g, p);
    if (hit && !touch && (hit.kind === "end" || hit.kind === "transition" || hit.kind === "arrow")) return pressGrab(e, g, hit);
    if (hit?.kind === "ruler") {
      const lane = focus?.lane ?? editableLanes(value())[0];
      if (!Number.isInteger(lane)) return;
      e.preventDefault();
      grid.focus({ preventScroll: true });
      cancelDrag();
      setFocus({ lane, step: hit.step, anchor: null });
      onStep?.(hit.step);
      return;
    }
    if (intent?.op !== "cycle" || !editableLanes(value()).includes(hit.lane)) return;
    e.preventDefault();
    grid.focus({ preventScroll: true });
    cancelDrag();
    if (selEdge !== null) { selEdge = null; syncArrows(); }
    if (sameClick(hit, 500)) return;   // the second press of a double click on a data value: dblclick types its label (a pointer event's detail is 0)
    onStep?.(hit.step);
    drag = { lane: hit.lane, from: hit.step, to: hit.step, v0: value(), id: e.pointerId, touch: e.pointerType === "touch", data: !!hit.data, size: history.size };
    if (drag.touch) { setFocus({ lane: hit.lane, step: hit.step, anchor: null }); return; }   // a tap sets on release; a pan scrolls and cancels it
    try { grid.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ }
    history.begin(drag.v0);
    preview();
  });
  grid.addEventListener("pointermove", (e) => {
    if (grab && e.pointerId === grab.id) return moveGrab(e);
    if (!drag && !laneDrag && e.pointerType !== "touch") hover(e);
    if (laneDrag && e.pointerId === laneDrag.id) {   // a name dragged: outline the lane it would drop on
      const g = geometry(), over = g && laneAtY(g, pointOf(e, g).y);
      if (Number.isInteger(over) && over !== laneDrag.over) { laneDrag.over = over; showDrop(g, over); }
      return;
    }
    if (!drag || drag.touch || e.pointerId !== drag.id) return;
    const g = geometry(), l = g?.lanes?.[drag.lane];
    if (!l) return;
    const hit = hitTest(g, { x: Math.max(g.x0, Math.min(g.plotEnd - 0.01, pointOf(e, g).x)), y: l.ym }, { tolerance: 0 });   // along the lane the drag began on
    if (hit?.kind !== "cell" || hit.lane !== drag.lane || hit.step === drag.to) return;
    drag.to = hit.step;
    preview();
  });
  grid.addEventListener("pointerup", (e) => {
    if (grab && e.pointerId === grab.id) return releaseGrab(e);
    if (laneDrag && e.pointerId === laneDrag.id) {
      const d = laneDrag;
      laneDrag = null;
      if (d.over === d.lane || !reorder(d.lane, d.over)) placeFocus();
      return;
    }
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    const intent = dragIntent(d.v0, d.lane, d.from, d.to);
    // A click remembers its step, so a second click there makes a double click (a data value's label) undo this one.
    lastClick = d.from === d.to ? { lane: d.lane, step: d.from, data: d.data, size: d.size, at: Date.now() } : null;
    if (d.touch) return run(intent);
    const r = apply(d.v0, intent);
    history.end(value());
    if (r.status) say(r.status);
    syncButtons();
  });
  grid.addEventListener("pointercancel", (e) => {
    if (laneDrag && e.pointerId === laneDrag.id) { laneDrag = null; placeFocus(); }
    if (drag && e.pointerId === drag.id) cancelDrag();
    if (grab && e.pointerId === grab.id) cancelDrag();
  });
  /** A double click: on a name it renames the lane; on a data value it takes back the first click's level and types the label. */
  grid.addEventListener("dblclick", (e) => {
    const g = geometry(), hit = g && hitTest(g, pointOf(e, g), { tolerance: 0 });
    if (hit?.kind === "name") { e.preventDefault(); laneDrag = null; openField({ op: "rename-start", lane: hit.lane }); return; }
    if (hit?.kind !== "cell" || !sameClick(hit)) return;
    e.preventDefault();
    const back = lastClick.size;
    lastClick = null;
    let v = value();
    while (history.size > back && history.canUndo) { const prev = history.undo(v); if (prev === null) break; v = prev; }
    if (v !== value()) show(v, null, { record: false });
    setFocus({ lane: hit.lane, step: hit.step, anchor: null });
    openField({ op: "label-start", lane: hit.lane, step: hit.step });
  });
  const sameClick = (hit, ms = 1000) => !!lastClick?.data && lastClick.lane === hit.lane && lastClick.step === hit.step && Date.now() - lastClick.at < ms;

  // ---- E3.3: a lane chosen by its name; a name dragged to another place ----
  function chooseLane(lane) {
    if (editableLanes(value()).includes(lane)) setFocus({ lane, step: focus?.step ?? 0, anchor: null });
    else { stripLane = lane; syncStrip(); }
  }
  function pressName(e, hit) {
    e.preventDefault();
    closeMenu();
    cancelDrag();
    grid.focus({ preventScroll: true });
    chooseLane(hit.lane);
    if (e.pointerType === "touch") return;   // touch: a tap chooses; the strip's Move up and Move down move
    laneDrag = { lane: hit.lane, over: hit.lane, id: e.pointerId };
    try { grid.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ }
  }
  function showDrop(g, lane) {
    const l = g.lanes?.[lane];
    if (!l) return;
    const x = g.groupWidth ?? 0;
    box.hidden = false;
    Object.assign(box.style, { left: pct(x, g.width), top: pct(l.top, g.height), width: pct(g.plotEnd - x, g.width), height: pct(l.bottom - l.top, g.height) });
  }
  /** Move a lane to place `to`; the focus and the strip follow it. One Undo step. */
  function reorder(lane, to) {
    const v = value();
    if (apply(v, { op: "reorder", lane, to }).value === v) return false;
    const map = (k) => (k === lane ? to : lane < to ? (k > lane && k <= to ? k - 1 : k) : k >= to && k < lane ? k + 1 : k);
    if (focus) focus = { ...focus, lane: map(focus.lane), anchor: null };
    stripLane = map(Number.isInteger(stripLane) ? stripLane : lane);
    run({ op: "reorder", lane, to });
    return true;
  }
  function removeLane(lane) {
    if (focus && focus.lane > lane) focus = { ...focus, lane: focus.lane - 1 };
    stripLane = lane;   // the lane after it (syncStrip keeps it in range)
    run({ op: "remove", lane });
    if (!value().signal.length) addBtn?.focus();
  }

  // ---- E3.3: text typed on the drawing (a name, a data value's label) ----
  function openField(intent, returnTo = grid) {
    closeField(false);
    const v = value(), f = textField(v, geometry(), intent);
    if (!f || !wrap) return false;
    const name = v.signal[f.lane].name || tpl(STR.laneN, { n: f.lane + 1 });
    const el = document.createElement("input");
    el.type = "text";
    el.className = "td-inplace";
    el.value = f.text;
    el.spellcheck = false;
    el.autocomplete = "off";
    el.setAttribute("aria-label", f.kind === "name" ? tpl(STR.nameOfName, { name }) : tpl(STR.labelOfTheValueOn, { name, step: f.step + 1 }));
    field = { el, f, returnTo };
    wrap.append(el);
    placeField();
    el.addEventListener("keydown", (e) => {
      e.stopPropagation();   // typing is the field's: not the grid's keys, not the host's
      if (e.key === "Enter") { e.preventDefault(); closeField(true, true); }
      else if (e.key === "Escape") { e.preventDefault(); closeField(false, true); }
    });
    el.addEventListener("blur", () => closeField(true));   // leaving the field keeps the text
    el.focus({ preventScroll: true });
    el.select();
    el.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    return true;
  }
  function closeField(keep, refocus = false) {
    if (!field) return;
    const { el, f, returnTo } = field;
    field = null;   // first: removing the field blurs it, and that closes it again
    const text = el.value;
    el.remove();
    if (refocus) (returnTo?.isConnected && !returnTo.closest("[hidden]") ? returnTo : grid).focus({ preventScroll: true });
    if (keep) run(fieldIntent(f, text));
  }
  /** After a redraw the field follows its name or value (a resize moves it); if that is gone, the field closes. */
  function placeField() {
    if (!field) return;
    const g = geometry(), at = field.f;
    const f = g && textField(value(), g, at.kind === "name" ? { op: "rename-start", lane: at.lane } : { op: "label-start", lane: at.lane, step: at.step });
    if (!f) return closeField(false);
    Object.assign(field.el.style, { left: pct(f.box.x, g.width), top: pct(f.box.y, g.height), width: pct(f.box.w, g.width), height: pct(f.box.h, g.height) });
  }

  // ---- E3.3: the context strip: the chosen lane's options ----
  const stripBtn = (act) => strip.querySelector(`[data-strip-do="${act}"]`);
  function syncStrip() {
    if (!strip) return;
    const v = value(), n = v?.signal?.length ?? 0;
    if (!n) { strip.hidden = true; stripLane = null; return; }
    stripLane = Math.max(0, Math.min(n - 1, Number.isInteger(stripLane) ? stripLane : focus?.lane ?? 0));
    const o = laneOptions(v, stripLane), signal = o.kind === "signal";
    strip.hidden = false;
    const choices = laneChoices(v), key = choices.map((c) => c.label).join("\u0001");
    if (key !== choicesKey) { choicesKey = key; laneSel.options = choices.map((c) => [String(c.lane), c.label]); }
    laneSel.value = String(stripLane);
    stripBtn("rename").setAttribute("aria-disabled", String(!signal));
    stripBtn("label").hidden = !(signal && focus && focus.lane === stripLane && textField(v, geometry(), { op: "label-start", lane: stripLane, step: focus.step }));
    stripBtn("plain").hidden = !(signal && o.plain);
    stripBtn("up").setAttribute("aria-disabled", String(o.first));
    stripBtn("down").setAttribute("aria-disabled", String(o.last));
    props.hidden = !signal;
    if (signal) for (const input of props.querySelectorAll("[data-strip]")) {
      if (input === document.activeElement) continue;   // never under the reader's typing
      const x = o[input.dataset.strip];
      if (input.type === "checkbox") input.checked = !!x; else input.value = String(x);
    }
  }
  strip?.addEventListener("change", (e) => {
    const input = e.target.closest("[data-strip]");
    if (!input) return;
    if (input.dataset.strip === "lane") return chooseLane(Number(input.value));
    if (!Number.isInteger(stripLane)) return;
    run({ op: "prop", lane: stripLane, key: input.dataset.strip, value: input.type === "checkbox" ? input.checked : input.value });
    syncStrip();
  });
  strip?.addEventListener("click", (e) => {
    const b = e.target.closest("[data-strip-do]");
    if (!b || b.getAttribute("aria-disabled") === "true" || !Number.isInteger(stripLane)) return;
    const lane = stripLane, act = b.dataset.stripDo;
    if (act === "rename") openField({ op: "rename-start", lane }, b);
    if (act === "label" && focus) openField({ op: "label-start", lane: focus.lane, step: focus.step }, b);
    if (act === "up" || act === "down") reorder(lane, lane + (act === "up" ? -1 : 1));
    if (act === "remove") removeLane(lane);
    if (act === "plain") { run({ op: "plain", lane }); syncStrip(); }
  });

  // ---- E3.3: + Signal: the circuit's nodes, every node, another name, a spacer ----
  if (addBtn && !addBtn.id) addBtn.id = `${uid}-add`;
  function closeAddMenu(refocus = false) {
    if (!addMenu) return;
    const m = addMenu;
    addMenu = null;
    try { window.MathJax?.typesetClear?.([m]); } catch { /* nothing typeset */ }
    m.remove();
    addBtn?.setAttribute("aria-expanded", "false");
    if (refocus) addBtn?.focus();
  }
  function openAddMenu() {
    closeAddMenu();
    closeMenu();
    const names = nodes() ?? [], items = signalMenu(value(), names), off = ' aria-disabled="true"';
    const item = (attrs, label, disabled = false, html = null) => `<button type="button" role="menuitem" tabindex="-1" ${attrs}${disabled ? off : ""}>${html ?? esc(label)}</button>`;
    addMenu = document.createElement("div");
    addMenu.className = "td-level-menu td-signal-menu";
    addMenu.setAttribute("role", "menu");
    addMenu.setAttribute("aria-labelledby", addBtn.id);
    // a node's name is typeset as it is on the drawing (the chips of the Edit tab did this); its accessible name stays the plain text
    addMenu.innerHTML = (items.length ? items.map((i) => item(`data-add="${esc(i.name)}" aria-label="${esc(i.name)}"`, i.name, i.present, typesetNames ? `\\(${esc(typesetNames.tex(i.name))}\\)` : null)).join("") : item("data-add-none", STR.noCircuitYetDrawOne, true))
      + '<div class="td-menu-sep" role="separator"></div>'
      + item("data-add-all", STR.all, !items.some((i) => !i.present)) + item("data-add-other", STR.other) + item("data-add-spacer", STR.spacer);
    document.body.append(addMenu);
    addBtn.setAttribute("aria-expanded", "true");
    const r = addBtn.getBoundingClientRect(), m = addMenu.getBoundingClientRect();
    Object.assign(addMenu.style, { left: `${Math.max(4, Math.min(r.left, window.innerWidth - m.width - 4))}px`, top: `${Math.max(4, Math.min(r.bottom + 2, window.innerHeight - m.height - 4))}px` });
    if (typesetNames && items.length) {
      const m = addMenu;
      typesetNames.run(m, items.map((i) => i.name)).catch((error) => {
        if (m !== addMenu) return;
        for (const b of m.querySelectorAll("[data-add]")) b.textContent = b.dataset.add;
        say(tpl(STR.couldNotTypesetNodeNames, { message: error.message }), true);
      });
    }
    const buttons = [...addMenu.querySelectorAll("button")];
    (buttons.find((b) => b.getAttribute("aria-disabled") !== "true") ?? buttons[0]).focus();
    addMenu.addEventListener("click", (e) => {
      const b = e.target.closest("button[role=menuitem]");
      if (!b || b.getAttribute("aria-disabled") === "true") return;
      closeAddMenu();
      if (b.hasAttribute("data-add-other")) return openNameField();
      const before = value().signal.length;
      if (b.dataset.add) run({ op: "add", names: [b.dataset.add], driven: driven() });
      else if (b.hasAttribute("data-add-all")) run({ op: "add", names, all: true, driven: driven() });
      else run({ op: "add-spacer" });
      afterAdd(before);
    });
    addMenu.addEventListener("keydown", (e) => {
      e.stopPropagation();
      const i = buttons.indexOf(document.activeElement);
      const go = (j) => { e.preventDefault(); buttons[(j + buttons.length) % buttons.length].focus(); };
      if (e.key === "ArrowDown") return go(i + 1);
      if (e.key === "ArrowUp") return go(i - 1);
      if (e.key === "Home") return go(0);
      if (e.key === "End") return go(buttons.length - 1);
      if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); closeAddMenu(true); }
    });
    addMenu.addEventListener("focusout", (e) => { if (addMenu && !addMenu.contains(e.relatedTarget)) closeAddMenu(); });
  }
  /** After an add: the first new lane is chosen and the grid has the keys (a spacer: the strip shows it). */
  function afterAdd(before) {
    const v = value();
    if (v.signal.length <= before) return addBtn?.focus();
    chooseLane(before);
    (editableLanes(v).includes(before) ? grid : addBtn)?.focus({ preventScroll: true });
  }
  function openNameField() {
    if (!nameIn) return;
    nameIn.value = "";
    setFloatHidden(nameIn, false);
    nameIn.focus();
  }
  addBtn?.addEventListener("click", () => (addMenu ? closeAddMenu(true) : openAddMenu()));
  addBtn?.addEventListener("keydown", (e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); openAddMenu(); } });
  nameIn?.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key !== "Enter" && e.key !== "Escape") return;
    e.preventDefault();
    const name = e.key === "Enter" ? nameIn.value.trim() : "";
    setFloatHidden(nameIn, true);
    if (!name) return addBtn?.focus();
    const before = value().signal.length;
    run({ op: "add", names: [name], driven: driven() });
    afterAdd(before);
  });
  nameIn?.addEventListener("blur", () => { setFloatHidden(nameIn, true); });

  // ---- the level menu: every WaveDrom character, for a right click or Shift+F10 ----
  function closeMenu(refocus = false) {
    if (!menu) return;
    const m = menu;
    menu = null;   // first: removing it moves the focus out, and that closes it again
    m.remove();
    if (refocus) grid.focus({ preventScroll: true });
  }
  function openMenu(at, x, y) {
    closeMenu();
    const v = value(), sig = v.signal[at.lane];
    if (!sig) return;
    const cur = segmentAt(sig, at.step).ch, now = cur === "2" ? "=" : cur, name = sig.name || tpl(STR.laneN, { n: at.lane + 1 });
    menu = document.createElement("div");
    menu.className = "td-level-menu";
    menu.setAttribute("role", "menu");
    menu.setAttribute("aria-label", tpl(STR.levelOfNameAtStep, { name, step: at.step + 1 }));
    menu.innerHTML = LEVEL_MENU.map((m) => `<button type="button" role="menuitemradio" aria-checked="${m.value === now}" data-level="${esc(m.value)}" tabindex="-1"><span class="td-level-key">${esc(menuKey(m.value))}</span> ${esc(m.label)}</button>`).join("");
    document.body.append(menu);
    const r = menu.getBoundingClientRect();
    Object.assign(menu.style, { left: `${Math.max(4, Math.min(x, window.innerWidth - r.width - 4))}px`, top: `${Math.max(4, Math.min(y, window.innerHeight - r.height - 4))}px` });
    const items = [...menu.querySelectorAll("button")];
    (items.find((b) => b.getAttribute("aria-checked") === "true") ?? items[0]).focus();
    menu.addEventListener("click", (e) => {
      const b = e.target.closest("[data-level]");
      if (!b) return;
      closeMenu(true);
      run(atFocus({ op: "set", value: b.dataset.level }, focus));
    });
    menu.addEventListener("keydown", (e) => {
      e.stopPropagation();   // the menu's keys are its own, not the host's
      const i = items.indexOf(document.activeElement);
      const go = (j) => { e.preventDefault(); items[(j + items.length) % items.length].focus(); };
      if (e.key === "ArrowDown") return go(i + 1);
      if (e.key === "ArrowUp") return go(i - 1);
      if (e.key === "Home") return go(0);
      if (e.key === "End") return go(items.length - 1);
      if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); closeMenu(true); }
    });
    menu.addEventListener("focusout", (e) => { if (menu && !menu.contains(e.relatedTarget)) closeMenu(); });
  }
  grid.addEventListener("contextmenu", (e) => {
    const g = geometry();
    const hit = g && hitTest(g, pointOf(e, g), { tolerance: 0 }), intent = intentForPointer(hit, { button: 2 });
    if (hit && (hit.kind === "name" || hit.kind === "lane")) {   // a name's options are the strip's: its lane list takes the keys
      e.preventDefault();
      laneDrag = null;
      chooseLane(hit.lane);
      laneSel?.focus();
      return;
    }
    if (intent?.op !== "menu" || !intent.items.length || !editableLanes(value()).includes(intent.lane)) return;   // other menus come with their batches
    e.preventDefault();
    cancelDrag();
    grid.focus({ preventScroll: true });
    const keep = focus && focus.lane === intent.lane && inRange(intent.step);   // inside the Shift range: the level paints the range
    setFocus(keep ? focus : { lane: intent.lane, step: intent.step, anchor: null });
    openMenu(focus, e.clientX, e.clientY);
  });
  life.on(document, "pointerdown", (e) => {
    if (menu && !menu.contains(e.target)) closeMenu();
    if (addMenu && !addMenu.contains(e.target) && !addBtn?.contains(e.target)) closeAddMenu();
  }, true);

  // ---- keys: on the grid, and Undo and Redo anywhere in the Diagram view (never the host's: Ctrl+Z reaches this pane only) ----
  area.addEventListener("keydown", (e) => {
    if (e.target.closest(".td-level-menu")) return;
    const inStrip = !!e.target.closest(".td-strip, .td-inplace, [data-signal-name]");
    // Typing in a box is the box's (the browser's own undo there); the strip's keys never reach the host either.
    if (e.target.closest("textarea, select, input:not([type=checkbox]):not([type=radio])")) { if (inStrip) e.stopPropagation(); return; }
    const intent = intentForKey(e), onGrid = e.target === grid;
    if (intent?.op === "undo" || intent?.op === "redo") {
      e.preventDefault(); e.stopPropagation();
      if (cancelDrag()) return;   // inside a drag, undo drops the drag (the value goes back to where it began)
      return run(intent);
    }
    if (!onGrid) { if (inStrip) e.stopPropagation(); return; }
    if (e.key === "Tab") return;
    e.stopPropagation();   // the canvas has the keyboard: the host's hotkeys (W, P, T, Delete, ...) do not act behind it
    if ((e.key === "Delete" || e.key === "Backspace") && !e.ctrlKey && !e.metaKey && !e.altKey && selEdge !== null) { e.preventDefault(); return removeChosenArrow(); }
    if (!intent) return;
    const v = value();
    switch (intent.op) {
      case "focus": e.preventDefault(); if (!busy()) setFocus(moveFocus(v, focus, intent), true); return;
      case "set": case "cycle": e.preventDefault(); if (!busy() && focus) { run(atFocus(intent, focus)); setFocus({ ...focus, anchor: null }); } return;
      case "menu": {
        e.preventDefault();
        if (busy() || !focus) return;
        const r = document.getElementById(cellId(focus.lane, focus.step))?.getBoundingClientRect();
        if (r) openMenu(focus, r.left, r.bottom);
        return;
      }
      case "cancel":
        e.preventDefault();
        if (cancelDrag()) { if (armed) setArmed(false); return; }
        if (armed) { setArmed(false); say(STR.arrowCancelled); return; }
        if (selEdge !== null) { selEdge = null; syncArrows(); return; }
        if (focus?.anchor !== null) setFocus({ ...focus, anchor: null });
        return;
      case "rename-start": e.preventDefault(); if (!busy() && focus) openField({ op: "rename-start", lane: focus.lane }); return;
      case "label-start":
        e.preventDefault();
        if (busy() || !focus) return;
        if (armed && arrowFrom) {   // Enter ends the arrow begun with A, at the step the focus is on
          if (focus.lane === arrowFrom.lane && focus.step === arrowFrom.step) return say(STR.moveToADifferentStep);
          return finishArrow({ lane: focus.lane, step: focus.step });
        }
        openField({ op: "label-start", lane: focus.lane, step: focus.step });
        return;
      case "reorder": e.preventDefault(); if (!busy() && focus) reorder(focus.lane, focus.lane + intent.by); setFocus(focus, true); return;
      case "arrow-start":
        e.preventDefault();
        if (armed) { setArmed(false); say(STR.arrowCancelled); return; }
        if (busy() || !focus || !editableIn(focus.lane)) return;
        setArmed(true, { lane: focus.lane, step: focus.step });
        say(tpl(STR.arrowFromLaneStepStep2, { lane: laneName(focus.lane), step: focus.step + 1 }));
        return;
      case "move": case "insert": case "delete": case "delay":
        e.preventDefault();
        if (busy() || !focus) return;
        run(atFocus(intent, focus, v));
        return;
      default: return;
    }
  });
  grid.addEventListener("focus", () => { if (!focus) { focus = moveFocus(value(), null); placeFocus(); } });
  area.addEventListener("click", (e) => {
    const act = e.target.closest("[data-do]")?.dataset.do;
    if (act === "undo" || act === "redo") { cancelDrag(); run({ op: act }); }
    if (act === "add-spacer") { cancelDrag(); run({ op: "add-spacer" }); }
    if (act === "arrow") { cancelDrag(); if (armed) setArmed(false); else { setArmed(true); say(STR.arrowPressTheFirstStep); } }
    if (act === "add-step" || act === "remove-step") {
      if (!focus) return say(STR.chooseAStepFirst);
      const intent = atFocus({ op: act === "add-step" ? "insert" : "delete", count: 1 }, focus, value());
      run(intent);
      grid.focus({ preventScroll: true });
    }
  });

  return {
    destroy() { life.dispose(); },
    update, get focus() { return focus; },
    /** E3.5: outline the lanes whose nets are selected in the schematic (names), as the Edit grid's rows were. */
    setSelectedLanes(list) { selNames = new Set((list ?? []).filter((n) => typeof n === "string")); drawOverlay(); },
  };
}
