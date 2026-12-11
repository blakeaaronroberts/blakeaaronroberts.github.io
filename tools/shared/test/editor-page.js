// SHELL1.3: a page for the editor core on the shell's DOM stand-in (shell-dom.js), shared by the Block, FSM and Interface suites.
// No browser. Not shipped. page() is the root the editor mounts in; its parts are found by the shell's own class names.
import { element, fakeEnv } from "./shell-dom.js";

globalThis.MutationObserver ??= class { observe() {} disconnect() {} };
globalThis.ResizeObserver ??= class { observe() {} disconnect() {} };
globalThis.requestAnimationFrame ??= (f) => f();

/** `l.<event>(e)` fires that event on the node (up the tree), the way a suite once called a stored listener. */
const listen = (n) => { n.l = new Proxy({}, { get: (_, type) => (e = {}) => n.fire(type, e) }); return n; };

export function page() {
  const env = fakeEnv(), root = listen(element("div", env.doc));
  const find = (text) => {
    const hit = (n) => n.tagName === "button" && (n.textContent === text || n.attrs["aria-label"] === text);
    const walk = (n) => (hit(n) ? n : n.children.map(walk).find(Boolean));
    return walk(root);
  };
  const part = (sel) => { const n = root.querySelector(sel); return n && (n.l ? n : listen(n)); };
  return {
    root, env, docs: env.doc,
    svg: () => part(".fe-canvas"), pane: () => part(".fe-props-body"), status: () => part(".fe-status"), bar: () => part(".fe-toolbar"),
    button: (text) => { const b = find(text); if (!b) throw new Error(`no button "${text}"`); return b; },
    press: (text) => page.click(page.btn(find, text)),
  };
}
page.btn = (find, text) => { const b = find(text); if (!b) throw new Error(`no button "${text}"`); return b; };
page.click = (b) => { b.fire("click", { target: b }); };

/** World to client pixels (the fake canvas is 200 px square). */
export function client(p, wx, wy) {
  const [vx, vy, w, h] = p.svg().attrs.viewBox.split(" ").map(Number);
  return [(wx - vx) * 200 / w, (wy - vy) * 200 / h];
}
export const ptr = (x, y, o = {}) => ({ clientX: x, clientY: y, button: 0, ...o });

/** A pointer helper on one page: down, move and up at world points. */
export function mouse(p) {
  const s = () => p.svg();
  return {
    down: (wx, wy, o) => s().l.pointerdown(ptr(...client(p, wx, wy), o)),
    move: (wx, wy, o) => s().l.pointermove(ptr(...client(p, wx, wy), o)),
    up: () => s().l.pointerup({}),
    click(wx, wy, o) { this.down(wx, wy, o); this.up(); },
    drag(from, to, o) { this.down(...from, o); this.move(...to, o); this.up(); },
  };
}
