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
//   PLACEHOLDERS, kindOf(tab)        the tabs that are placeholders (WB3.1): { key: { name, text } }; "real" or "placeholder"
//   placeholderFor(key)              { key, name, text } for a placeholder tab, else null (WB3.2)
//   circuitDomains, switchOptions    the Circuits/Systems switch and the Digital/Analog sub-selector (WB3.7)
//   chooseDomain(search, storage)    the domain a page opens: ?domain=, else by ?view=, else the remembered one, else Digital (WB3.5, WB3.6)
//   loadDomain, saveDomain           the remembered domain (non-embed); inheritKeys copies old keys to a domain's own (WB3.6)
//   domainForProject(parts)          the domain an opened project's contents point to, or null (WB3.8)
//   embedUrl(page, domain, mode)     the address of this page as an embed, carrying embed, domain and mode (EMB1.9)
//   embedSnippet(page, domain, mode) the iframe text to paste into Canvas
//   nextStep(kind, mode)            what to say instead of "has no ...": a next-step prompt, or null to hide the part

import { SECTIONS } from "./tabs.js";

/**
 * WB3.1: the tabs that mount no tool yet. Data, not code: when a tool ships its entry goes and the tab is real.
 * Analog's Schematic uses the digital symbol pack until analog symbols exist (D3).
 */
export const PLACEHOLDERS = {
  spice: { name: "SPICE", text: "SPICE simulation is not built yet." },
  waveforms: { name: "Waveforms", text: "Waveform viewing comes with SPICE." },
  document: { name: "Document", text: "Document tools are not built yet." },
};
export const kindOf = (tab) => (Object.hasOwn(PLACEHOLDERS, tab) ? "placeholder" : "real");
export const placeholderFor = (key) => (Object.hasOwn(PLACEHOLDERS, key) ? { key, ...PLACEHOLDERS[key] } : null);

/** Multi-module is not offered (decision D6): no mode of that name exists. */
export const DOMAINS = {
  digital: { name: "Digital Workbench", tabs: ["figure", "timing", "sim", "function", "truth", "kmap", "solver", "numbers", "machine", "fsm", "sv", "slide"], modes: ["combinational", "sequential"], defaultMode: "combinational", view: "figure" },
  analog: { name: "Analog Workbench", tabs: ["figure", "spice", "waveforms", "slide"], modes: [], view: "figure" },   // WB3.3: the Schematic is real (digital symbol pack, D3); SPICE and Waveforms wait for the simulator
  system: { name: "System Workbench", tabs: ["requirements", "blocks", "interface", "document", "slide"], modes: [], view: "blocks" },   // WB3.4: Block and Interface share one document; Document is a placeholder
};

/** Short forms the plan's URLs use. */
const MODE_ALIASES = { comb: "combinational", seq: "sequential" };

/** The full list of real tabs: what a caller with no domain gets (placeholders belong to a domain). */
const ALL = SECTIONS.map(([k]) => k).filter((k) => kindOf(k) === "real");
const known = (domain) => typeof domain === "string" && Object.hasOwn(DOMAINS, domain) ? DOMAINS[domain] : null;

/** The domain and mode to mount, or null for the full Workbench (no domain or an unknown one). */
export function resolve(domain, mode) {
  const d = known(domain);
  if (!d) return null;
  const asked = MODE_ALIASES[mode] ?? mode;
  return { domain, mode: d.modes.includes(asked) ? asked : d.modes.length ? d.defaultMode : null };
}

/** The tabs to show: Sequential puts State machine straight after the Schematic; Combinational has none. */
export function tabsFor(domain, mode) {
  const r = resolve(domain, mode);
  if (!r) return known(domain) ? [...DOMAINS[domain].tabs] : [...ALL];
  // SHELL2.14: Truth table and K-map are for one function of the inputs (Combinational); the state tools for Sequential.
  const tabs = DOMAINS[r.domain].tabs.filter((k) => !(r.mode === "combinational" && (k === "machine" || k === "fsm")) && !(r.mode === "sequential" && (k === "truth" || k === "kmap")));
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

/**
 * Saved work: a domain has its own circuit, so it never shares one with another domain (WB3.6, D5). Digital keeps the
 * original key, so work saved before the domains is still there.
 */
export function storageFor(domain, embedded) {
  const r = resolve(domain);
  if (embedded) return r ? `embed/figure-editor/${r.domain}/` : "embed/figure-editor/";
  return r && r.domain !== "digital" ? `figure-editor/${r.domain}/` : "figure-editor/";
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
  if (!d || !d.modes.length) return [];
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

/** EMB1.9: this page as an embed. Only embed, domain and mode are carried; mode uses the short forms (comb, seq). */
export function embedUrl(page, domain, mode) {
  const u = new URL(page);
  u.search = ""; u.hash = "";
  const r = resolve(domain, mode);
  const q = new URLSearchParams();
  if (r) { q.set("domain", r.domain); if (r.mode) q.set("mode", r.mode === "sequential" ? "seq" : "comb"); }
  q.set("embed", "");
  u.search = q.toString().replace(/embed=$/, "embed");
  return u.href;
}

/** EMB1.9: the iframe for Canvas (plan section 4): no script, fixed height. */
export function embedSnippet(page, domain, mode) {
  const r = resolve(domain, mode);
  const name = r ? `${DOMAINS[r.domain].name}${r.mode ? `, ${r.mode}` : ""}` : "Workbench";
  const src = embedUrl(page, domain, mode).replaceAll("&", "&amp;");
  return `<iframe src="${src}"\n        title="${name}" width="100%" height="800"\n        style="border:1px solid #888" loading="lazy" allowfullscreen></iframe>`;
}

// ---- WB3.5 to WB3.8: the switch, the remembered domain and projects ----

/** The circuit domains (the sub-selector's choices); System is the other side of the switch. */
export const circuitDomains = ["digital", "analog"];
const LABELS = { digital: "Digital", analog: "Analog" };

/**
 * The switch and the sub-selector for a domain: `switch` is Circuits/Systems, `sub` is Digital/Analog (empty in Systems).
 * `circuit` is the circuit domain Circuits goes to (the last one used, default Digital).
 */
export function switchOptions(domain, circuit) {
  const inSystem = domain === "system";
  const target = circuitDomains.includes(circuit) ? circuit : "digital";
  const here = circuitDomains.includes(domain) ? domain : target;
  return {
    switch: [{ key: "circuits", label: "Circuits", selected: !inSystem, domain: here }, { key: "systems", label: "Systems", selected: inSystem, domain: "system" }],
    sub: inSystem ? [] : circuitDomains.map((key) => ({ key, label: LABELS[key], selected: key === domain, domain: key })),
  };
}

const DOMAIN_KEY = "figure-editor/domain", CIRCUIT_KEY = "figure-editor/circuit-domain";
/** The remembered domain, or undefined (nothing saved, storage blocked, or a name that is not a domain). */
export function loadDomain(storage) {
  try { const d = storage?.getItem(DOMAIN_KEY); return known(d) ? d : undefined; } catch { return undefined; }
}
/** The last circuit domain used, or undefined. */
export function loadCircuitDomain(storage) {
  try { const d = storage?.getItem(CIRCUIT_KEY); return circuitDomains.includes(d) ? d : undefined; } catch { return undefined; }
}
/** Keep the domain (and the last circuit domain); false when storage refuses. */
export function saveDomain(storage, domain) {
  if (!known(domain)) return false;
  try { storage.setItem(DOMAIN_KEY, domain); if (circuitDomains.includes(domain)) storage.setItem(CIRCUIT_KEY, domain); return true; } catch { return false; }
}

/**
 * The domain a (non-embedded) page opens: ?domain= if it names one, else the one ?view= belongs to (an old bare link to Blocks
 * or Interface means System, WB3.5), else the remembered one, else Digital. A bare Workbench no longer lists every tab (D4).
 */
export function chooseDomain(search, storage) {
  const q = new URLSearchParams(search);
  const asked = q.get("domain");
  if (known(asked)) return asked;
  const view = q.get("view");
  if (view === "blocks" || view === "interface") return "system";
  return loadDomain(storage) ?? "digital";
}

/** WB3.6: copy a domain's first-time keys from the shared ones (never deletes). Returns the keys copied. */
export function inheritKeys(storage, fromPrefix, toPrefix, names) {
  const copied = [];
  try {
    for (const name of names) {
      if (storage.getItem(`${toPrefix}${name}`) !== null) continue;
      const old = storage.getItem(`${fromPrefix}${name}`);
      if (old === null) continue;
      storage.setItem(`${toPrefix}${name}`, old);
      copied.push(name);
    }
  } catch { /* storage refused: the domain starts empty */ }
  return copied;
}
/** The keys a System page inherits from the old shared prefix: the diagram (Block and Interface). */
export const SYSTEM_INHERIT = ["block-diagram/source"];

/**
 * WB3.8: which domain an opened project belongs to, from the parts it carries ({ circuit, diagram, fsm, timing } as present
 * or not): a diagram without a circuit is System; any circuit is Circuits (the current circuit domain); nothing: null.
 */
export function domainForProject(parts, current) {
  const has = (k) => !!parts?.[k];
  if (has("circuit") || has("timing") || has("fsm")) return circuitDomains.includes(current) ? current : "digital";
  if (has("diagram") || has("requirements")) return "system";
  return null;
}
