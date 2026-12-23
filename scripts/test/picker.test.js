// Palette picker (themes/picker.js): data-tip instead of title=, menuitemradio items, arrow-key menu.  quarto run scripts/test/picker.test.js
// Uses a small DOM stub: enough for mountPicker's fixed template, querySelector, events and focus.
import { PALETTES } from "../../themes/palettes.js";
import { mountPicker, setPalette, PALETTE_KEY, PICKER_STRINGS } from "../../themes/picker.js";

let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error("FAIL: " + m); } else console.log("ok: " + m); };

// --- DOM stub ---------------------------------------------------------------
const VOID = new Set(["br", "hr", "img", "input", "meta", "link"]);
const matches = (el, sel) => {
  const m = sel.match(/^\[([\w-]+)(?:=("?)([^"\]]*)\2)?\]$/);
  if (m) return m[3] === undefined ? el.attrs[m[1]] !== undefined : el.attrs[m[1]] === m[3];
  if (sel.startsWith(".")) return (el.attrs.class ?? "").split(/\s+/).includes(sel.slice(1));
  return el.tagName === sel;
};
const walk = (el, out = []) => { for (const c of el.children) { out.push(c); walk(c, out); } return out; };

class El {
  constructor(tag, owner) { this.tagName = tag; this.owner = owner; this.attrs = {}; this.children = []; this.parent = null; this.listeners = {}; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  removeAttribute(k) { delete this.attrs[k]; }
  get className() { return this.attrs.class ?? ""; }
  set className(v) { this.attrs.class = v; }
  get hidden() { return "hidden" in this.attrs; }
  set hidden(v) { if (v) this.attrs.hidden = ""; else delete this.attrs.hidden; }
  get dataset() {
    const d = {};
    for (const [k, v] of Object.entries(this.attrs)) if (k.startsWith("data-")) d[k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = v;
    return d;
  }
  append(...nodes) { for (const n of nodes) { n.parent = this; this.children.push(n); } }
  set innerHTML(html) {
    this.children = [];
    const stack = [this];
    const re = /<(\/?)([a-zA-Z][\w-]*)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*(\/?)>|[^<]+/g;
    for (const m of html.matchAll(re)) {
      if (!m[2]) continue;                        // text node
      if (m[1]) { if (stack.length > 1) stack.pop(); continue; }
      const el = new El(m[2], this.owner);
      for (const a of m[3].matchAll(/([\w-]+)(?:="([^"]*)")?/g)) el.attrs[a[1]] = a[2] ?? "";
      const top = stack[stack.length - 1];
      el.parent = top; top.children.push(el);
      if (!m[4] && !VOID.has(m[2])) stack.push(el);
    }
  }
  querySelector(sel) { return walk(this).find((e) => matches(e, sel)) ?? null; }
  querySelectorAll(sel) { return walk(this).filter((e) => matches(e, sel)); }
  closest(sel) { for (let n = this; n; n = n.parent) if (matches(n, sel)) return n; return null; }
  contains(node) { for (let n = node; n; n = n.parent) if (n === this) return true; return false; }
  addEventListener(type, f) { (this.listeners[type] ??= []).push(f); }
  // Events bubble to ancestors, as keydown and click do in a browser.
  fire(type, ev = {}) { const e = { type, target: this, preventDefault() {}, ...ev }; for (let n = this; n; n = n.parent) for (const f of n.listeners[type] ?? []) f(e); }
  focus() { this.owner.activeElement = this; }
}

const makeDoc = () => {
  const doc = { activeElement: null, listeners: {} };
  doc.documentElement = new El("html", doc);
  doc.createElement = (t) => new El(t, doc);
  doc.addEventListener = (type, f) => { (doc.listeners[type] ??= []).push(f); };
  doc.fire = (type, ev = {}) => { for (const f of doc.listeners[type] ?? []) f({ type, target: doc.activeElement, preventDefault() {}, ...ev }); };
  return doc;
};
const makeWin = () => {
  const m = new Map();
  return { localStorage: { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) } };
};
const setup = () => {
  const doc = makeDoc(), win = makeWin(), host = doc.createElement("div");
  const btn = mountPicker(host, { doc, win });
  const menu = host.querySelector(".ui-palette-menu");
  const items = menu.querySelectorAll("[data-palette]");
  return { doc, win, host, btn, menu, items };
};

// --- tests ------------------------------------------------------------------
{
  const { host, btn } = setup();
  ok(btn.getAttribute("data-tip") === PICKER_STRINGS.label, "button carries data-tip with the label (TIP1)");
  ok(btn.getAttribute("title") === null, "button has no native title=");
  ok(host.querySelectorAll("[title]").length === 0, "no element in the picker uses title=");
  ok(btn.getAttribute("aria-label") === PICKER_STRINGS.label, "button keeps its aria-label");
  ok(btn.getAttribute("aria-expanded") === "false" && btn.getAttribute("aria-haspopup") === "menu", "button is a menu button, closed");
}
{
  const { items, menu } = setup();
  ok(items.length === Object.keys(PALETTES).length && items.length > 1, `one menuitemradio per palette (${items.length})`);
  ok(items.every((b) => b.getAttribute("role") === "menuitemradio"), "items are menuitemradio");
  ok(menu.getAttribute("role") === "menu" && menu.hidden === true, "menu role=menu, hidden at start");
  ok(items.filter((b) => b.getAttribute("aria-checked") === "true").length === 1, "exactly one item checked");
}
{
  // Arrow keys in the menu: Down and Up move focus and wrap; Home and End jump.
  const { doc, btn, menu, items } = setup();
  btn.fire("keydown", { key: "ArrowDown" });
  ok(!menu.hidden && btn.getAttribute("aria-expanded") === "true", "ArrowDown on the button opens the menu");
  const checked = items.findIndex((b) => b.getAttribute("aria-checked") === "true");
  ok(doc.activeElement === items[checked], "opening focuses the current palette");
  const n = items.length;
  items[checked].fire("keydown", { key: "ArrowDown", target: items[checked] });
  ok(doc.activeElement === items[(checked + 1) % n], "ArrowDown moves focus to the next item");
  items[n - 1].fire("keydown", { key: "ArrowDown", target: items[n - 1] });
  ok(doc.activeElement === items[0], "ArrowDown wraps from last to first");
  items[0].fire("keydown", { key: "ArrowUp", target: items[0] });
  ok(doc.activeElement === items[n - 1], "ArrowUp wraps from first to last");
  items[n - 1].fire("keydown", { key: "Home", target: items[n - 1] });
  ok(doc.activeElement === items[0], "Home moves focus to the first item");
  items[0].fire("keydown", { key: "End", target: items[0] });
  ok(doc.activeElement === items[n - 1], "End moves focus to the last item");
  const ev = { key: "ArrowDown", target: items[0], prevented: false, preventDefault() { this.prevented = true; } };
  for (const f of menu.listeners.keydown) f(ev);
  ok(ev.prevented, "arrow keys stop page scrolling");
}
{
  // ArrowUp on the button also opens; Escape closes and returns focus to the button.
  const { doc, btn, menu, items } = setup();
  btn.fire("keydown", { key: "ArrowUp" });
  ok(!menu.hidden, "ArrowUp on the button opens the menu");
  doc.fire("keydown", { key: "Escape" });
  ok(menu.hidden && btn.getAttribute("aria-expanded") === "false", "Escape closes the menu");
  ok(doc.activeElement === btn, "Escape returns focus to the button");
  btn.fire("click");
  ok(!menu.hidden, "click on the button toggles the menu open");
  items[1].fire("click");
  ok(menu.hidden, "choosing an item closes the menu");
}
{
  // A click on an item applies the palette, stores it and marks it checked.
  const { doc, win, items } = setup();
  const target = items.find((b) => b.dataset.palette !== "blueprint") ?? items[0];
  target.fire("click");
  const id = target.dataset.palette;
  ok(doc.documentElement.getAttribute("data-palette") === id, `choosing ${id} sets html[data-palette]`);
  ok(win.localStorage.getItem(PALETTE_KEY) === id, "choice stored under ts-palette");
  ok(items.find((b) => b.dataset.palette === id).getAttribute("aria-checked") === "true", "chosen item marked checked");
  setPalette("blueprint", { doc, win });
  ok(!doc.documentElement.attrs["data-palette"], "blueprint removes data-palette");
}

if (fails) { console.error(`${fails} picker test(s) failed`); Deno.exit(1); }
console.log("all picker tests passed");
