// The shared drag router (SCH2): which handler a pointer move or release goes to, by the kind of the active gesture.
// Pure: no DOM. The built-in kinds are `pan` and `box`; a tool adds its own (a wire end, a run, a resize ...).
//
//   const drags = createDrags(gesture, { pan: panDrag(panBy), box: boxDrag({ at, set, done }), move: { move(ctx, p, e) {...}, end(done) {...} } })
//   drags.move(p, e)  -> true if a drag took the move (the tool then skips its hover handling)
//   drags.end()       -> the gesture's end result (or null); the kind's `end(result)` runs after the gesture has ended
//   drags.cancel()    -> drops the drag
//   a handler is { move?(ctx, p, e), end?(result) }

import { boxRect, panDelta } from "./gesture.js";

export function createDrags(gesture, handlers) {
  return {
    move(p, e) {
      if (!gesture.active) return false;
      const h = handlers[gesture.kind];
      if (!h) return false;
      h.move?.(gesture.ctx, p, e);
      return true;
    },
    end() {
      const done = gesture.end();
      if (done) handlers[done.kind]?.end?.(done);
      return done;
    },
    cancel: () => gesture.cancel(),
  };
}

/** Pan: the screen pixels moved since the last move go to `panBy(dx, dy)`. */
export const panDrag = (panBy) => ({ move: (ctx, _p, e) => panBy(...panDelta(ctx, e.clientX, e.clientY)) });

/**
 * Rubber band: ctx is { start, add }. `set(rect)` shows the band; on release `done(rect, ctx)` picks what is inside
 * (the band is cleared first by `set(null)`).
 */
export function boxDrag({ set, done }) {
  let rect = null;
  return {
    move: (ctx, p) => { rect = boxRect(ctx.start, p); set(rect); },
    end: ({ ctx }) => { const r = rect; rect = null; if (r) { set(null); done(r, ctx); } },
  };
}
