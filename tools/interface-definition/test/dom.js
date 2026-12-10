// A minimal DOM stand-in for mounting the editor core in Deno (no browser): the same as tools/shared/test/editor-core.test.js,
// plus classList and a bar-button finder. Not shipped.
export function node(tag) {
  const l = {}, kids = [];
  const n = {
    tagName: tag, l, attrs: {}, dataset: {}, style: {}, children: kids, innerHTML: "", textContent: "", ownerDocument: null,
    classList: { add() {}, remove() {} },
    append: (...c) => kids.push(...c), prepend: (...c) => kids.unshift(...c), replaceChildren: (...c) => { kids.length = 0; kids.push(...c); n.innerHTML = ""; },
    setAttribute: (k, v) => (n.attrs[k] = v), getAttribute: (k) => n.attrs[k],
    addEventListener: (t, f) => (l[t] = f), removeEventListener: (t) => delete l[t],
    querySelectorAll: () => [], focus() {}, remove() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 200, right: 200, bottom: 200 }),
    createSVGPoint: () => ({ x: 0, y: 0, matrixTransform(m) { return m.apply(this); } }),
    getScreenCTM: () => {
      const [x, y, w, h] = n.attrs.viewBox.split(" ").map(Number);
      return { inverse: () => ({ apply: (p) => ({ x: x + p.x * w / 200, y: y + p.y * h / 200 }) }) };
    },
  };
  return n;
}

const target = () => { const l = {}; return { l, addEventListener: (t, f) => (l[t] = f), removeEventListener: (t) => delete l[t] }; };

/** root: [bar, pane, box > svg, status]. */
export function page() {
  const docs = { defaultView: target(), addEventListener() {}, removeEventListener() {}, body: node("body") };
  const fix = (n) => { n.ownerDocument = docs; return n; };
  docs.createElement = (t) => fix(node(t)); docs.createElementNS = (ns, t) => fix(node(t));
  const root = fix(node("div"));
  const find = (n, text) => (n.textContent === text && n.tagName === "button" ? n : n.children.map((c) => find(c, text)).find(Boolean));
  return {
    root, docs,
    svg: () => root.children[2].children[0], pane: () => root.children[1], status: () => root.children[3], bar: () => root.children[0],
    button: (text) => { const b = find(root.children[0], text); if (!b) throw new Error(`no button "${text}"`); return b; },
    press: (text) => page.click(find(root.children[0], text)),
  };
}
page.click = (b) => b.l.click({});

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
