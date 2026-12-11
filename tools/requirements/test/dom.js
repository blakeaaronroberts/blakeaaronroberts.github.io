// Minimal DOM stand-in for view tests: just what view.js uses. No browser. Not shipped.
export function installDom() {
  const mk = (tag) => {
    const l = {};
    const el = {
      tagName: tag.toLowerCase(), children: [], parent: null, attrs: {}, listeners: l, style: {}, _text: "",
      id: "", value: "", checked: false, hidden: false, disabled: false, open: false, selected: false, className: "", type: "", href: "", rows: 0,
      classList: { add: (c) => { el.className = (el.className + " " + c).trim(); }, contains: (c) => el.className.split(/\s+/).includes(c) },
      get textContent() { return el._text + el.children.map((c) => c.textContent).join(""); },
      set textContent(v) { el.children.forEach((c) => (c.parent = null)); el.children = []; el._text = String(v); },
      append(...k) { for (const c of k) { const n = typeof c === "string" ? Object.assign(mk("#text"), { _text: c }) : c; n.parent = el; el.children.push(n); } },
      replaceChildren(...k) { el.children.forEach((c) => (c.parent = null)); el.children = []; el._text = ""; el.append(...k); },
      setAttribute(k, v) { el.attrs[k] = String(v); }, getAttribute: (k) => (k in el.attrs ? el.attrs[k] : null),
      addEventListener(t, f) { (l[t] ??= []).push(f); }, removeEventListener(t, f) { l[t] = (l[t] ?? []).filter((x) => x !== f); },
      fire(t, e = {}) { const ev = { type: t, target: el, preventDefault() {}, ...e }; for (const f of l[t] ?? []) f(ev); return ev; },
      click() { return el.fire("click"); },
      all(sel) { const out = []; const walk = (n) => { for (const c of n.children) { if (match(c, sel)) out.push(c); walk(c); } }; walk(el); return out; },
      querySelectorAll(sel) { return el.all(sel); }, querySelector(sel) { return el.all(sel)[0] ?? null; },
      remove() { if (el.parent) el.parent.children.splice(el.parent.children.indexOf(el), 1); },
    };
    return el;
  };
  const match = (n, sel) => sel.split(",").some((s) => {
    const m = /^([a-z][\w-]*)?((?:\.[\w-]+|\[[^\]]+\])*)$/i.exec(s.trim());
    if (!m) throw new Error(`selector ${s}`);
    if (m[1] && n.tagName !== m[1]) return false;
    for (const p of m[2].matchAll(/\.([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]/g)) {
      if (p[1]) { if (!n.classList.contains(p[1])) return false; } else if (p[3] === undefined ? !(p[2] in n.attrs) : n.attrs[p[2]] !== p[3]) return false;
    }
    return true;
  });
  const doc = { activeElement: null, createElement: mk, body: mk("body") };
  globalThis.document = doc;
  return { doc, root: mk("div") };
}
