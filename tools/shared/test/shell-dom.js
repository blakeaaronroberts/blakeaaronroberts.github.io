// A small DOM stand-in for the shell (SHELL1.2): parses the html strings the shell builds into a tree with the few selectors, attributes,
// events and insertAdjacentHTML the shell uses. No browser. Not shipped.
const VOID = new Set(["input", "br", "img", "hr", "meta", "link"]);
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&");

export function element(tag, doc) {
  const l = {};   // listeners: type -> [fn]
  const el = {
    tagName: tag, attrs: {}, children: [], parent: null, text: "", ownerDocument: doc, listeners: l, clientWidth: 1280,
    get dataset() {
      return new Proxy({}, {
        get: (_, k) => el.attrs[`data-${dash(k)}`],
        set: (_, k, v) => { el.attrs[`data-${dash(k)}`] = String(v); return true; },
        has: (_, k) => `data-${dash(k)}` in el.attrs,
        ownKeys: () => Object.keys(el.attrs).filter((k) => k.startsWith("data-")).map((k) => k.slice(5).replace(/-(\w)/g, (_, c) => c.toUpperCase())),
        getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }),
      });
    },
    get hidden() { return "hidden" in el.attrs; }, set hidden(v) { el.toggleAttribute("hidden", !!v); },
    get disabled() { return "disabled" in el.attrs; }, set disabled(v) { el.toggleAttribute("disabled", !!v); },
    get open() { return "open" in el.attrs; }, set open(v) { el.toggleAttribute("open", !!v); },
    get className() { return el.attrs.class ?? ""; }, set className(v) { el.attrs.class = v; },
    get textContent() { return el.text + el.children.map((c) => c.textContent).join(""); },
    set textContent(v) { el.children = []; el.text = String(v); },
    get firstElementChild() { return el.children[0] ?? null; },
    getAttribute: (k) => (k in el.attrs ? el.attrs[k] : null), setAttribute: (k, v) => { el.attrs[k] = String(v); }, hasAttribute: (k) => k in el.attrs,
    toggleAttribute(k, on) { const want = on ?? !(k in el.attrs); if (want) el.attrs[k] = ""; else delete el.attrs[k]; return want; },
    get innerHTML() { return el.children.map(html).join(""); },
    set innerHTML(s) { el.children = []; el.text = ""; for (const c of parse(s, doc)) adopt(el, c); },
    set outerHTML(s) { const kids = parse(s, doc), at = el.parent.children.indexOf(el); kids.forEach((c) => (c.parent = el.parent)); el.parent.children.splice(at, 1, ...kids); },   // WBFIX: host slots are filled this way
    insertAdjacentHTML(where, s) {
      const kids = parse(s, doc), at = el.parent?.children.indexOf(el);
      if (where === "afterbegin") { kids.forEach((c) => (c.parent = el)); el.children.unshift(...kids); }
      else if (where === "beforebegin") { kids.forEach((c) => (c.parent = el.parent)); el.parent.children.splice(at, 0, ...kids); }
      else if (where === "beforeend") { kids.forEach((c) => (c.parent = el)); el.children.push(...kids); }
      else if (where === "afterend") { kids.forEach((c) => (c.parent = el.parent)); el.parent.children.splice(at + 1, 0, ...kids); }
      else throw new Error(`insertAdjacentHTML ${where} not in the stand-in`);
    },
    matches: (sel) => split(sel, ",").some((s) => matchesComplex(el, s.trim(), null)),
    closest(sel) { for (let n = el; n; n = n.parent) if (n.matches?.(sel)) return n; return null; },
    contains(n) { for (; n; n = n.parent) if (n === el) return true; return false; },
    querySelectorAll: (sel) => select(el, sel), querySelector: (sel) => select(el, sel)[0] ?? null,
    addEventListener(t, f) { (l[t] ??= []).push(f); }, removeEventListener(t, f) { l[t] = (l[t] ?? []).filter((x) => x !== f); },
    /** Fire an event on this node and up the tree, as the browser does (target set once). */
    fire(type, e = {}) { const ev = { type, target: el, preventDefault() { ev.prevented = true; }, stopPropagation() { ev.stopped = true; }, ...e }; for (let n = el; n && !ev.stopped; n = n.parent) for (const f of n.listeners?.[type] ?? []) f(ev); return ev; },
    dispatchEvent: () => true, focus() { doc.activeElement = el; }, remove() { if (el.parent) el.parent.children.splice(el.parent.children.indexOf(el), 1); },
  };
  // SHELL1.3: what the editor core's canvas and name block use.
  el.classList = { add: (...c) => { el.className = [...new Set([...el.className.split(/\s+/).filter(Boolean), ...c])].join(" "); }, remove: (...c) => { el.className = el.className.split(/\s+/).filter((x) => x && !c.includes(x)).join(" "); }, contains: (c) => el.className.split(/\s+/).includes(c) };
  el.style = {};
  el.append = (...c) => c.forEach((x) => { if (typeof x === "string") el.text += x; else adopt(el, x); });
  el.prepend = (...c) => { c.forEach((x) => (x.parent = el)); el.children.unshift(...c); };
  el.replaceChildren = (...c) => { el.children = []; el.text = ""; delete el.raw; c.forEach((x) => adopt(el, x)); };
  el.after = (...c) => { const i = el.parent.children.indexOf(el); c.forEach((x) => (x.parent = el.parent)); el.parent.children.splice(i + 1, 0, ...c); };
  el.before = (...c) => { c.forEach((x) => { x.remove?.(); x.parent = el.parent; }); el.parent.children.splice(el.parent.children.indexOf(el), 0, ...c); };
  el.removeAttribute ??= (k) => { delete el.attrs[k]; };
  el.replaceWith = (n) => { const i = el.parent.children.indexOf(el); n.parent = el.parent; el.parent.children.splice(i, 1, n); el.parent = null; };
  Object.defineProperty(el, "parentNode", { get: () => el.parent });
  if (tag === "svg") {
    el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 200, right: 200, bottom: 200 });
    el.createSVGPoint = () => ({ x: 0, y: 0, matrixTransform(m) { return m.apply(this); } });
    el.getScreenCTM = () => { const [x, y, w, h] = el.attrs.viewBox.split(" ").map(Number); return { inverse: () => ({ apply: (p) => ({ x: x + p.x * w / 200, y: y + p.y * h / 200 }) }) }; };
  }
  if (tag === "g") {   // a drawing group keeps the markup it was given as text, so a test reads what the tool drew
    Object.defineProperty(el, "innerHTML", { get: () => el.raw ?? el.children.map(html).join(""), set: (v) => { el.raw = String(v); el.children = []; } });
  }
  if (tag === "dialog") { el.showModal = () => el.toggleAttribute("open", true); el.close = () => el.toggleAttribute("open", false); }
  return el;
}
const dash = (k) => String(k).replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const adopt = (p, c) => { c.parent = p; p.children.push(c); };
const attrsOf = (el) => Object.entries(el.attrs).map(([k, v]) => (v === "" ? ` ${k}` : ` ${k}="${v}"`)).join("");
const html = (el) => `<${el.tagName}${attrsOf(el)}>${el.text}${el.children.map(html).join("")}${VOID.has(el.tagName) ? "" : `</${el.tagName}>`}`;

function parse(s, doc) {
  const root = element("#frag", doc), stack = [root];
  for (const m of s.matchAll(/<(\/?)([A-Za-z][\w-]*)((?:[^>"]|"[^"]*")*?)(\/?)>|([^<]+)/g)) {
    const top = stack[stack.length - 1];
    if (m[5] !== undefined) { top.text += unesc(m[5]); continue; }
    if (m[1]) { if (stack.length > 1) stack.pop(); continue; }
    const el = element(m[2].toLowerCase(), doc);
    for (const a of m[3].matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) el.attrs[a[1]] = a[2] === undefined ? "" : unesc(a[2]);
    adopt(top, el);
    if (!m[4] && !VOID.has(el.tagName) && el.tagName !== "path" && el.tagName !== "circle" && el.tagName !== "rect") stack.push(el);
  }
  return root.children.map((c) => { c.parent = null; return c; });
}

const split = (s, ch) => { const out = []; let d = 0, cur = ""; for (const c of s) { if (c === "[") d++; if (c === "]") d--; if (c === ch && !d) { out.push(cur); cur = ""; } else cur += c; } out.push(cur); return out; };
function simple(el, s) {
  if (s === ":scope") return true;
  if (s.endsWith(":checked")) return (el.checked ?? "checked" in el.attrs) && simple(el, s.slice(0, -8));   // DOC1: the Export window asks for its ticked rows
  const m = /^([a-z][\w-]*)?((?:\.[\w-]+|\[[^\]]+\])*)$/i.exec(s); if (!m) throw new Error(`selector ${s} not in the stand-in`);
  if (m[1] && el.tagName !== m[1]) return false;
  for (const p of m[2].matchAll(/\.([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]/g)) {
    if (p[1]) { if (!el.className.split(/\s+/).includes(p[1])) return false; }
    else if (p[3] === undefined ? !(p[2] in el.attrs) : el.attrs[p[2]] !== p[3]) return false;
  }
  return true;
}
function matchesComplex(el, sel, scope) {
  const parts = sel.replace(/\s*>\s*/g, " > ").split(/\s+/).filter(Boolean);
  const walk = (n, i) => {
    if (!simple(n, parts[i]) && !(parts[i] === ":scope" && n === scope)) return false;
    if (i === 0) return true;
    const rel = parts[i - 1];
    if (rel === ">") { const p = n.parent; return p ? walk(p, i - 2) : false; }
    for (let p = n.parent; p; p = p.parent) if (walk(p, i - 1)) return true;
    return false;
  };
  return walk(el, parts.length - 1);
}
function select(root, sel) {
  const out = [], all = [], visit = (n) => { for (const c of n.children) { all.push(c); visit(c); } };
  visit(root);
  for (const n of all) if (split(sel, ",").some((s) => matchesComplex(n, s.trim(), root))) out.push(n);
  return out;
}

export function fakeDocument() {
  const doc = { activeElement: null, listeners: {}, createElement: (t) => element(t, doc), createElementNS: (_, t) => element(t, doc), body: null, addEventListener(t, f) { (doc.listeners[t] ??= []).push(f); }, removeEventListener(t, f) { doc.listeners[t] = (doc.listeners[t] ?? []).filter((x) => x !== f); } };
  doc.body = element("body", doc);
  return doc;
}
/** A window and document that count what is registered on them, to check destroy() gives it all back. */
export function fakeEnv() {
  const doc = fakeDocument();
  const win = { listeners: {}, addEventListener(t, f) { (win.listeners[t] ??= []).push(f); }, removeEventListener(t, f) { win.listeners[t] = (win.listeners[t] ?? []).filter((x) => x !== f); }, dispatchEvent: () => true };
  doc.defaultView = win;
  const count = () => Object.values(win.listeners).concat(Object.values(doc.listeners)).reduce((n, a) => n + a.length, 0);
  return { win, doc, count };
}
