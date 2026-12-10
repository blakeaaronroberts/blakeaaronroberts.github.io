// The shared drag gesture: begin(base), previews, then end() or cancel(). Pure: it holds no DOM and no timers. It knows
// three things the tools used to repeat per drag: the document the drag started from (`base`), the document as the
// drag shows it now, and the rule that one drag is ONE history step, written only if the document changed.
//
//   const g = createGesture({ history, getDoc, setDoc, equal })
//     history  a shared createHistory (only `push` is used); getDoc/setDoc read and write the tool's current document
//     equal    (a, b) => same document? (default: same object, or same JSON)
//   g.begin(kind, base, ctx)   start; ctx is the drag's own data (start point, handle ...); one drag at a time.
//                              base null: a drag that never writes the document (pan, box): end and cancel touch nothing
//   g.preview(next)            show `next` (writes it with setDoc; nothing goes into history)
//   g.end()                    finish: { kind, base, ctx, changed }. If the document changed, ONE history.push(base);
//                              otherwise the document is put back to base. The tool then runs its own change hook.
//   g.cancel()                 drop the drag: the document goes back to base, history untouched
//   g.active, g.kind, g.base, g.ctx
//
// A tool's own gestures (a wire-end drag, a segment drag) are built on this same begin/end contract.
// Built-in drags are small pure helpers for what the pointer does, in the tool's own units:
//   panDelta(ctx, x, y)  screen pixels moved since the last call (ctx.x, ctx.y are updated)
//   boxRect(a, b)        { min, max } of the rubber band
//   moveDelta(a, b, snap)  b - a, snapped by the tool's `snap`
//   resizeDeltas(handle, a, b, { rotation, mirror, unit })  whole units dragged along each edge of `handle` ("n", "se", ...)
//   exceeds(a, b, limit) has the pointer moved `limit` or more from a (Euclidean)

const jsonEqual = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);

export function createGesture({ history, getDoc, setDoc, equal = jsonEqual }) {
  if (!history || !getDoc || !setDoc) throw new Error("createGesture: history, getDoc and setDoc are required");
  let cur = null;
  return {
    begin(kind, base, ctx = {}) {
      cur = { kind, base, ctx };
      return cur.ctx;
    },
    preview(next) { if (cur) setDoc(next); },
    end() {
      if (!cur) return null;
      const g = cur; cur = null;
      if (g.base === null) return { kind: g.kind, base: null, ctx: g.ctx, changed: false };
      const changed = !equal(getDoc(), g.base);
      if (changed) history.push(g.base); else setDoc(g.base);
      return { kind: g.kind, base: g.base, ctx: g.ctx, changed };
    },
    cancel() {
      if (!cur) return false;
      if (cur.base !== null) setDoc(cur.base);
      cur = null;
      return true;
    },
    get active() { return cur !== null; },
    get kind() { return cur?.kind ?? null; },
    get base() { return cur?.base ?? null; },
    get ctx() { return cur?.ctx ?? null; },
  };
}

export function panDelta(ctx, x, y) {
  const d = [x - ctx.x, y - ctx.y];
  ctx.x = x; ctx.y = y;
  return d;
}

export const boxRect = (a, b) => ({ min: [Math.min(a[0], b[0]), Math.min(a[1], b[1])], max: [Math.max(a[0], b[0]), Math.max(a[1], b[1])] });

export const moveDelta = (a, b, snap = (v) => v) => snap([b[0] - a[0], b[1] - a[1]]);

export const exceeds = (a, b, limit) => Math.hypot(b[0] - a[0], b[1] - a[1]) >= limit;

/** The pointer's move in the block's own frame (undo the rotation, then the mirror), in whole `unit`s along the dragged edges. */
export function resizeDeltas(handle, a, b, { rotation = 0, mirror = false, unit = 2 } = {}) {
  const [x, y] = [b[0] - a[0], b[1] - a[1]], r = (360 - rotation) % 360;
  let local;
  switch (r) {
    case 0: local = [x, y]; break;
    case 90: local = [-y, x]; break;
    case 180: local = [-x, -y]; break;
    case 270: local = [y, -x]; break;
    default: throw new Error(`rotation ${rotation}: use 0, 90, 180 or 270`);
  }
  if (mirror) local = [-local[0], local[1]];
  const z = (v) => (v === 0 ? 0 : v);   // no -0
  return {
    dw: z(Math.round((handle.includes("e") ? local[0] : handle.includes("w") ? -local[0] : 0) / unit)),
    dh: z(Math.round((handle.includes("n") ? local[1] : handle.includes("s") ? -local[1] : 0) / unit)),
  };
}
