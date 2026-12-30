// The shared autosave (EC1.7): debounced (800 ms), flushed on pagehide and when the page is hidden, and a storage that
// refuses (private window, full) is reported once. DOM-light: storage, timers and the failure report are passed in.
//
//   const s = createStore({ key, storage, delay, onFail, timers })
//     key       the storage key; none: nothing is kept (schedule and flush do nothing)
//     storage   () => a Storage (default: localStorage, read lazily; may be null)
//     onFail(e) called once, the first time a write fails
//     onWrite(ok) called after every write that was attempted (after onFail), with whether it succeeded
//   s.schedule(text)   keep this text soon; `text` may be a function (called at write time). A later call replaces it.
//   s.flush()          write the pending text now
//   s.read()           the stored text, or null
//   s.setAside(text)   the stored text will not open: keep it under "<key>.unreadable" (then .unreadable-2, ..) and return that key.
//                      When no copy can be made it returns null, and nothing is written over the stored text from then on.
//   s.attach(win, doc) flush on pagehide and on visibilitychange to hidden; returns the detach function
//   s.stop()           flush, then forget the timer

export const AUTOSAVE_MS = 800;

export function createStore({ key, storage = () => globalThis.localStorage, delay = AUTOSAVE_MS, onFail, onWrite, timers = { setTimeout: (f, ms) => globalThis.setTimeout(f, ms), clearTimeout: (t) => globalThis.clearTimeout(t) } } = {}) {
  let pending = null, timer = null, failed = false, blocked = false;
  const store = () => { try { return storage(); } catch { return null; } };
  const flush = () => {
    if (timer !== null) { timers.clearTimeout(timer); timer = null; }
    if (pending === null || blocked) return;
    const what = pending;
    pending = null;
    let ok = true;
    try { store()?.setItem(key, typeof what === "function" ? what() : what); } catch (e) { ok = false; if (!failed) { failed = true; onFail?.(e); } }
    onWrite?.(ok);
  };
  return {
    schedule(text) {
      if (!key) return;
      pending = text;
      if (timer !== null) timers.clearTimeout(timer);
      timer = timers.setTimeout(flush, delay);
    },
    flush,
    read() { try { return key ? store()?.getItem(key) ?? null : null; } catch { return null; } },
    setAside(text) {
      try {
        const s = store();
        for (let k = 1; ; k++) {
          const name = `${key}.unreadable${k > 1 ? `-${k}` : ""}`, there = s.getItem(name);
          if (there !== null && there !== undefined && there !== text) continue;   // an older copy is never replaced
          s.setItem(name, text);
          if (s.getItem(name) !== text) break;
          return name;
        }
      } catch { /* no room, or no storage */ }
      blocked = true;
      return null;
    },
    attach(win, doc) {
      const hidden = () => { if (doc?.visibilityState === "hidden") flush(); };
      win?.addEventListener("pagehide", flush);
      doc?.addEventListener("visibilitychange", hidden);
      return () => { win?.removeEventListener("pagehide", flush); doc?.removeEventListener("visibilitychange", hidden); };
    },
    stop() { flush(); },
    get pending() { return pending !== null; },
  };
}
