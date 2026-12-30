// Playback over a finished trace (SIM1.1). No DOM. The cursor moves over the instants of a trace/0.1; nothing is
// simulated here, so stepping back is an index lookup and the page keeps no state of its own.
//
//   const pb = createPlayback(trace)
//   pb.next(), pb.prev(), pb.reset(), pb.last(), pb.seek(i), pb.runTo(t), pb.nextStep(), pb.prevStep()
//   pb.level(signal), pb.levels(), pb.t, pb.index, pb.stepIndex, pb.atStart, pb.atEnd
//   pb.addBreakpoint({ signal, level? }) -> id,  pb.removeBreakpoint(id),  pb.breakpoints
//
// An instant is a time at which something happens: the start of a scenario step, or a change of level. Index -1 is
// "before the run": every signal is X ("Every signal starts at X before time 0", trace/0.1).

/** The instants of a trace, in time order: { t, step, stepStart, changes: [{ signal, value, prev }] }. */
export function instantsOf(trace) {
  const starts = new Map(trace.steps.map((s) => [s.start, s.index]));
  const times = new Set([...starts.keys(), ...trace.changes.map((c) => c.t)]);
  const sorted = [...times].sort((a, b) => a - b);
  const byTime = new Map(sorted.map((t, i) => [t, i]));
  const out = sorted.map((t) => ({ t, step: 0, stepStart: starts.has(t), changes: [] }));
  const last = new Map();   // signal -> level before this change
  for (const c of trace.changes) {
    out[byTime.get(c.t)].changes.push({ signal: c.signal, value: c.value, prev: last.get(c.signal) ?? "X" });
    last.set(c.signal, c.value);
  }
  let s = 0;
  for (const inst of out) {
    while (s + 1 < trace.steps.length && trace.steps[s + 1].start <= inst.t) s++;
    inst.step = s;
  }
  return out;
}

/** A cursor over a finished trace; its methods are listed in src/README.md. */
export function createPlayback(trace) {
  const instants = instantsOf(trace);
  const state = new Map(trace.signals.map((s) => [s, "X"]));
  let index = -1;
  let nextId = 1;
  const breakpoints = [];

  const apply = (inst) => { for (const c of inst.changes) state.set(c.signal, c.value); };
  const undo = (inst) => { for (let k = inst.changes.length - 1; k >= 0; k--) state.set(inst.changes[k].signal, inst.changes[k].prev); };
  const clamp = (i) => Math.max(-1, Math.min(instants.length - 1, Math.trunc(i)));

  /** Does this instant's changes meet a breakpoint? Returns the first that does, else null. */
  function hitAt(inst) {
    for (const bp of breakpoints) {
      if (inst.changes.some((c) => c.signal === bp.signal && (bp.level === undefined || c.value === bp.level))) return bp;
    }
    return null;
  }

  function seek(i) {
    i = clamp(i);
    while (index < i) apply(instants[++index]);
    while (index > i) undo(instants[index--]);
    return index;
  }

  const pb = {
    trace, instants,
    get length() { return instants.length; },
    get index() { return index; },
    get atStart() { return index < 0; },
    get atEnd() { return index >= instants.length - 1; },
    /** The time at the cursor; null before the run. */
    get t() { return index < 0 ? null : instants[index].t; },
    get stepIndex() { return index < 0 ? null : instants[index].step; },
    get breakpoints() { return breakpoints.map((b) => ({ ...b })); },
    level: (signal) => state.get(signal),
    levels: () => new Map(state),
    seek,
    reset: () => seek(-1),
    last: () => seek(instants.length - 1),
    /** One instant forward. Returns { moved, hit }: hit is the breakpoint the new instant met, if any. */
    next() {
      if (pb.atEnd) return { moved: false, hit: null };
      seek(index + 1);
      return { moved: true, hit: hitAt(instants[index]) };
    },
    prev() {
      if (pb.atStart) return { moved: false, hit: null };
      seek(index - 1);
      return { moved: true, hit: null };
    },
    /** To the last instant at or before time t (before the run when t is earlier than the first). */
    runTo(t) {
      let lo = 0, hi = instants.length;   // first instant with time > t
      while (lo < hi) { const m = (lo + hi) >> 1; if (instants[m].t <= t) lo = m + 1; else hi = m; }
      return seek(lo - 1);
    },
    /** To the first instant of the next scenario step (the end when there is none). */
    nextStep() {
      const s = index < 0 ? -1 : instants[index].step;
      let i = index + 1;
      while (i < instants.length && instants[i].step <= s) i++;
      return seek(i >= instants.length ? instants.length - 1 : i);
    },
    /** To the first instant of the step the cursor is in, or of the one before when it is already there. */
    prevStep() {
      if (index < 0) return index;
      const firstOf = (i) => { while (i > 0 && instants[i - 1].step === instants[i].step) i--; return i; };
      const start = firstOf(index);
      if (start < index) return seek(start);
      return seek(start === 0 ? -1 : firstOf(start - 1));
    },
    /** Run forward, one instant at a time, until a breakpoint is met or the end (at most `limit` instants). */
    advance(limit = Infinity) {
      let moved = 0;
      while (moved < limit) {
        const r = pb.next();
        if (!r.moved) return { moved, hit: null, end: true };
        moved++;
        if (r.hit) return { moved, hit: r.hit, end: pb.atEnd };
      }
      return { moved, hit: null, end: pb.atEnd };
    },
    /** A breakpoint: a signal, and a level it must change to (leave it out for any change). Returns its id. */
    addBreakpoint({ signal, level }) {
      if (!state.has(signal)) throw new Error(`breakpoint: "${signal}" is not a signal of the trace`);
      if (level !== undefined && !["0", "1", "X", "Z"].includes(level)) throw new Error(`breakpoint: level must be 0, 1, X or Z, not ${JSON.stringify(level)}`);
      const bp = { id: nextId++, signal, ...(level === undefined ? {} : { level }) };
      breakpoints.push(bp);
      return bp.id;
    },
    removeBreakpoint(id) {
      const i = breakpoints.findIndex((b) => b.id === id);
      if (i >= 0) breakpoints.splice(i, 1);
      return i >= 0;
    },
    clearBreakpoints() { breakpoints.length = 0; },
  };
  return pb;
}
