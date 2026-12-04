// N1.2: a tiny element tree, so the renderers in this folder are plain functions with no DOM. The page turns a tree into
// elements with toDom; tests read it as text with toHtml. Attributes use HTML names ("class", "colspan"). Text is always text.

/** An element: h("td", { class: "x" }, "text", childNode). Falsy children are dropped; arrays are flattened. */
export const h = (tag, attrs = {}, ...kids) => ({ tag, attrs, kids: kids.flat(Infinity).filter((k) => k !== null && k !== undefined && k !== false) });

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The tree as HTML text, with every string escaped. */
export function toHtml(n) {
  if (typeof n !== "object") return esc(n);
  const a = Object.entries(n.attrs).filter(([, v]) => v !== false && v !== null && v !== undefined).map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${esc(v)}"`)).join("");
  return `<${n.tag}${a}>${n.kids.map(toHtml).join("")}</${n.tag}>`;
}

/** The tree as DOM elements (browser only). Strings go in as text nodes. */
export function toDom(n, doc = document) {
  if (typeof n !== "object") return doc.createTextNode(String(n));
  const e = doc.createElement(n.tag);
  for (const [k, v] of Object.entries(n.attrs)) if (v !== false && v !== null && v !== undefined) e.setAttribute(k, v === true ? "" : String(v));
  for (const k of n.kids) e.append(toDom(k, doc));
  return e;
}

/** All text in the tree, joined with nothing between pieces. */
export const textOf = (n) => (typeof n === "object" ? n.kids.map(textOf).join("") : String(n));
