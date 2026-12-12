// EMB1.3: the Workbench's domains (Digital, Analog, System) as pure data and functions (no DOM, so Deno tests cover it).
// A domain shows only the tools that apply to it; the full Workbench (no domain) stays the main tool. The shell (index.js)
// filters its tabs and the parts it lends with these, and the Workbench page reads ?domain= and ?mode=.
//
//   DOMAINS                         the three domains: tabs, modes, first view; Analog is a stub for now
//   tabsFor(domain, mode)           the tab keys to show, in order; every tab for no or an unknown domain
//   resolve(domain, mode)           { domain, mode } for a usable domain, or null (full Workbench); a bad mode takes the default
//   fromSearch(search)              resolve(...) from a query string (?domain=&mode=)
//   modeFor(circuitVerdict)         the mode a circuit's analysis points to, or null when it does not decide
//   viewFor(domain)                 the tab a domain opens on
//   partsToDrop(domain, mode)       the parts (index.js `parts`) the domain does not use
//   storageFor(domain, embedded)    the saved-work prefix: "embed/figure-editor/<domain>/" in an embed, else "figure-editor/"
//   clampView(domain, mode, view)   the tab to open: the one asked for if the mode shows it, else the domain's first (EMB1.5)
//   modeOptions(domain)             the mode selector's choices [{ key, label, disabled, note }]; Multi-module is listed, disabled
//   switchOffer(mode, verdict)      "sequential" when a Combinational circuit's analysis says it stores state, else null
//   moduleStorage(prefix, tab)      the storage prefix of Block, Interface (shared) and FSM under a host prefix (SHELL1.11)
//   modeKey, loadMode, saveMode     the chosen mode, kept beside the circuit under the same storage prefix
//   isStub(domain), STUB_TEXT        a domain that is only a placeholder (Analog) and the sentence its page shows (EMB1.8)
//   embedUrl(page, domain, mode)     the address of this page as an embed, carrying embed, domain and mode (EMB1.9)
//   embedSnippet(page, domain, mode) the iframe text to paste into Canvas
//   nextStep(kind, mode)            what to say instead of "has no ...": a next-step prompt, or null to hide the part

import { SECTIONS } from "./tabs.js";

/** Multi-module is not offered (decision D6): no mode of that name exists. */
export const DOMAINS = {
  digital: { name: "Digital Workbench", tabs: ["figure", "timing", "sim", "function", "machine", "fsm", "sv", "slide"], modes: ["combinational", "sequential"], defaultMode: "combinational", view: "figure" },
  analog: { name: "Analog Workbench", tabs: [], modes: [], stub: true },   // later, with the SPICE simulator
  system: { name: "System Workbench", tabs: ["blocks", "interface", "slide"], modes: [], view: "blocks" },   // SHELL1.11: Block and Interface share one document; ER and documentation tools join as they ship
};

/** Short forms the plan's URLs use. */
const MODE_ALIASES = { comb: "combinational", seq: "sequential" };

const ALL = SECTIONS.map(([k]) => k);
const known = (domain) => typeof domain === "string" && Object.hasOwn(DOMAINS, domain) ? DOMAINS[domain] : null;

/** The domain and mode to mount, or null for the full Workbench (no domain, an unknown one, or a stub such as Analog). */
export function resolve(domain, mode) {
  const d = known(domain);
  if (!d || d.stub) return null;
  const asked = MODE_ALIASES[mode] ?? mode;
  return { domain, mode: d.modes.includes(asked) ? asked : d.modes.length ? d.defaultMode : null };
}

/** The tabs to show: Sequential puts State machine straight after the Schematic; Combinational has none. */
export function tabsFor(domain, mode) {
  const r = resolve(domain, mode);
  if (!r) return known(domain) ? [...DOMAINS[domain].tabs] : [...ALL];
  const tabs = DOMAINS[r.domain].tabs.filter((k) => !(r.mode === "combinational" && (k === "machine" || k === "fsm")));
  if (r.mode === "sequential") return ["figure", "machine", "fsm", ...tabs.filter((k) => !["figure", "machine", "fsm"].includes(k))];
  return tabs;
}

/** From an analysis verdict ({ combinational, sequential, undecided }): the mode it points to, or null. */
export function modeFor(verdict) {
  if (!verdict || typeof verdict !== "object" || verdict.undecided) return null;
  if (verdict.sequential === true) return "sequential";
  if (verdict.combinational === true) return "combinational";
  return null;
}

/** The first tab of a domain; Schematic when there is none. */
export const viewFor = (domain) => known(domain)?.view ?? "figure";

/** The parts a domain leaves out. The Schematic, Timing and Slide stay loaded: the editor always lists them (app.js workspaceViews). */
export function partsToDrop(domain, mode) {
  const r = resolve(domain, mode);
  if (!r) return [];
  const keep = tabsFor(r.domain, r.mode);
  return [["sim", "sim"], ["func", "function"], ["machine", "machine"], ["sv", "sv"], ["blocks", "blocks"], ["interface", "interface"], ["fsm", "fsm"]].filter(([, tab]) => !keep.includes(tab)).map(([part]) => part);
}

/** Saved work: a domain embed has its own circuit, so it never shares one with another domain or the full Workbench. */
export function storageFor(domain, embedded) {
  const r = resolve(domain);
  return embedded ? (r ? `embed/figure-editor/${r.domain}/` : "embed/figure-editor/") : "figure-editor/";
}

/**
 * SHELL1.11: where each module keeps its work under the host's storage prefix (an embed's prefix is per domain, see storageFor).
 * Block and Interface are two views of one document, so they share one key; the FSM has its own.
 */
export const MODULE_STORAGE = { blocks: "block-diagram/", interface: "block-diagram/", fsm: "fsm-editor/" };
export const moduleStorage = (prefix, tab) => (MODULE_STORAGE[tab] ? `${prefix}${MODULE_STORAGE[tab]}` : null);

/** The domain and mode asked for in a query string, as resolve gives them. */
export function fromSearch(search) {
  const q = new URLSearchParams(search);
  return resolve(q.get("domain"), q.get("mode"));
}

/** EMB1.5: the mode selector's choices. Multi-module is not built (decision D6): shown disabled, labelled "later". */
export function modeOptions(domain) {
  const d = known(domain);
  if (!d || d.stub || !d.modes.length) return [];
  return [
    ...d.modes.map((key) => ({ key, label: MODE_LABELS[key], disabled: false, note: "" })),
    { key: "multimodule", label: MODE_LABELS.multimodule, disabled: true, note: "later" },
  ];
}
const MODE_LABELS = { combinational: "Combinational", sequential: "Sequential", multimodule: "Multi-module" };

/** The tab to open: `view` if the mode shows it, else the domain's first tab. ?view= cannot open a hidden tab. */
export function clampView(domain, mode, view) {
  const r = resolve(domain, mode);
  if (!r) return view;
  const keys = tabsFor(r.domain, r.mode);
  return keys.includes(view) ? view : keys.includes(viewFor(r.domain)) ? viewFor(r.domain) : keys[0] ?? viewFor(r.domain);
}

/** From the mode and an analysis verdict: "sequential" when the circuit stores state in Combinational mode, else null. */
export const switchOffer = (mode, verdict) => (mode === "combinational" && modeFor(verdict) === "sequential" ? "sequential" : null);

/** Where the chosen mode is kept: beside the circuit, under the same storage prefix (embed/figure-editor/<domain>/). */
export const modeKey = (domain, embedded) => `${storageFor(domain, embedded)}mode`;
/** The saved mode of a domain, or undefined (nothing saved, storage blocked, or a mode that does not exist). */
export function loadMode(storage, domain, embedded) {
  try { const m = storage?.getItem(modeKey(domain, embedded)); return known(domain)?.modes.includes(m) ? m : undefined; } catch { return undefined; }
}
/** Keep the mode; false when storage refuses (the mode then lasts for the visit only). */
export function saveMode(storage, domain, embedded, mode) {
  try { storage.setItem(modeKey(domain, embedded), mode); return true; } catch { return false; }
}

/**
 * What to show where the analysis used to say what was missing. A string is a prompt with a next step; null means hide the part.
 * kinds: "no-function" (nothing to tabulate yet), "stores-state" (the circuit is sequential), "no-machine-functions" (no
 * state machine yet), "no-truth-table" (a figure part that a stateful circuit cannot have), "no-part:<circuit|truth|kmap>", "hidden-part" (a part the mode leaves out).
 * Never says "has no"; the mode decides who sees it.
 */
export function nextStep(kind, mode) {
  switch (kind) {
    case "no-function": return "Add an input and an output in the Schematic, or write a function here.";
    case "stores-state": return mode === "combinational" ? "This circuit stores state. Switch to Sequential to see its state and outputs." : mode === "sequential" ? "This circuit stores state. See State machine for its next-state and output functions." : null;
    case "no-machine-functions": return "Add a flip-flop in the Schematic to start a state machine.";
    case "no-truth-table": return mode === "combinational" ? "This circuit stores state. Switch to Sequential to draw its state table." : null;
    case "hidden-part": return mode === "sequential" ? "This part is drawn in Combinational mode only." : null;
    case "no-part:circuit": return "Add a component in the Schematic to draw the circuit.";
    case "no-part:truth": return "Add an input and an output in the Schematic to draw the truth table.";
    case "no-part:kmap": return "Choose one of the design's outputs to draw its K-map.";
    default: return null;
  }
}

/** A query string with ?view= clamped to the tabs the mode shows (the editor reads ?view= itself, so it is fixed before mounting). */
export function clampSearch(search, domain, mode) {
  const q = new URLSearchParams(search);
  if (!q.has("view") || !resolve(domain, mode)) return String(search ?? "");
  const view = clampView(domain, mode, q.get("view"));
  if (view === q.get("view")) return String(search);
  q.set("view", view);
  return `?${q}`;
}

/** EMB1.8: Analog is a stub; its page says what is coming. */
export const isStub = (domain) => known(domain)?.stub === true;
export const STUB_TEXT = "Coming with SPICE simulation.";

/** EMB1.9: this page as an embed. Only embed, domain and mode are carried; mode uses the short forms (comb, seq). */
export function embedUrl(page, domain, mode) {
  const u = new URL(page);
  u.search = ""; u.hash = "";
  const r = resolve(domain, mode);
  const q = new URLSearchParams();
  if (r) { q.set("domain", r.domain); if (r.mode) q.set("mode", r.mode === "sequential" ? "seq" : "comb"); }
  else if (isStub(domain)) q.set("domain", domain);
  q.set("embed", "");
  u.search = q.toString().replace(/embed=$/, "embed");
  return u.href;
}

/** EMB1.9: the iframe for Canvas (plan section 4): no script, fixed height. */
export function embedSnippet(page, domain, mode) {
  const r = resolve(domain, mode) ?? (isStub(domain) ? { domain, mode: null } : null);
  const name = r ? `${DOMAINS[r.domain].name}${r.mode ? `, ${r.mode}` : ""}` : "Workbench";
  const src = embedUrl(page, domain, mode).replaceAll("&", "&amp;");
  return `<iframe src="${src}"\n        title="${name}" width="100%" height="800"\n        style="border:1px solid #888" loading="lazy" allowfullscreen></iframe>`;
}
