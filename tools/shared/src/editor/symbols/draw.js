// Drawing a symbol instance as nodes, shared by every editor tool. No DOM.
// The schematic's drawing (export.js) and Block, Interface and FSM all draw through symbolNodes,
// so a symbol and its line weight come out identical wherever it is drawn.

import { fmt } from "./geometry.js";
import { attr, walk } from "../xml.js";
import { BLOCK, blockNodes } from "./block.js";

export const sameColour = (a, b) => a.toUpperCase() === b.toUpperCase();

/** The line width (modules) every figure uses: the pack theme's `line.width_module`. */
export function lineWidth(theme) {
  return theme.line.width_module;
}

// ---- the pack's SVG, made standalone -------------------------------------------------

const DROP = new Set(["class", "id", "overflow", "version", "xmlns", "xmlns:xlink"]);

export function hex(colour) {
  const m = /^rgb\(\s*([\d.]+)(%?)\s*,\s*([\d.]+)(%?)\s*,\s*([\d.]+)(%?)\s*\)$/.exec(colour.trim());
  if (!m) return colour.trim();
  const ch = (v, pct) => Math.round(pct ? (+v * 255) / 100 : +v).toString(16).padStart(2, "0").toUpperCase();
  return `#${ch(m[1], m[2])}${ch(m[3], m[4])}${ch(m[5], m[6])}`;
}

/** style="a:b;c:d" to presentation attributes, so every SVG reader (PowerPoint included) sees them. Colours go through the theme. */
function cleanAttrs(attrs, pack) {
  const paint = (name, value) => (/^(fill|stroke)$/.test(name) && /^#[0-9A-Fa-f]{6}$/.test(hex(value)) ? pack.recolour(hex(value)) : value);
  const out = [];
  for (const [k, v] of attrs) {
    if (DROP.has(k) || k.startsWith("data-")) continue;
    if (k === "style") {
      for (const decl of v.split(";")) {
        const i = decl.indexOf(":");
        if (i > 0) { const name = decl.slice(0, i).trim(); out.push([name, paint(name, decl.slice(i + 1).trim())]); }
      }
    } else out.push([k, paint(k, v)]);
  }
  return out;
}

const standaloneCache = new WeakMap();

/**
 * The element's body and leads as plain nodes: <use> expanded, <defs>/<symbol> gone. A lead's node
 * carries `pin` (its pin's name), which is not an attribute, so it never reaches a file.
 */
export function standaloneSymbol(pack, type) {
  if (!standaloneCache.has(pack)) standaloneCache.set(pack, new Map());
  const cache = standaloneCache.get(pack);
  if (cache.has(type)) return cache.get(type);
  const root = pack.svgs.get(type);
  const ids = new Map();
  walk(root, (n) => { const id = attr(n, "id"); if (id) ids.set(id, n); });
  const expand = (n) => {
    if (n.tag === "defs" || n.tag === "symbol") return [];
    if (n.tag === "use") {
      const href = attr(n, "xlink:href") ?? attr(n, "href") ?? "";
      const target = href.startsWith("#") && ids.get(href.slice(1));
      if (!target) throw new Error(`${type}.svg: <use> points at ${href || "nothing"}, which is not in the file`);
      const x = +(attr(n, "x") ?? 0), y = +(attr(n, "y") ?? 0);
      const t = [attr(n, "transform"), x || y ? `translate(${fmt(x)} ${fmt(y)})` : null].filter(Boolean).join(" ");
      const rest = cleanAttrs(n.attrs.filter(([k]) => !["x", "y", "transform", "xlink:href", "href", "width", "height"].includes(k)), pack);
      const kids = (target.tag === "symbol" ? target.children : [target]).flatMap(expand);
      return [{ tag: "g", attrs: t ? [...rest, ["transform", t]] : rest, children: kids }];
    }
    const node = { tag: n.tag, attrs: cleanAttrs(n.attrs, pack), children: n.children.flatMap(expand) };
    if (n.tag === "path" && (attr(n, "class") ?? "").split(/\s+/).includes("lead") && attr(n, "data-pin")) node.pin = attr(n, "data-pin");
    if (node.tag === "g" && !node.attrs.length) return node.children;   // drop empty wrappers
    if (node.tag === "g" && !node.children.length) return [];
    return [node];
  };
  const nodes = root.children.flatMap(expand);
  cache.set(type, nodes);
  return nodes;
}

/** The symbol's nodes with some leads recoloured (a copy; the cached nodes are never changed). */
export function withLeadColours(nodes, byPin) {
  if (!Object.keys(byPin).length) return nodes;
  const walkCopy = (n) => {
    const attrs = n.pin && byPin[n.pin] ? n.attrs.map(([k, v]) => [k, k === "stroke" ? byPin[n.pin] : v]) : n.attrs;
    return { ...n, attrs, children: n.children.map(walkCopy) };
  };
  return nodes.map(walkCopy);
}

/** The symbol's body nodes with ink recoloured to `colour` (a copy). Leads (nodes with a pin) keep theirs; fills that are not ink stay. */
export function withBodyColour(nodes, ink, colour) {
  if (!colour) return nodes;
  const walkCopy = (n) => {
    if (n.pin) return n;
    const attrs = n.attrs.map(([k, v]) => [k, (k === "fill" || k === "stroke") && sameColour(v, ink) ? colour : v]);
    return { ...n, attrs, children: n.children.map(walkCopy) };
  };
  return nodes.map(walkCopy);
}

/**
 * The nodes of one symbol instance in its own frame (modules, y down). `instance` is {type, params?, body?, leads?}
 * (an element of a schematic document works as is): `body` recolours the outline and glyphs, `leads` maps a pin
 * name to a lead colour. `ink` is the colour the pack draws in (default the theme's ink). A block type draws the
 * built-in shape; any other type draws the pack's symbol. Returns [] for a type the pack lacks.
 */
export function symbolNodes(pack, instance, ink = pack.theme.roles.ink) {
  const { body = null, leads = {} } = instance;
  if (instance.type === BLOCK) return blockNodes(instance.params, pack, { body, leads });
  if (!pack.svgs.has(pack.drawStem(instance))) return [];
  return withBodyColour(withLeadColours(standaloneSymbol(pack, pack.drawStem(instance)), leads), ink, body);
}
