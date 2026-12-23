// Symbol pack loading. No DOM: `read(path)` is fetch in the browser, a file read in tests.
// The editor draws only what the pack holds: the element SVGs, their pin JSON, and
// theme.json's roles and sizes (proposal sections 5 and 10.1).

import { MODULE_CM, STEPS_PER_MODULE } from "./geometry.js";
import { attr, parseXml, writeXml } from "../xml.js";
import { BLOCK, blockDef } from "./block.js";
import { uprightSymbol } from "./upright.js";
import { addBuffer } from "./buffer.js";

/** The four logic levels a wire can be drawn at, and the theme role that colours each. */
export const LEVELS = [
  { value: "0", role: "low", name: "low" },
  { value: "1", role: "high", name: "high" },
  { value: "X", role: "unknown", name: "unknown" },
  { value: "Z", role: "floating", name: "floating" },
];

const HEX = /^#[0-9A-Fa-f]{6}$/;

/** What the pack's theme must say, because the editor carries no drawing constants of its own. */
function checkTheme(theme) {
  if (theme.geometry?.grid_steps_per_module !== STEPS_PER_MODULE || theme.geometry?.module_cm !== MODULE_CM) {
    throw new Error("theme.json geometry does not match the editor's grid (2 steps per 0.5 cm module)");
  }
  const f = theme.line?.straight_joint_frac;
  if (!(typeof f === "number" && f > 0 && f <= 1)) {
    throw new Error("theme.json has no line.straight_joint_frac (the straight-joint size). Copy symbol pack 0.2 or later.");
  }
  for (const k of ["width_cm", "width_pt", "width_module"]) {
    if (!(theme.line?.[k] > 0)) throw new Error(`theme.json has no line.${k}`);
  }
  if (!(theme.geometry?.label_gap_cm >= 0)) throw new Error("theme.json has no geometry.label_gap_cm");
}

/**
 * BUG45: the pack is ~hundreds of small files. Fetching them all at once made a browser or dev server drop one now and then
 * (about one load in three, always a different file), failing the whole load. Reads now go through a small pool (8 at a
 * time) and each is tried up to three times before the load fails.
 */
export function steadyReader(read, { pool = 8, tries = 3, wait = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  let active = 0; const queue = [];
  const next = () => { while (active < pool && queue.length) { active++; queue.shift()(); } };
  const once = async (path) => {
    let last;
    for (let i = 0; i < tries; i++) {
      try { return await read(path); } catch (e) { last = e; if (i < tries - 1) await wait(120 * (i + 1)); }
    }
    throw last;
  };
  return (path) => new Promise((res, rej) => {
    queue.push(() => once(path).then(res, rej).finally(() => { active--; next(); }));
    next();
  });
}

/**
 * PERF2: the symbol SVGs as a Map that parses each one on its first get (the text is kept from load). A mirrored copy of a
 * mux-like symbol is derived on its first get too. `parsed` counts the parses, for the tests.
 */
class LazySvgs extends Map {
  constructor(text, mirrorable) { super(); this.text = text; this.mirrorable = mirrorable; this.parsed = 0; }
  has(k) { return super.has(k) || this.text.has(k) || this.#isMirror(k); }
  get(k) {
    if (!super.has(k) && this.text.has(k)) { this.parsed++; super.set(k, parseXml(this.text.get(k))); }
    if (!super.has(k) && this.#isMirror(k)) super.set(k, unmirrorText(this.get(k.slice(0, -MIRRORED.length))));
    return super.get(k);
  }
  // PERF3: a mirror exists only once its source has landed (a mux may still be in an idle chunk)
  #isMirror(k) { return k.endsWith(MIRRORED) && this.mirrorable.has(k.slice(0, -MIRRORED.length)) && this.text.has(k.slice(0, -MIRRORED.length)); }
  keys() { return new Set([...this.text.keys(), ...[...this.mirrorable].map((s) => s + MIRRORED), ...super.keys()]).values(); }
}

/** PERF3: the idle scheduler: requestIdleCallback when the host has it, else a timer. */
const scheduleIdle = (cb) => (globalThis.requestIdleCallback ? globalThis.requestIdleCallback(() => cb()) : setTimeout(() => cb(), 0));

/** PERF3: the types the hot set always carries: not_gate (the buffer derives from it) and the muxes (their mirrors derive from them). */
const HOT_TYPES = new Set(["not_gate", "mux", "demux", "mux2"]);
const isHot = (e) => isDefault(e) && ((e.status === "approved" && !e.superseded_by) || HOT_TYPES.has(e.type));

/** PERF3: runs `load` over `items` in chunks, one chunk per idle callback; resolves when all have landed. */
function runChunks(items, load, idle, chunk) {
  return new Promise((resolve, reject) => {
    let i = 0;
    const step = () => {
      if (i >= items.length) return resolve();
      const batch = items.slice(i, i + chunk);
      i += chunk;
      idle(() => Promise.all(batch.map(load)).then(step, reject));
    };
    step();
  });
}

/**
 * Loads the symbol pack. Default (`hot` false): every element is read before the promise resolves, as before.
 * `hot: true` (PERF3): resolves once the hot set is read; the rest arrive in idle chunks of `chunk` elements, and
 * `pack.complete()` resolves when they have all landed. Drafts and superseded entries are read only with `drafts: true`
 * (default: on for the full load, off for the hot one). `idle` schedules each chunk (tests pass their own).
 */
export async function loadPack(rawRead, { hot = false, drafts = !hot, idle = scheduleIdle, chunk = 8 } = {}) {
  const read = steadyReader(rawRead);
  const index = JSON.parse(await read("index.json"));
  if (!/^symbols\/0\./.test(index.pack)) throw new Error(`symbol pack ${index.pack}: this editor reads symbols/0.x`);
  const defs = new Map(), svgText = new Map();
  const wanted = (e) => drafts || (e.status === "approved" && !e.superseded_by);
  const load = async (e) => {
    const [json, svg] = await Promise.all([read(e.json), read(e.svg)]);
    const stem = e.json.replace(/\.json$/, "");   // pack 0.3: a file per variant (and_gate, and_gate--n3, ...); the default has the type's own name
    defs.set(stem, JSON.parse(json));
    svgText.set(stem, svg);
  };
  const els = index.elements.filter(wanted);
  const first = index.elements.filter((e) => (hot ? isHot(e) : wanted(e)));
  const rest = hot ? els.filter((e) => !isHot(e)) : [];
  // PERF2: the theme is read beside the element files, not before them
  const themeP = read(index.theme).then((t) => JSON.parse(t));
  const [theme] = await Promise.all([themeP, Promise.all(first.map(load))]);
  checkTheme(theme);
  const mirrorable = new Set(index.elements.filter((e) => MIRROR_WITH_TEXT.has(e.type)).map((e) => e.json.replace(/\.json$/, "")));
  const svgs = new LazySvgs(svgText, mirrorable);
  addBuffer({ index, defs, svgs, svgText }, writeXml);   // BUF1: a buffer derived from not_gate (parses not_gate once, at load)
  const done = runChunks(rest, load, idle, chunk);
  return makePack({
    index, theme, defs, svgs, svgText, baseTheme: theme, remap: new Map(), complete: () => done,
    loaded: (stem) => defs.has(stem) && svgText.has(stem),
  });
}

const isDefault = (e) => !e.variant || Object.keys(e.variant).length === 0;
const optionKey = (entries) => entries.map(([k, v]) => `${k}=${v}`).sort().join("&");

/**
 * The index's variants per type, keyed by their options. The index, not the file name, is read: it covers both stem
 * forms (and_gate--n3; from format 0.2 d_flipflop--edge-falling) and the draft options a default's JSON does not list.
 */
function variantTable(index) {
  const table = new Map();
  for (const e of index.elements) {
    if (!table.has(e.type)) table.set(e.type, { stems: new Map(), options: new Set() });
    const t = table.get(e.type), options = Object.entries(e.variant ?? {});
    t.stems.set(optionKey(options), e.json.replace(/\.json$/, ""));
    for (const o of options) t.options.add(optionKey([o]));
  }
  return table;
}

function makePack(p) {
  const variants = variantTable(p.index);
  const status = new Map(p.index.elements.map((e) => [e.json.replace(/\.json$/, ""), e.status]));
  /** The pack's file for exactly these options, or undefined if it has none. */
  const fileFor = (el) => {
    const t = variants.get(el.type);
    if (!t) return undefined;
    const listed = p.defs.get(el.type)?.parameters ?? [];
    // a listed option counts unless it is at its default; any other only if some variant of the type has that value
    const set = Object.entries(el.params ?? {}).filter(([k, v]) => {
      const q = listed.find((x) => x.name === k);
      return q ? v !== q.default : t.options.has(optionKey([[k, v]]));
    });
    return t.stems.get(optionKey(set));
  };
  /** The file stem of a placed element; the type's own name if the pack has no file for its options. */
  const stemOf = (el) => fileFor(el) ?? el.type;
  /**
   * May these options be placed? The pack must have their file (not every combination has one), and it must be approved
   * or already drawn by the open figure (`used`, its elements); a type the figure uses also offers its default.
   */
  const offers = (type, params, used = []) => {
    const stem = fileFor({ type, params });
    if (stem === undefined) return false;
    return status.get(stem) === "approved" || used.some((el) => el.type === type && (stem === type || fileFor(el) === stem));
  };
  return {
    ...p,
    /** The element families in pack order: one per type (its default variant), the ones a newer type replaces left out; approved only unless drafts are asked for. */
    types: (drafts = false) => p.index.elements.filter((e) => isDefault(e) && !e.superseded_by && (drafts || e.status === "approved")).map((e) => e.type),
    /** Every type with a default variant, replaced ones included (an old figure may use them). */
    allTypes: () => p.index.elements.filter(isDefault).map((e) => e.type),
    /** The status of a type's default variant: "approved" or "draft". */
    statusOf: (type) => p.index.elements.find((e) => isDefault(e) && e.type === type)?.status ?? "approved",
    /**
     * The choices a family offers: [{name, default, values}] (none for most elements). A value is offered if its file is
     * approved or an element of the open figure (`used`) has it; an option left with only its default is not listed.
     */
    parametersOf: (type, used = []) => (p.defs.get(type)?.parameters ?? []).map(({ name, default: d, values }) => ({
      name, default: d,
      values: values.filter((v) => v === d || offers(type, { [name]: v }) || used.some((el) => el.type === type && el.params?.[name] === v)),
    })).filter((q) => q.values.length > 1),
    offers,
    stemOf,
    /**
     * The symbol a placed element is drawn with: its file's; a mux mirrored on its own, the copy with readable digits; or,
     * when it is turned or mirrored and the symbol has letters or digits (SE3), a derived copy whose text stays upright.
     */
    drawStem: (el) => {
      const stem = stemOf(el), rotation = el.rotation ?? 0, mirror = !!el.mirror;
      // PERF2: a missing symbol is drawn as a bare stem; say so, so a blank is never silent
      if (!p.svgs.has(stem)) { console.error(`symbol pack: no SVG for "${stem}" (drawn as a bare stem)`); return stem; }
      if (!rotation && !mirror) return stem;
      if (!rotation && MIRROR_WITH_TEXT.has(el.type)) return stem + MIRRORED;
      const key = `${stem}--turn${rotation}${mirror ? "m" : ""}`;
      if (p.svgs.has(key)) return key;
      const plain = noText.get(p.svgs) ?? noText.set(p.svgs, new Set()).get(p.svgs);
      if (plain.has(stem)) return stem;
      const out = p.svgs.get(stem) && uprightSymbol(p.svgs.get(stem), rotation, mirror);
      if (!out) { if (p.svgs.get(stem)) plain.add(stem); return stem; }
      p.svgs.set(key, out);
      return key;
    },
    /** Every file stem in the pack, variants included. */
    stems: () => [...p.defs.keys()],
    def: (type) => p.defs.get(type),
    /** The definition of a placed element: the pack's (its variant, if its params ask for one), or for the built-in block the one its params make (null if they are invalid). */
    defFor: (el) => (el.type === BLOCK ? blockDef(el.params) : p.defs.get(stemOf(el))),
    /** Only elements whose pack JSON says "mirrorable": true can be mirrored (proposal 10.3). The built-in block always can. */
    mirrorable: (type) => type === BLOCK || MIRROR_WITH_TEXT.has(type) || p.defs.get(type)?.mirrorable === true,
    /** A theme role's colour, or null if the theme has no such role. */
    role: (name) => p.theme.roles?.[name] ?? null,
    /** The colour of a wire level ("0", "1", "X", "Z"), or null if the theme lacks its role (the level is then unavailable). */
    levelColour: (level) => {
      const l = LEVELS.find((x) => x.value === level);
      return l ? (p.theme.roles?.[l.role] ?? null) : null;
    },
    /** Colours baked into a pack SVG, mapped to the active theme (identity unless a private theme is loaded). */
    recolour: (hex) => p.remap.get(hex.toUpperCase()) ?? hex,
    /** Same pack drawn with a private theme's roles. Returns a new pack; the loaded pack is untouched. */
    withTheme: (roles) => withTheme(p, roles),
    isPrivate: p.theme !== p.baseTheme,
  };
}

/**
 * A private theme: a JSON file shaped like the pack's theme.json, of which only `roles` is read
 * (every value a #RRGGBB colour; roles left out keep the pack's colour). It lives in the browser only.
 */
export function parsePrivateTheme(text) {
  let raw;
  try { raw = JSON.parse(text); } catch (e) { throw new Error(`not JSON: ${e.message}`); }
  const roles = raw?.roles;
  if (!roles || typeof roles !== "object" || Array.isArray(roles)) throw new Error('the file needs a "roles" object, like the pack\'s theme.json');
  const out = {};
  for (const [k, v] of Object.entries(roles)) {
    if (!/^[a-z][a-z0-9_]*$/.test(k)) throw new Error(`role name "${k}" is not a lowercase name`);
    if (typeof v !== "string" || !HEX.test(v)) throw new Error(`role "${k}": ${JSON.stringify(v)} is not a #RRGGBB colour`);
    out[k] = v.toUpperCase();
  }
  if (!Object.keys(out).length) throw new Error('"roles" is empty');
  return out;
}

function withTheme(p, roles) {
  const base = p.baseTheme.roles;
  const merged = { ...base };
  for (const [k, v] of Object.entries(roles)) merged[k] = v;
  // Pack SVGs carry the base theme's colours baked in. Map each baked colour to the role that owns it
  // (the first role in this order when several share a colour), then to that role's new colour.
  const order = ["ink", "background", "low", "high", "flow", "accent", "highlight", ...Object.keys(base)];
  const remap = new Map();
  for (const role of order) {
    const was = base[role]?.toUpperCase();
    if (was && !remap.has(was) && merged[role]) remap.set(was, merged[role].toUpperCase());
  }
  return makePack({ ...p, theme: { ...p.baseTheme, roles: merged }, remap });
}

/**
 * Multiplexers may be mirrored although the pack does not mark them (Blake, 2026-11-30): a mirrored one is drawn from
 * a copy of its symbol whose digits are flipped back in place, so they read normally.
 */
const MIRROR_WITH_TEXT = new Set(["mux", "demux", "mux2"]);
const MIRRORED = "--mirrored";
const noText = new WeakMap();   // per symbol table: the stems with no letters or digits to keep upright
const GLYPH_CENTRE = 2.43;   // half a digit's width, in the SVG's own glyph units

/** A symbol tree with every run of glyphs mirrored about its own centre. */
export function unmirrorText(node) {
  if (node.tag === "defs") return node;
  const xs = (node.children ?? []).filter((c) => c.tag === "use").map((c) => +(attr(c, "x") ?? 0));
  const attrs = xs.length
    ? [...node.attrs, ["transform", `translate(${Math.min(...xs) + Math.max(...xs) + 2 * GLYPH_CENTRE} 0) scale(-1 1)`]]
    : node.attrs;
  return { ...node, attrs, children: (node.children ?? []).map(unmirrorText) };
}

/** The pack's own SVG root children (defs, body, leads) for a type. */
export function symbolParts(pack, type) {
  const root = pack.svgs.get(type);
  return {
    viewBox: attr(root, "viewBox"),
    children: root.children,
  };
}

/** A `pack` mount option as a loaded pack: a loadPack result as is, a read function, or the URL of the pack folder. Null for none (SHELL1.10). */
export async function readPackOption(option) {
  if (!option) return null;
  if (typeof option === "object" && option.theme) return option;
  if (typeof option === "function") return loadPack(option);
  const base = new URL(String(option).replace(/\/?$/, "/"), globalThis.document?.baseURI ?? import.meta.url);
  return loadPack(async (name) => { const r = await fetch(new URL(name, base)); if (!r.ok) throw new Error(`symbol pack: ${name} not found (${r.status})`); return r.text(); });
}
