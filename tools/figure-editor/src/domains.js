// One Workbench (BUG4): every tool is a tab of one page and each disables itself when the circuit does not suit it. The old
// Digital, Analog and System domains are gone; what is left here is pure data and functions (no DOM, so Deno tests cover it).
//
//   PLACEHOLDERS, kindOf(tab)        the sections that mount no tool yet, left out of the tab bar; "real" or "placeholder"
//   legacyDomain(search)             the ?domain= of an old link, or null: it only picks an old embed's saved work
//   storageFor(domain, embedded)     the saved-work prefix: "figure-editor/", or "embed/figure-editor/<old domain>/"
//   moduleStorage(prefix, tab)       the storage prefix of Block, Interface (shared) and FSM under a host prefix (SHELL1.11)
//   adoptSystemDiagram(storage)      carry the old Systems Workbench's diagram into the one Workbench, once
//   adoptAnalogCircuits(storage)     the same for the old analog Workbench's circuits, never over current work
//   WORKBENCHES, workbenchOf(tab)    BUG13: the two tab sets, "circuits" and "systems", and the one a tab belongs to
//   tabsOf(workbench, keys)          the keys of `keys` that belong to a workbench, in order
//   workbenchForProject(parts)       the workbench an opened project's contents point to: any circuit part Circuits, a diagram or requirements alone Systems, else null
//   embedUrl(page, view)             the address of this page as an embed, carrying embed and the tab in view (EMB1.9)
//   embedSnippet(page, view, ink)    the iframe text to paste into Canvas; ink is the figure ink role
//   nextStep(kind, mode)             what to say instead of "has no ...": a next-step prompt, or null to hide the part

/**
 * WB3.1: the tabs that mount no tool yet. Data, not code: when a tool ships its entry goes and the tab is real.
 */
export const PLACEHOLDERS = {
  spice: { name: "SPICE", text: "SPICE simulation is not built yet." },
  waveforms: { name: "Waveforms", text: "Waveform viewing comes with SPICE." },
};
export const kindOf = (tab) => (Object.hasOwn(PLACEHOLDERS, tab) ? "placeholder" : "real");
const DOMAINS = ["digital", "analog", "system"];
export const legacyDomain = (search) => {
  const d = new URLSearchParams(search).get("domain");
  return DOMAINS.includes(d) ? d : null;
};

/** Saved work has one key set. An embed made with an old ?domain= link keeps reading the work saved under that domain. */
export function storageFor(domain, embedded) {
  if (embedded) return DOMAINS.includes(domain) ? `embed/figure-editor/${domain}/` : "embed/figure-editor/";
  return domain && domain !== "digital" && DOMAINS.includes(domain) ? `figure-editor/${domain}/` : "figure-editor/";
}

/**
 * SHELL1.11: where each module keeps its work under the host's storage prefix (see storageFor).
 * Block and Interface are two views of one document, so they share one key; the FSM has its own.
 */
export const MODULE_STORAGE = { blocks: "block-diagram/", interface: "interface-definition/", fsm: "fsm-editor/" };
export const moduleStorage = (prefix, tab) => (MODULE_STORAGE[tab] ? `${prefix}${MODULE_STORAGE[tab]}` : null);

/**
 * The Systems Workbench saved its diagram apart. Copy it to the one Workbench's key once; what was there is kept beside it
 * and the old key is never deleted. Returns true when it copied.
 */
export function adoptSystemDiagram(storage) {
  const key = "figure-editor/block-diagram/source", old = "figure-editor/system/block-diagram/source", done = "figure-editor/adopted-system";
  try {
    if (storage.getItem(done)) return false;
    const saved = storage.getItem(old);
    if (saved === null) return false;
    const mine = storage.getItem(key);
    if (mine !== null && mine !== saved) storage.setItem(`${key}.before-one-workbench`, mine);
    storage.setItem(key, saved);
    storage.setItem(done, "1");
    return true;
  } catch { return false; }   // storage blocked or full: nothing is lost, the old key stays
}

/**
 * The analog Workbench saved its circuits apart. Once: its autosave becomes the current one only if there is none; else it,
 * and the analog saved list, are added after the current saved list (one entry per text). Old keys are never removed.
 * Returns true when it copied.
 */
export function adoptAnalogCircuits(storage) {
  const main = "figure-editor/", old = "figure-editor/analog/", done = "figure-editor/adopted-analog";
  const list = (text) => { try { const v = JSON.parse(text ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
  try {
    if (storage.getItem(done)) return false;
    const auto = storage.getItem(`${old}autosave`), theirs = list(storage.getItem(`${old}saves`));
    if (auto === null && !theirs.length) return false;
    const mine = list(storage.getItem(`${main}saves`)), have = new Set(mine.map((s) => s?.text)), added = [];
    const add = (s) => { if (s?.text && !have.has(s.text)) { have.add(s.text); added.push(s); } };
    let current = storage.getItem(`${main}autosave`);
    if (current === null && auto !== null) { storage.setItem(`${main}autosave`, auto); current = auto; }
    else if (auto !== null && auto !== current) {
      let id = "figure";
      try { id = JSON.parse(auto).id ?? id; } catch { /* kept as it is */ }
      add({ id: `${id} (analog autosave)`, saved: new Date().toISOString(), text: auto });
    }
    theirs.forEach(add);
    if (added.length) storage.setItem(`${main}saves`, JSON.stringify([...mine, ...added]));
    storage.setItem(done, "1");
    return true;
  } catch { return false; }   // storage blocked or full: nothing is lost, the old keys stay
}

/** EMB1.9: this page as an embed. Only embed and the tab in view are carried. */
export function embedUrl(page, view) {
  const u = new URL(page);
  u.search = ""; u.hash = "";
  u.search = view ? `view=${encodeURIComponent(view)}&embed` : "embed";
  return u.href;
}

/** EMB1.9: the iframe for Canvas (plan section 4): no script, fixed height. `ink` is the figure ink role (the caller reads it); the frame is currentColor without it. */
export function embedSnippet(page, view, ink = "currentColor") {
  const src = embedUrl(page, view).replaceAll("&", "&amp;");
  return `<iframe src="${src}"\n        title="Workbench" width="100%" height="800"\n        style="border:1px solid ${ink}" loading="lazy" allowfullscreen></iframe>`;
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
    case "stores-state": return mode === "combinational" ? "This circuit stores state. Switch to Sequential to see its state and outputs." : mode === "sequential" ? "This circuit stores state." : null;
    case "no-machine-functions": return "Add a flip-flop in the Schematic to start a state machine.";
    case "no-truth-table": return mode === "combinational" ? "This circuit stores state. Switch to Sequential to draw its state table." : null;
    case "hidden-part": return mode === "sequential" ? "This part is drawn in Combinational mode only." : null;
    case "no-part:circuit": return "Add a component in the Schematic to draw the circuit.";
    case "no-part:truth": return "Add an input and an output in the Schematic to draw the truth table.";
    case "no-part:kmap": return "Choose one of the design's outputs to draw its K-map.";
    default: return null;
  }
}

/**
 * BUG13: Blake's two workbenches are one tab set each over the one Workbench's storage; they filter the tab bar and nothing else.
 * Circuits: the circuit tools. Systems: Requirements, Interface, Block Diagram and the Document generator. Slide is in both sets (BUG19). A tab in neither (none now) would count as Circuits.
 */
export const WORKBENCHES = {
  circuits: ["figure", "timing", "sim", "function", "fsm", "sv", "spice", "waveforms", "solver", "numbers", "slide"],
  systems: ["requirements", "interface", "blocks", "document", "slide"],
};
// A tab in both sets (Slide) is a Circuits tab that Systems also lists.
export const workbenchOf = (tab) => (WORKBENCHES.systems.includes(tab) && !WORKBENCHES.circuits.includes(tab) ? "systems" : "circuits");
export const tabsOf = (workbench, keys) => keys.filter((k) => WORKBENCHES[workbench].includes(k));
/** `parts` is { circuit, diagram, fsm, timing, requirements } as present or not; any circuit part means Circuits (a mixed project follows the circuit), nothing: null. */
export function workbenchForProject(parts) {
  const has = (k) => !!parts?.[k];
  if (has("circuit") || has("timing") || has("fsm")) return "circuits";
  if (has("diagram") || has("requirements") || has("docgen")) return "systems";
  return null;
}
