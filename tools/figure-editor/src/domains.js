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

import { SECTIONS } from "./tabs.js";

/** Multi-module is not offered (decision D6): no mode of that name exists. */
export const DOMAINS = {
  digital: { name: "Digital Workbench", tabs: ["figure", "timing", "sim", "function", "machine", "sv", "slide"], modes: ["combinational", "sequential"], defaultMode: "sequential", view: "figure" },
  analog: { name: "Analog Workbench", tabs: [], modes: [], stub: true },   // later, with the SPICE simulator
  system: { name: "System Workbench", tabs: ["blocks", "slide"], modes: [], view: "blocks" },   // ER, interface and documentation tools join as they ship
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
  const tabs = DOMAINS[r.domain].tabs.filter((k) => !(r.mode === "combinational" && k === "machine"));
  if (r.mode === "sequential") return ["figure", "machine", ...tabs.filter((k) => k !== "figure" && k !== "machine")];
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
  return [["sim", "sim"], ["func", "function"], ["machine", "machine"], ["sv", "sv"], ["blocks", "blocks"]].filter(([, tab]) => !keep.includes(tab)).map(([part]) => part);
}

/** Saved work: a domain embed has its own circuit, so it never shares one with another domain or the full Workbench. */
export function storageFor(domain, embedded) {
  const r = resolve(domain);
  return embedded ? (r ? `embed/figure-editor/${r.domain}/` : "embed/figure-editor/") : "figure-editor/";
}

/** The domain and mode asked for in a query string, as resolve gives them. */
export function fromSearch(search) {
  const q = new URLSearchParams(search);
  return resolve(q.get("domain"), q.get("mode"));
}
