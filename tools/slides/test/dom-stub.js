// A minimal DOM stub, just enough to run Slides' mount() and destroy() under Deno (no DOM library in the repo).
// Every addEventListener, MutationObserver and timer is recorded, so a test can assert that destroy() leaves none behind.
// An element is generic: querySelector(sel) returns one cached element per selector, so mount's q("[data-x]") calls get real objects.

export function installDom() {
  const log = { listeners: new Set(), observers: new Set(), timers: new Set() };
  class Node {
    constructor(tag = "div") { this.tagName = tag.toUpperCase(); this.children = []; this.attrs = {}; this._q = new Map(); this._ls = new Map(); this.value = ""; this.hidden = false; this.textContent = ""; this.dataset = {}; this.style = {}; this.isConnected = true; this._cls = new Set(); this.files = []; }
    get classList() { const s = this._cls; return { add: (...c) => c.forEach((x) => s.add(x)), remove: (...c) => c.forEach((x) => s.delete(x)), toggle: (c, on) => { if (on ?? !s.has(c)) s.add(c); else s.delete(c); }, contains: (c) => s.has(c) }; }
    set innerHTML(h) { this._html = h; this._q.clear(); }
    get innerHTML() { return this._html ?? ""; }
    addEventListener(type, fn) { const k = [this, type, fn]; this._ls.set(`${type}`, [...(this._ls.get(type) ?? []), fn]); log.listeners.add(k); fn.__k = k; }
    removeEventListener(type, fn) { for (const k of log.listeners) if (k[0] === this && k[1] === type && k[2] === fn) log.listeners.delete(k); }   // match by target, type and fn: one fn may serve several types (tips: mouseover, focusin)
    querySelector(sel) { if (sel === ".fe-warnings") return null; if (!this._q.has(sel)) { const n = new Node(sel.replace(/[^a-z].*/i, "") || "div"); if (sel === "iframe") { n.contentDocument = makeDoc(); n.contentWindow = n.contentDocument.defaultView; } this._q.set(sel, n); } return this._q.get(sel); }
    querySelectorAll() { return []; }
    append(...n) { this.children.push(...n); } appendChild(n) { this.children.push(n); return n; } replaceChildren(...n) { this.children = n; this._q.clear(); this._html = ""; }
    setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; }
    prepend(...n) { this.children.unshift(...n); } before() {} after() {} remove() {} insertBefore(n) { this.children.push(n); return n; } removeChild() {} insertAdjacentHTML() {} toggleAttribute(k, on) { if (on ?? !(k in this.attrs)) this.attrs[k] = ""; else delete this.attrs[k]; } contains() { return false; } getBoundingClientRect() { return { width: 0, height: 0, left: 0, top: 0 }; }
    closest() { return null; } matches() { return false; } focus() {} click() {} close() {} showModal() {} scrollIntoView() {}
  }
  function makeDoc() {
    const d = new Node("#document");
    const win = new Node("window");
    Object.assign(d, {
      defaultView: win, head: new Node("head"), body: new Node("body"), documentElement: new Node("html"), images: [],
      open() {}, write() {}, close() {}, createElement: (t) => Object.assign(new Node(t), { ownerDocument: d }), importNode: (n) => n,
    });
    d.querySelectorAll = () => [];
    return d;
  }
  const doc = makeDoc();
  const win = doc.defaultView;
  const store = new Map();
  class MutationObserver { constructor(f) { this.f = f; } observe() { log.observers.add(this); } disconnect() { log.observers.delete(this); } }
  class ResizeObserver { observe() { log.observers.add(this); } disconnect() { log.observers.delete(this); } }
  const realSet = globalThis.setTimeout, realClear = globalThis.clearTimeout;
  const saved = { document: globalThis.document, window: globalThis.window, localStorage: globalThis.localStorage, getComputedStyle: globalThis.getComputedStyle, MutationObserver: globalThis.MutationObserver, ResizeObserver: globalThis.ResizeObserver, requestAnimationFrame: globalThis.requestAnimationFrame, setTimeout: realSet, clearTimeout: realClear };
  const set = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
  set("document", doc); set("window", Object.assign(win, { showDirectoryPicker: undefined }));
  set("localStorage", { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) });
  set("getComputedStyle", () => ({ getPropertyValue: () => "" }));
  set("MutationObserver", MutationObserver);
  set("ResizeObserver", ResizeObserver);
  set("requestAnimationFrame", () => 0);
  set("setTimeout", (f, ms, ...a) => { const id = realSet(() => { log.timers.delete(id); f(...a); }, ms, ...a); log.timers.add(id); return id; });
  set("clearTimeout", (id) => { log.timers.delete(id); realClear(id); });
  const restore = () => { for (const [k, v] of Object.entries(saved)) set(k, v); if (saved.document === undefined) { delete globalThis.document; delete globalThis.window; delete globalThis.localStorage; delete globalThis.getComputedStyle; delete globalThis.MutationObserver; delete globalThis.ResizeObserver; delete globalThis.requestAnimationFrame; } };
  return { document: doc, log, restore, element: () => new Node("div") };
}
