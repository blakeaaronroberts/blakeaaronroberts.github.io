// The canvas: draws the document into an inline <svg>. DOM code lives here and in app.js only.
//
// The scene comes from export.js drawing(), so the screen and the exported file agree.
// Every colour and size comes from the active theme (the pack's theme.json, or a private
// theme's roles over it); the editor sets none of its own.

import { fmt, fromSvg, STEPS_PER_MODULE, svgTransform, toSvg } from "./geometry.js";
import { endpoint, netHighlight } from "./doc.js";
import { drawing, headPath, hex, pathData } from "./export.js";
import { writeXml } from "./xml.js";
import { createCamera } from "../../shared/src/editor/camera.js";
import { BLOCK, blockDef, blockNodes, handlesOf } from "./block.js";
import { place } from "./geometry.js";


const NS = "http://www.w3.org/2000/svg";
/** The id of an element type's <symbol> in the page. */
export const symbolId = (type) => `fe-sym-${type}`;

/** A selected wire's outline: a dashed ink line wider than the wire. The net and floating (Z) wires use the accent blue, so
 *  the selection must not (UXREV3 aesthetic 7). Pure: render passes the theme's ink and the line weight. */
export function selectedWireOutline(id, points, { ink, lw }) {
  return `<path data-selected-wire="${id}" stroke="${ink}" stroke-opacity="0.8" stroke-width="${fmt(lw * 4)}" stroke-dasharray="${fmt(lw * 3)} ${fmt(lw * 2)}" stroke-linejoin="round" fill="none" d="${pathData(points)}"/>`;
}
const same = (a, b) => a.toUpperCase() === b.toUpperCase();

/** Draw the document into `svg` on the shared camera. The result has render(), setSymbols() and the camera's methods. */
export function createView(svg, basePack, { onCamera } = {}) {
  // Palette previews reuse these <symbol>s. Colours baked into the pack's SVGs go through the active pack's mapping,
  // so the palette matches the canvas (as shipped in light; dark roles in dark).
  const recolourAttrs = (n, pack) => ({ ...n, attrs: (n.attrs ?? []).map(([k, v]) => [k, v.replace(/#[0-9A-Fa-f]{6}|rgb\([^)]*\)/g, (c) => pack.recolour(hex(c)))]), children: (n.children ?? []).map((c) => recolourAttrs(c, pack)) });
  const symbolFor = (pack, stem) => {
    const inner = basePack.svgs.get(stem).children.map((n) => writeXml(recolourAttrs(n, pack))).join("");
    return `<symbol id="${symbolId(stem)}" overflow="visible">${inner}</symbol>`;
  };
  // Approved files are defined at once; a draft one only when the figure draws it (defining all of pack 0.5 takes seconds).
  const defined = new Set(basePack.index.elements.filter((e) => e.status === "approved").map((e) => e.json.replace(/.json$/, "")));
  let symbolPack = basePack;
  const symbolsFor = (pack) => [...defined].map((stem) => symbolFor(pack, stem)).join("");
  function define(stems) {
    for (const stem of stems) {
      if (defined.has(stem) || !basePack.svgs.has(stem)) continue;
      defined.add(stem);
      svg.querySelector(".fe-symbols").insertAdjacentHTML("beforeend", symbolFor(symbolPack, stem));
    }
  }
  svg.innerHTML = `
      <defs class="fe-symbols">${symbolsFor(basePack)}</defs>
      <defs>
      <pattern id="fe-grid" patternUnits="userSpaceOnUse" x="-0.5" y="-0.5" width="1" height="1">
        <circle class="fe-grid-dot" cx="0.5" cy="0.5"/>
      </pattern>
    </defs>
    <rect class="fe-paper"/>
    <image class="fe-backdrop" pointer-events="none" visibility="hidden"/>
    <rect class="fe-gridlayer" fill="url(#fe-grid)"/>
    <g class="fe-scene"></g>
    <g class="fe-overlay" fill="none"></g>`;
  const paper = svg.querySelector(".fe-paper"), grid = svg.querySelector(".fe-gridlayer"), gridDot = svg.querySelector(".fe-grid-dot");
  const scene = svg.querySelector(".fe-scene"), overlay = svg.querySelector(".fe-overlay");

  // View: the shared camera (centre in modules, modules per screen pixel). The paper and grid rects follow its box.
  const camera = createCamera(svg, {
    onApply: (b, cam) => {
      for (const r of [paper, grid]) {
        r.setAttribute("x", b.x); r.setAttribute("y", b.y); r.setAttribute("width", b.w); r.setAttribute("height", b.h);
      }
      onCamera?.(cam);
    },
  });
  const { cam, applyCamera, zoomAt, panBy, isFitted, refit } = camera;

  /** A pointer event's position in grid steps (fractional). */
  const toGrid = (evt) => fromSvg(camera.toWorld(evt));

  /** Fit a box (modules), or a default view of 40 x 24 modules about the origin; the flyout (.fe-left) is a cover. */
  function fit(b) {
    camera.fit(b ?? { min: [-20, -12], max: [20, 12] }, { cover: () => svg.closest?.(".fe")?.querySelector(".fe-left")?.getBoundingClientRect() });
  }

  /**
   * state: {doc, pack (the active theme's), selection {elements, wires, ports, labels}, typeset, labelPt,
   * levelTags, levelTagPt, levelTagColour, ghost, rubber, hover, box}. Returns the drawing.
   */
  function render(state) {
    const { pack } = state;
    // a draft element of the figure needs its type's symbol (the palette tile) and its own (the placing ghost)
    define([...state.doc.elements, ...(state.ghost ? [state.ghost] : [])].filter((e) => e.type !== BLOCK).flatMap((e) => [e.type, pack.drawStem(e)]));
    const { roles, line, junction } = pack.theme;
    const lw = line.width_module;
    paper.setAttribute("fill", roles.background);
    gridDot.setAttribute("r", fmt(lw / 2)); gridDot.setAttribute("fill", roles.grid);

    const d = drawing(state.doc, pack, {
      typeset: state.typeset, labelPt: state.labelPt, levelTags: state.levelTags,
      levelTagPt: state.levelTagPt, levelTagColour: state.levelTagColour, netNames: state.netNames, preserveLevels: true,
    });
    const parts = [];
    parts.push(`<g stroke="${roles.ink}" stroke-width="${fmt(lw)}" stroke-linecap="${line.cap}" stroke-linejoin="${line.join}" fill="none">`);
    for (const w of d.wires) {
      const own = same(w.colour, roles.ink) ? "" : ` stroke="${w.colour}"`;
      parts.push(`<path data-wire="${w.id}"${own} d="${pathData(w.points)}"/>`);
      if (w.slash) parts.push(`<path data-bus="${w.id}"${own} d="${pathData(w.slash)}"/>`);
    }
    parts.push("</g>");
    parts.push(`<g fill="${roles.ink}" stroke="none">`);
    for (const w of d.wires) for (const h of w.heads) parts.push(`<path data-head="${w.id}"${same(w.colour, roles.ink) ? "" : ` fill="${w.colour}"`} d="${headPath(h)}"/>`);
    parts.push("</g>");
    for (const e of d.elements) parts.push(`<g data-el="${e.el.id}" transform="${e.transform}">${e.nodes.map((n) => writeXml(n)).join("")}</g>`);
    if (d.links.length) parts.push(`<g fill="none" stroke="${roles.ink}" stroke-width="${fmt(lw)}" stroke-dasharray="${d.links[0].dash.map(fmt).join(" ")}">${d.links.map((l) => `<path data-link="${l.a}-${l.b}" d="${pathData(l.points)}"/>`).join("")}</g>`);
    parts.push(`<g fill="${roles.ink}">`);
    for (const c of [...d.joints, ...d.dots]) parts.push(`<circle cx="${fmt(c.at[0])}" cy="${fmt(c.at[1])}" r="${fmt(c.r)}"${same(c.colour, roles.ink) ? "" : ` fill="${c.colour}"`}/>`);
    parts.push("</g>");
    for (const l of d.labels) parts.push(`<g data-label="${l.key}" transform="${l.transform}">${l.nodes.map((n) => writeXml(n)).join("")}</g>`);
    const o = [], under = [];   // `under`: every wire mark (the highlighted net, the wire being drawn); drawn beneath the element symbols
    const sel = state.selection;
    const accent = `stroke="${roles.accent}" stroke-width="${fmt(lw)}"`;
    const dash = `stroke-dasharray="${fmt(lw * 3)} ${fmt(lw * 2)}"`;
    const rect = (b, extra = "") => `<rect ${accent} ${extra} x="${fmt(b.min[0])}" y="${fmt(b.min[1])}" width="${fmt(b.max[0] - b.min[0])}" height="${fmt(b.max[1] - b.min[1])}"/>`;
    for (const e of d.elements) if (sel.elements.includes(e.el.id)) o.push(rect(e.box, dash));
    // WIRE1: one highlight, the net. The selected wires get the strong halo; the rest of the selected or hovered net the
    // light one. Nothing selected or hovered, nothing highlighted.
    const lit = netHighlight(state.doc, pack, sel.wires, state.hoverWire ?? null);
    const halo = (w, opacity) => `<path data-net-halo="${w.id}" stroke="${roles.accent}" stroke-opacity="${opacity}" stroke-width="${fmt(lw * 4)}" stroke-linejoin="round" stroke-linecap="round" fill="none" d="${pathData(w.points)}"/>`;
    for (const w of d.wires) {
      if (lit.selected.includes(w.id)) under.push(selectedWireOutline(w.id, w.points, { ink: roles.ink, lw }));
      else if (lit.net.includes(w.id)) under.push(halo(w, "0.22"));
    }
    if (sel.wires.length === 1 && total(sel) === 1) {
      const wire = state.doc.wires.find((item) => item.id === sel.wires[0]);
      for (const side of ["from", "to"]) {
        const end = wire && endpoint(state.doc, pack, wire[side]);
        if (!end) continue;
        const [x, y] = toSvg(end.at);
        o.push(`<circle data-wire-end="${side}" fill="${roles.background}" ${accent} cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(junction.radius_module * 2.2)}"/>`);
      }
    }
    // Ports have no symbol of their own: the editor marks them (never exported) so they can be found and selected.
    for (const p of state.doc.ports) {
      const [x, y] = toSvg(p.at);
      const on = (sel.ports ?? []).includes(p.id);
      o.push(`<circle ${accent} stroke-opacity="${on ? 1 : 0.5}" ${on ? "" : dash} cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(junction.radius_module * 1.8)}"/>`);
    }
    const selectedJunction = state.doc.junctions.find((j) => j.id === state.selectedJunction);
    if (selectedJunction) {
      const [x, y] = toSvg(selectedJunction.at);
      o.push(`<circle ${accent} fill="none" cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(junction.radius_module * 2.2)}"/>`);
    }
    for (const l of d.labels) {
      const on = l.kind === "label" ? (sel.labels ?? []).includes(l.index) : l.kind === "port" ? (sel.ports ?? []).includes(l.id) : false;
      if (on) o.push(rect({ min: [l.box.min[0] - lw, l.box.min[1] - lw], max: [l.box.max[0] + lw, l.box.max[1] + lw] }, dash));
    }
    for (const i of sel.labels ?? []) {            // a free label that could not be drawn is still selectable at its anchor
      const l = state.doc.labels[i];
      if (l && !d.labels.some((x) => x.key === `label:${i}`)) { const [x, y] = toSvg(l.at); o.push(`<circle ${accent} cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(junction.radius_module * 1.8)}"/>`); }
    }
    // A single selected block shows its eight resize handles (drag one to change the size in whole modules).
    if (sel.elements.length === 1 && total(sel) === 1) {
      const el = state.doc.elements.find((e) => e.id === sel.elements[0]);
      if (el?.type === BLOCK) {
        const s = junction.radius_module * 1.6;
        for (const h of handlesOf(el.params)) {
          const [x, y] = toSvg(place(el, h.at));
          o.push(`<rect data-handle="${h.id}" fill="${roles.background}" ${accent} x="${fmt(x - s)}" y="${fmt(y - s)}" width="${fmt(2 * s)}" height="${fmt(2 * s)}"/>`);
        }
      }
    }
    if (state.ghost) {
      const el = state.ghost;
      if (el.type === BLOCK) o.push(`<g opacity="0.55" transform="${svgTransform(el)}">${blockNodes(el.params, pack).map((n) => writeXml(n)).join("")}</g>`);
      else o.push(`<g opacity="0.55"><use href="#${symbolId(pack.drawStem(el))}" transform="${svgTransform(el)}"/></g>`);
    }
    if (state.rubber && state.rubber.length > 1) {
      under.push(`<path stroke="${roles.accent}" stroke-width="${fmt(lw)}" ${dash} d="${pathData(state.rubber.map(toSvg))}"/>`);
    }
    if (state.hover) {
      const [x, y] = toSvg(state.hover);
      o.push(`<circle stroke="${roles.highlight}" stroke-width="${fmt(lw)}" cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(junction.radius_module * 1.6)}"/>`);
    }
    if (state.box) {
      const [a, b] = [toSvg(state.box.min), toSvg(state.box.max)];
      o.push(`<rect ${accent} stroke-dasharray="${fmt(lw * 2)} ${fmt(lw * 2)}" x="${fmt(Math.min(a[0], b[0]))}" y="${fmt(Math.min(a[1], b[1]))}" width="${fmt(Math.abs(b[0] - a[0]))}" height="${fmt(Math.abs(b[1] - a[1]))}"/>`);
    }
    scene.innerHTML = `<g class="fe-wire-marks" fill="none">${under.join("")}</g>` + parts.join("");
    overlay.innerHTML = o.join("");
    return d;
  }

  applyCamera();
  /** A locked image behind the grid, for tracing: {href, x, y, width, height (modules, top-left), opacity} or null to remove it. */
  function setBackdrop(b) {
    const img = svg.querySelector(".fe-backdrop");
    if (!b) { img.setAttribute("visibility", "hidden"); img.removeAttribute("href"); return; }
    img.setAttribute("href", b.href);
    for (const k of ["x", "y", "width", "height"]) img.setAttribute(k, String(b[k]));
    img.setAttribute("opacity", String(b.opacity));
    img.setAttribute("preserveAspectRatio", "none");
    img.setAttribute("visibility", "visible");
  }

  /** Dot spacing, in grid steps (1 = half a module, 2 = a module). Dots sit on multiples of it. */
  function setGrid(steps) {
    const w = steps / STEPS_PER_MODULE, pat = svg.querySelector("#fe-grid");
    pat.setAttribute("width", w); pat.setAttribute("height", w);
    pat.setAttribute("x", -w / 2); pat.setAttribute("y", -w / 2);
    gridDot.setAttribute("cx", w / 2); gridDot.setAttribute("cy", w / 2);
  }

  /** Redraw the palette's symbols with a pack's colour mapping (the light or dark canvas). */
  const setSymbols = (pack) => { symbolPack = pack; svg.querySelector(".fe-symbols").innerHTML = symbolsFor(pack); };

  return { render, toGrid, zoomAt, panBy, fit, isFitted, refit, applyCamera, setGrid, setSymbols, setBackdrop, cam };
}

const total = (s) => s.elements.length + s.wires.length + s.ports.length + s.labels.length;

/** A small preview of a block preset for the palette: its outline and pins, drawn in the active theme (no text). */
export function blockThumbnail(pack, params) {
  const def = blockDef(params);
  if (!def) return "";
  return `<svg xmlns="${NS}" class="fe-thumb" viewBox="${def.svg.viewBox.join(" ")}" aria-hidden="true" focusable="false">${blockNodes(params, pack).map((n) => writeXml(n)).join("")}</svg>`;
}

/** A small preview of one pack element for the palette (uses the canvas's <symbol>). */
export function thumbnail(pack, type) {
  const vb = pack.def(type).svg.viewBox;
  return `<svg xmlns="${NS}" class="fe-thumb" viewBox="${vb.join(" ")}" aria-hidden="true" focusable="false"><use href="#${symbolId(type)}"/></svg>`;
}
