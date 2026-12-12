// Interface Definition as a configuration of the shared editor core: the Block Diagram's config (same model, same format,
// same editing) with three views, a naming rule for edges, and a pane option for full or abbreviated names.
// `createConfig()` gives one config with its own view state, so each mounted editor keeps its own.
import * as BD from "../../block-diagram/src/index.js";
import { choice, esc, field, group } from "../../shared/src/editor/pane.js";
import { projectSlug } from "../../shared/src/projectname.js";
import { PRESETS, TYPES, preset, typeInfo } from "./types.js";
import { fullName, NAMES, project, syncNames, SYSTEM_ID, typeOf, VIEWS } from "./views.js";

const { config: base, STRINGS: BD_STRINGS } = BD;

export const STRINGS = {
  ...BD_STRINGS,
  viewGroup: "View", system: "System", architecture: "Architecture", block: "Block",
  systemTitle: "One block, with only the interfaces that cross to outside blocks (tag a block \"external\" to put it outside)",
  architectureTitle: "Every block and every interface",
  blockTitle: "The selected block and the blocks it joins to",
  names: "Interface names", full: "Full (from_to_type)", abbreviated: "Abbreviated (type only)",
  type: "Type", interface: "Interface", typePick: "Choose a type", preset: "Example list", presetPick: "Fill from an example",
  common: "Common properties", possible: "Possible properties", more: "Other properties",
  systemLocked: "Switch to the Architecture or Block view to add ports or edges.",
  none: "Nothing selected. Select a block or an interface to edit it.",
};

const ARROWS = [["end", "Arrow at end"], ["start", "Arrow at start"], ["both", "Arrows at both ends"], ["none", "No arrows"]];

export function createConfig() {
  const state = { view: "architecture", blockId: null, names: "full" };
  let live = null;   // the editor's latest button context: how a pane option asks for a redraw
  const view = (d) => project(d, state);
  const visible = (d) => { const v = view(d); return { block: v.blocks.map((b) => b.id).filter((id) => id !== SYSTEM_ID), edge: v.edges.map((e) => e.id) }; };
  const redraw = () => live?.select(live.selection);
  const setNames = (value) => { if (NAMES.includes(value) && value !== state.names) { state.names = value; redraw(); } };

  // ---- kinds: the Block Diagram's, looking at the view instead of the whole model ----
  const { block, edge } = base.kinds;
  const kinds = {
    block: {
      ...block,
      list: (d) => visible(d).block,
      hits: (d, p, c) => block.hits(view(d), p, c).filter((h) => h.id !== SYSTEM_ID),
      inBox: (d, box, c) => block.inBox(view(d), box, c).filter((id) => id !== SYSTEM_ID),
    },
    edge: {
      ...edge,
      list: (d) => visible(d).edge,
      hits: (d, p, c) => edge.hits(view(d), p, c),
      inBox: (d, box, c) => edge.inBox(view(d), box, c),
      // A label is dragged along the edge as drawn in this view; only its position is written back to the model.
      move(d, ids, delta, info) {
        const v = view(d), r = edge.move(v, ids, delta, info);
        if (r === v) return d;
        return ids.reduce((acc, id) => { const e = BD.edge(r, id); return e?.label ? BD.setEdgeLabel(acc, id, { t: e.label.t }) : acc; }, d);
      },
    },
  };

  // ---- modes: structure edits wait for a view that shows the real blocks ----
  const guarded = (m) => (m.down ? { ...m, down(ctx, p, e) { if (state.view === "system") { ctx.say(STRINGS.systemLocked); return true; } return m.down(ctx, p, e); } } : m);
  const modes = base.modes.map(guarded);

  // ---- buttons ----
  const setView = (c, next) => {
    Object.assign(state, next);
    const v = visible(c.doc), keep = { block: c.selection.block.filter((id) => v.block.includes(id)), edge: c.selection.edge.filter((id) => v.edge.includes(id)) };
    c.select(keep);
  };
  // SHELL1.9: the views and the names option are buttons of the Views pane in the rail (pane: "views"), pressed when current.
  const viewButton = (id, enabled, run) => ({ id, label: STRINGS[id], title: STRINGS[`${id}Title`], pane: "views", run, enabled: (c) => { live = c; return enabled(c); }, pressed: () => state.view === id });
  const namesButton = (id, value, label) => ({ id, label, title: STRINGS.names, pane: "views", run: () => setNames(value), pressed: () => state.names === value });
  const buttons = [
    ...base.buttons.map((b) => (b.enabled ? { ...b, enabled: (c) => { live = c; return b.enabled(c); } } : b)),
    viewButton("system", () => state.view !== "system", (c) => setView(c, { view: "system" })),
    viewButton("architecture", () => state.view !== "architecture", (c) => setView(c, { view: "architecture" })),
    viewButton("block", (c) => c.selection.block.length === 1 && !c.selection.edge.length && (state.view !== "block" || state.blockId !== c.selection.block[0]),
      (c) => setView(c, { view: "block", blockId: c.selection.block[0] })),
    namesButton("namesFull", "full", STRINGS.full),
    namesButton("namesType", "abbreviated", STRINGS.abbreviated),
  ];

  // ---- pane ----
  const edgeOne = (doc, selection) => (!selection.block.length && selection.edge.length === 1 ? BD.edge(doc, selection.edge[0]) : null);

  function pane(doc, selection) {
    const e = edgeOne(doc, selection);
    if (e) {
      const l = e.label ?? { t: 0.5 }, type = typeOf(e), info = typeInfo(type), have = e.props ?? {};
      const listed = new Set([...(info?.common ?? []), ...(info?.possible ?? [])].map((x) => x.name));
      const extra = Object.keys(have).filter((k) => !listed.has(k));
      const prop = (x) => field(esc(x.name), `prop:${esc(x.name)}`, "", esc(x.description ? `${x.name}: ${x.description}` : x.name));
      const types = [["", STRINGS.typePick, true], ...TYPES.map((t) => [t.code, `${t.name} (${t.code})`]), ...(type && !info ? [[type, type]] : [])];
      const presets = [["", STRINGS.presetPick], ...PRESETS.map((x) => [x.id, x.name])];
      const lists = (info ? group(STRINGS.common, info.common.map(prop).join("")) + (info.possible.length ? `<details><summary>${STRINGS.possible}</summary>${info.possible.map(prop).join("")}</details>` : "") : "")
        + (extra.length ? group(STRINGS.more, extra.map((k) => prop({ name: k })).join("")) : "");
      const values = { type, preset: "", arrows: e.arrows, t: String(Math.round(l.t * 100)) };
      for (const k of [...listed, ...extra]) values[`prop:${k}`] = have[k] ?? "";
      return {
        key: `iface:${e.id}:${type}:${extra.join("|")}`,
        html: `<h2 class="bd-side-title label-mono">${STRINGS.interface} ${esc(e.id)}</h2><p class="fe-hint" data-text="name"></p>${choice(STRINGS.type, "type", types)}${choice(STRINGS.preset, "preset", presets)}${lists}${choice("Arrows", "arrows", ARROWS)}${field("Name position along the edge (%)", "t", 'type="range" min="0" max="100" step="1"')}`,
        text: { name: e.label?.text ?? "" },
        values,
      };
    }
    const p = base.pane(doc, selection);
    if (!(selection.block.length === 1 && !selection.edge.length)) return { key: "none", html: `<p class="fe-hint">${esc(STRINGS.none)}</p>`, values: {} };
    return p;
  }

  function onField(doc, name, value, selection) {
    if (name === "names") { setNames(value); return doc; }   // kept for callers of the old pane field
    const e = edgeOne(doc, selection);
    if (e) {
      if (name === "preset") {
        const x = preset(value);
        if (!x) return doc;
        return BD.setEdgeLabel(BD.setEdgeProps(doc, e.id, x.values), e.id, { text: fullName(doc, e, x.type), mode: "text" });
      }
      if (name.startsWith("prop:")) return BD.setEdgeProps(doc, e.id, { ...e.props, [name.slice(5)]: String(value) });
      if (name === "type") { const type = String(value).trim(); return BD.setEdgeLabel(doc, e.id, { text: type ? fullName(doc, e, type) : "", mode: "text" }); }
      return name === "arrows" || (name === "t" && e.label) ? base.onField(doc, name, value, selection) : doc;
    }
    const next = base.onField(doc, name, value, selection);
    return name === "name" ? syncNames(next) : next;
  }

  return {
    ...base,
    format: { ...base.format, newDoc: () => BD.newDoc("Interface definition") },
    kinds,
    connect: {
      portAt: (d, p, c) => (state.view === "system" ? null : base.connect.portAt(view(d), p, c)),
      join: base.connect.join,
    },
    modes,
    buttons,
    shell: { ...base.shell, label: "Interface editor", panes: { views: "Views" }, count: (d) => `Interfaces ${d.edges.length}`,
      empty: { title: "Empty interface diagram", hint: "Choose a symbol in the Symbols pane, then click the canvas.", is: (d) => !d.blocks.length } },
    units: { ...base.units, fit: (d) => base.units.fit(view(d)) },
    click: (ctx, info) => { if (state.view !== "system") base.click(ctx, info); },
    draw: (d, opts) => base.draw(view(d), opts),
    texNeeded: (d) => BD.typesetNeeded(view(d)),
    pane,
    onField,
    fileStem: (d) => projectSlug(d.title),
    exportKind: "interfaces",
    outputLabel: (d) => `${projectSlug(d.title)}_interfaces`,
    exports: {
      ...base.exports,
      svg: (d, { cache }) => BD.diagramSvg(view(d), { typeset: cache }),
      projectFiles: (d, { cache }) => [
        { path: "diagram.json", role: "diagram", data: BD.serialize(d) },
        { path: `${projectSlug(d.title)}_interfaces.svg`, role: "derived", data: BD.diagramSvg(view(d), { typeset: cache }) },
      ],
    },
    state,   // for tests and for the tool that mounts it: the current view, the focused block, the names option
  };
}

export { NAMES, VIEWS };
