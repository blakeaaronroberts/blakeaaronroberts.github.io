// What a mounted editor registers outside its own element (listeners on window and document, observers, timers) and
// gives back when it is destroyed. Listeners on the editor's own nodes need no entry: they go with the nodes.
//
//   const life = lifetime();
//   life.on(window, "keydown", fn, opts);   life.observe(new MutationObserver(fn), node, init);   life.add(() => clearTimeout(t));
//   life.dispose();   // undoes every entry once, newest first; safe to call again

export function lifetime() {
  const undo = [];
  return {
    on(target, type, fn, options) { target.addEventListener(type, fn, options); undo.push(() => target.removeEventListener(type, fn, options)); },
    observe(observer, node, init) { observer.observe(node, init); undo.push(() => observer.disconnect()); return observer; },
    add(fn) { undo.push(fn); },
    dispose() { while (undo.length) { try { undo.pop()(); } catch { /* one failing entry must not keep the rest */ } } },
  };
}
