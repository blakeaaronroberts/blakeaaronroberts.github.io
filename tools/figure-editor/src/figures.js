// The parts of a design as SVG text, drawn from its circuit text and WaveDrom text with no page (M2.2): what the Workbench's
// artifacts() returns, for a host that has no Workbench mounted (Slides). DOM-free except `typesetAll`, which loads MathJax in a
// browser; a caller with its own typeset results passes `typesetAll` as a no-op.
//
//   const parts = await figureParts({ circuit, wavedrom, pack, frame, outputs, typeset, figureRoles })
//   await drawPart("kmap S", { ...same })   ->  { svg } or { cannot: { view, code, message } }

import { STEP, fill } from "./strings.js";
import { applyFrame, convertHandLevels, ensureFrameZero, exportSvg, framesOf, levelRoles, parseCircuit, portsOf, resolveLogic, shownTex, slideTiming, sweep, texNeeded, timingNames, typesetAll as loadTypeset, vectorOfFrame } from "../../schematic-editor/src/index.js";
import { arrowLabelSizeOf, labelsOf, lineWidthOf, parseEdge, signalNameSizeOf, textSizeOf, timingSvg } from "../../timing/src/index.js";
import { defaultSlide, slideOf, slideSvg } from "./slide.js";
import { kmapSvg, texNeededFor, truthTableSvg } from "../../shared/src/logic/figures.js";
import { nextStep } from "./domains.js";
import { kmap as kmapLayout } from "../../shared/src/logic/model/logic/kmap.mjs";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const markup = (nodes) => nodes.map((n) => `<${n.tag}${n.attrs.map(([k, v]) => ` ${k}="${esc(v)}"`).join("")}>${markup(n.children)}</${n.tag}>`).join("");
const DRAW = { levelTags: false, levelTagPt: 8, levelTagColour: false, netNames: true, scale: 1 };

/** A circuit file's text as the design the Workbench holds after opening it (a design object is returned as it is). */
export function designOf(circuit, pack) {
  return typeof circuit === "string" ? ensureFrameZero(resolveLogic(convertHandLevels(parseCircuit(circuit).doc, pack), pack)) : circuit;
}

/** The pack the export draws with: the design's own level colours over the pack's theme (light). */
export function exportPackOf(pack, doc) {
  const roles = levelRoles(doc.style?.levels, false);
  return Object.keys(roles).length ? pack.withTheme(roles) : pack;
}

/**
 * The truth table and the K-maps of a design at one frame, drawn now from the typeset cache (a name not typeset yet is plain
 * text; `tex` lists what to typeset first). Returns { frame, vector, row, truth, kmaps: [{ output, svg }], design, cannot, tex }.
 * `pack` simulates, `roles` colours (the export pack's theme roles).
 */
export function logicFigures({ doc, pack, roles, frame = -1, typeset, tableOutputs = null, kmapOutputs = null, mode = null }) {
  const { inputs, outputs: all } = portsOf(doc);
  const pick = (list) => (Array.isArray(list) ? all.filter((x) => list.includes(x)) : all);
  const tOut = pick(tableOutputs), kOut = pick(kmapOutputs);
  const at = frame >= 0 ? framesOf(doc)[frame] : null;
  const v = at ? vectorOfFrame(doc, pack, frame, inputs) : null, row = v?.row ?? null;
  const out = { frame, vector: v?.vector ?? null, row, truth: null, kmaps: [], design: null, cannot: [], hidden: [], tex: [] };
  const s = sweep(doc, pack, { inputs, outputs: all, mode });
  if (!s.rows) {
    // EMB1.6: in a domain, a circuit that stores state gets a next step (Combinational) or no truth-table part at all (Sequential).
    const state = mode && s.code === "not-combinational";
    if (state && mode === "sequential") { out.hidden = ["truth-table", "kmap"]; return out; }
    const message = state ? nextStep("no-truth-table", mode) : s.error;
    out.cannot.push({ view: "truth-table", code: s.code, message }, { view: "kmap", code: s.code, message });
    return out;
  }
  const tex = Object.fromEntries([...inputs, ...all].map((x) => [x, shownTex(doc, x, pack)]));
  out.design = { inputs, outputs: all, rows: s.rows, tex };
  const codes = inputs.length >= 2 && inputs.length <= 4 ? kmapLayout(inputs, "0".repeat(2 ** inputs.length)) : null;
  out.tex = texNeededFor({ names: Object.values(tex), codes: codes ? [...codes.rowCodes, ...codes.colCodes] : [] });
  const glyph = (t) => { const g = typeset.get(t); return g?.ok ? { markup: markup(g.nodes), width: g.width, height: g.height, depth: g.depth, left: g.left } : null; };
  if (tOut.length) out.truth = truthTableSvg({
    inputs: inputs.map((id) => ({ tex: tex[id] })), outputs: tOut.map((id) => ({ tex: tex[id] })),
    rows: s.rows.map((r) => [...inputs.map((id) => r.inputs[id]), ...tOut.map((id) => r.outputs[id])]), highlight: row, glyph, roles,
  });
  if (!codes) out.cannot.push({ view: "kmap", code: "too-many-inputs", message: `A K-map shows 2 to 4 inputs; this design has ${inputs.length}.` });
  else for (const id of kOut) {
    const table = s.rows.map((r) => (r.outputs[id] === "0" || r.outputs[id] === "1" ? r.outputs[id] : "-")).join("");
    out.kmaps.push({ output: id, svg: kmapSvg({ map: kmapLayout(inputs, table), varTex: (x) => tex[x], nameTex: tex[id], highlight: row, glyph, roles }) });
  }
  return out;
}

/**
 * Every part of the design at one frame, as artifacts() returns them: { frame, vector, row, circuit, timing, truthTable, kmaps,
 * design, cannot }. `circuit`: circuit text or a design; `wavedrom`: WaveDrom text, or null for no timing part (the Workbench
 * draws its own live diagram); `pk` the export pack (default: made from the design); `figureRoles` the --fig-* values for timing
 * (names without the prefix); `draw` the export options (labelPt, levelTags, levelTagPt, levelTagColour, netNames, scale).
 */
export async function figureParts({ circuit, wavedrom = null, pack, pk = null, frame = -1, outputs = null, typeset = new Map(), typesetAll = loadTypeset, figureRoles = {}, draw = {}, mode = null }) {
  const d = designOf(circuit, pack), ex = pk ?? exportPackOf(pack, d), roles = ex.theme.roles;
  const { inputs, outputs: all } = portsOf(d), chosen = outputs ?? all;
  const at = frame >= 0 ? framesOf(d)[frame] : null;
  const v = at ? vectorOfFrame(d, pack, frame, inputs) : null;
  const result = { frame, vector: v?.vector ?? null, row: v?.row ?? null, circuit: null, timing: null, truthTable: null, kmaps: [], cannot: [] };
  const o = { ...DRAW, ...draw };
  const drawn = at ? applyFrame(d, at) : d;
  await typesetAll(texNeeded(drawn, ex, { levelTags: o.levelTags }), typeset);
  result.circuit = exportSvg(drawn, ex, { typeset, labelPt: o.labelPt ?? undefined, levelTags: o.levelTags, levelTagPt: o.levelTagPt ?? undefined, levelTagColour: o.levelTagColour, netNames: o.netNames, scale: o.scale, preserveLevels: true, includeBackdrop: false });
  if (wavedrom != null) {
    const names = labelsOf(wavedrom), texOf = new Map(names.map((n) => [n, shownTex(d, n, ex)]));
    await typesetAll([...new Set(texOf.values())], typeset);
    const typesets = new Map(names.map((n) => [n, typeset.get(texOf.get(n)) ?? { ok: false }]));
    result.timing = timingSvg({ source: wavedrom, roles: figureRoles, typesets, circuit: typeof circuit === "string" ? circuit : null, step: frame > 0 ? frame - 1 : -1 });
  }
  const opts = { doc: d, pack, roles, frame, typeset, tableOutputs: outputs, kmapOutputs: outputs, mode };
  await typesetAll(logicFigures(opts).tex, typeset);
  const lf = logicFigures(opts);
  return Object.assign(result, { truthTable: lf.truth, kmaps: lf.kmaps, design: lf.design && { ...lf.design, outputs: chosen }, cannot: lf.cannot, hidden: lf.hidden });
}

/**
 * SP2: the design's slide as SVG (cm), as the Workbench's Slide section draws it: the slide saved in the circuit (or the default),
 * regions at frame `frame` (-1: the circuit as it is), the timing region from `wavedrom` text (empty if none), truth table and
 * K-maps from the slide's own output choices. Same options as figureParts. Throws on unreadable WaveDrom text.
 */
export async function slidePart({ circuit, wavedrom = null, pack, pk = null, frame = -1, typeset = new Map(), typesetAll = loadTypeset, figureRoles = {}, draw = {}, mode = null }) {
  const d = designOf(circuit, pack), ex = pk ?? exportPackOf(pack, d), s = slideOf(d) ?? defaultSlide(), o = { ...DRAW, ...draw };
  const frames = framesOf(d), at = frame >= 0 ? frames[frame] : null;
  const docs = [d, ...frames.map((f) => applyFrame(d, f))];
  const source = wavedrom == null ? null : JSON.parse(wavedrom);
  const texOf = (n) => { try { return shownTex(d, n, ex); } catch { return null; } };
  await typesetAll([...new Set([...docs.flatMap((x) => texNeeded(x, ex, { levelTags: o.levelTags })), ...(source ? timingNames(source, parseEdge).map(texOf).filter(Boolean) : [])])], typeset);
  const timing = source && slideTiming({ source, pk: ex, sizes: { parseEdge, textSizeOf, signalNameSizeOf, arrowLabelSizeOf, lineWidthOf }, typesetOf: (n) => { const t = texOf(n); return t ? typeset.get(t) : undefined; }, step: frame });
  let logic = null;
  if (s.regions.some((r) => r.kind === "truth" || r.kind === "kmap")) {
    const opts = { doc: d, pack, roles: ex.theme.roles, frame, typeset, tableOutputs: s.tableOutputs, kmapOutputs: s.kmapOutputs, mode };
    await typesetAll(logicFigures(opts).tex, typeset);
    logic = logicFigures(opts);
  }
  return slideSvg(d, ex, s, { typeset, labelPt: o.labelPt ?? undefined, levelTags: o.levelTags, levelTagPt: o.levelTagPt ?? undefined, levelTagColour: o.levelTagColour, netNames: o.netNames, scale: o.scale, preserveLevels: true, frame: at ? frame : null, includeBackdrop: false, timing, logic });
}

/** One part as SVG: "circuit", "timing", "truth", "slide", or "kmap <output>". { svg }, or { cannot } when the design cannot have it. */
export async function drawPart(part, options) {
  const [kind, output] = String(part).split(/\s+/);
  if (kind === "slide") return { svg: await slidePart(options) };
  const all = await figureParts({ ...options, outputs: kind === "kmap" && output ? [output] : options.outputs ?? null });
  const view = { circuit: "circuit", timing: "timing", truth: "truth-table", kmap: "kmap" }[kind];
  if (!view) throw new Error(`no part "${part}"`);
  const svg = kind === "kmap" ? all.kmaps.find((k) => k.output === output)?.svg : kind === "truth" ? all.truthTable : all[kind];
  if (svg) return { svg };
  const mode = options.mode ?? null, key = kind === "truth" ? "no-part:truth" : `no-part:${kind}`;
  const said = mode ? (all.hidden?.includes(view) ? nextStep("hidden-part", mode) : nextStep(key, mode)) : null;   // EMB1.6: a next step, not "has no"
  const cannot = all.cannot.find((c) => c.view === view) ?? { view, code: kind === "timing" ? "no-wavedrom" : "no-part", message: kind === "timing" ? STEP.noWavedrom : said ?? fill(STEP.designHasNo, { part }) };
  return { cannot };
}
