// SystemVerilog input for the logic tools (HF5.1), without the DOM. Pasted or opened source goes to the existing import
// Worker (svjob.js: slang, and Yosys for behavioural code), then through the combinational check (the pinned copy of
// circuit-model's analyze/, C17). Only a combinational module comes back as a circuit; anything else comes back as
// problems with the file and line to look at. The panel that mounts this in a page is svinput-panel.js.
//
//   const r = await loadCombinational([{ name, text }, ...], { top }, { signal, onProgress, onAsk });
//   r.ok === true   { circuit, imported, verdict, functions, names, top }
//                   `circuit` is flat (circuit/0.3: instances expanded), so a host with an older pinned model reads it too
//   r.ok === false  { kind: "input" | "cancel" | "engine" | "top" | "import" | "refused", problems, tops, sequential, files }

import { candidateTops, prepareFiles, runImport } from "./svjob.js";
import { circuitToFunctions } from "./sv/analyze/combinational.mjs";
import { flatten } from "./sv/sim/flatten.mjs";
import { MODELS } from "./sv/sim/logic.mjs";

/** The character range of line `line` (1-based) in `text`: [start, end). */
export function lineRange(text, line) {
  let start = 0;
  for (let n = 1; n < line; n++) { const i = text.indexOf("\n", start); if (i < 0) return [text.length, text.length]; start = i + 1; }
  const end = text.indexOf("\n", start);
  return [start, end < 0 ? text.length : end];
}

// ---- where things are in the source -------------------------------------------------
// The circuit carries no source positions, so a refusal finds its line in the text: comments and strings are blanked
// (newlines kept), then modules and their always blocks are located by keyword.

const blank = (text) => text.replace(/\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|"(?:\\.|[^"\\\n])*"/g, (m) => m.replace(/[^\n]/g, " "));
const reEscape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function position(text, index) {
  const before = text.slice(0, index);
  return { line: before.split("\n").length, column: index - before.lastIndexOf("\n") };
}

/** Every module in the files: { name, file, code, start, end }, `code` being the file's text with comments blanked. */
export function scanModules(files) {
  const found = [];
  for (const [file, text] of Object.entries(files)) {
    const code = blank(text);
    for (const m of code.matchAll(/\b(?:macromodule|module)\s+(?:(?:static|automatic)\s+)?([A-Za-z_][\w$]*)/g)) {
      const after = code.slice(m.index).search(/\bendmodule\b/);
      found.push({ name: m[1], file, code, start: m.index, end: after < 0 ? code.length : m.index + after });
    }
  }
  return found;
}

const at = (module, index) => ({ file: module.file, ...position(module.code, index) });
const nowhere = { file: null, line: null, column: null };

/** The always blocks of one kind in a module: [{ index, text }]; a block ends where the next block or assign begins. */
function blocksOf(module, kind) {
  const body = module.code.slice(module.start, module.end);
  const marks = [...body.matchAll(/\b(always_ff|always_comb|always_latch|always|assign)\b/g)];
  return marks.map((m, i) => ({ kind: m[1], index: module.start + m.index, text: body.slice(m.index, marks[i + 1]?.index ?? body.length) }))
    .filter((b) => b.kind === kind);
}

/** Signal names a flat or bit name can stand for in the source: "q0" may be q0, or bit 0 of q. */
const spellings = (name) => [name, name.replace(/\d+$/, "")].filter((s, i, a) => s && a.indexOf(s) === i);
const assigns = (text, name) => spellings(name).some((s) => new RegExp(`(?<![\\w$])${reEscape(s)}(?![\\w$])\\s*(?:\\[[^\\]]*\\]\\s*)?(?:<=|=(?!=))`).test(text));

/** The first place that drives one of `names` (an assign or a gate), else the named module's header. */
function placeOf(modules, names, topName) {
  for (const name of names) {
    for (const s of spellings(name)) {
      const re = new RegExp(`\\b(?:assign\\s+|(?:and|or|nand|nor|xor|xnor|not|buf)\\s+(?:[A-Za-z_][\\w$]*\\s*)?\\(\\s*)${reEscape(s)}(?![\\w$])`);
      for (const m of modules) {
        const hit = re.exec(m.code.slice(m.start, m.end));
        if (hit) return at(m, m.start + hit.index);
      }
    }
  }
  const top = modules.find((m) => m.name === topName) ?? modules[0];
  if (!top) return nowhere;
  for (const name of names) {
    for (const s of spellings(name)) {
      const hit = new RegExp(`(?<![\\w$])${reEscape(s)}(?![\\w$])`).exec(top.code.slice(top.start, top.end));
      if (hit) return at(top, top.start + hit.index);
    }
  }
  return at(top, top.start);
}

const definitionOf = (title, fallback) => /^module (\S+)/.exec(title ?? "")?.[1] ?? /^(\S+) \(imported/.exec(title ?? "")?.[1] ?? fallback;

/** One problem for each always block that stores state, with the signals it stores. */
export function sequentialProblems(circuit, files) {
  const modules = scanModules(files);
  const bodies = [[definitionOf(circuit.title, circuit.id), circuit], ...Object.entries(circuit.modules ?? {}).map(([id, b]) => [definitionOf(b.title, id), b])];
  const groups = new Map();
  for (const [definition, body] of bodies) {
    for (const e of body.elements ?? []) {
      if (!MODELS[e.type]?.sequential) continue;
      const signal = Object.entries(body.nets ?? {}).find(([, refs]) => refs.includes(`${e.id}.Q`))?.[0] ?? e.id;
      const latch = e.type === "d_latch";
      const module = modules.find((m) => m.name === definition);
      let kind = latch ? "always_latch" : "always_ff", block = null;
      if (module) {
        for (const k of latch ? ["always_latch", "always_comb"] : ["always_ff"]) {
          const hit = blocksOf(module, k).find((b) => assigns(b.text, signal));
          if (hit) { kind = k; block = hit; break; }
        }
        if (!block) {
          for (const k of latch ? ["always_latch", "always_comb"] : ["always_ff"]) {
            const first = blocksOf(module, k)[0];
            if (first) { kind = k; block = first; break; }
          }
        }
      }
      const where = block ? at(module, block.index) : module ? at(module, module.start) : nowhere;
      const key = `${definition} ${kind} ${where.file}:${where.line}:${where.column}`;
      if (!groups.has(key)) groups.set(key, { definition, kind, latch, where, signals: [] });
      const g = groups.get(key);
      if (!g.signals.includes(signal)) g.signals.push(signal);
    }
  }
  return [...groups.values()].map((g) => {
    const s = g.signals.join(", ");
    const message = !g.latch ? `module ${g.definition} stores ${s} in flip-flops (always_ff).`
      : g.kind === "always_comb" ? `module ${g.definition} does not assign ${s} on every path of this always_comb, so it becomes a latch, which stores state.`
      : `module ${g.definition} stores ${s} in a latch.`;
    return { ...g.where, construct: "sequential", message };
  });
}

/**
 * A feedback loop through a signal an always block assigns: how the synthesis engine often returns an always_comb that
 * does not assign it on every path (a multiplexer feeding itself, not a latch element).
 */
function heldProblems(reasons, files) {
  const modules = scanModules(files);
  const found = [];
  for (const r of reasons.filter((x) => x.kind === "loop")) {
    for (const kind of ["always_comb", "always_latch"]) {
      const hit = modules.flatMap((m) => blocksOf(m, kind).map((b) => ({ m, b, signals: r.nets.filter((n) => assigns(b.text, n)) }))).find((x) => x.signals.length);
      if (!hit) continue;
      found.push({ ...at(hit.m, hit.b.index), construct: "sequential",
        message: `module ${hit.m.name} feeds ${hit.signals.join(", ")} back to itself in this ${kind}, usually because a path does not assign it, so it holds state.` });
      break;
    }
  }
  return found;
}

/** The check's reasons (not the stored-state ones, which sequentialProblems words) as problems with a place. */
function reasonProblems(reasons, circuit, files) {
  const modules = scanModules(files);
  const top = definitionOf(circuit.title, circuit.id);
  return reasons.filter((r) => r.kind !== "sequential" && r.kind !== "too_many_inputs").map((r) => {
    const names = [...(r.nets ?? []), ...(r.port ? [r.port] : [])];
    return { ...placeOf(modules, names, top), construct: r.kind.replace(/_/g, " "), message: `${r.message}.` };
  });
}

// ---- the whole run --------------------------------------------------------------------

const refusal = (kind, problems, extra = {}) => ({ ok: false, kind, problems, tops: [], sequential: false, ...extra });

/** Check an imported circuit. `files` is { name: text }, for the lines. */
export function checkImported(imported, files) {
  let circuit, result;
  try {
    circuit = flatten(imported);
    result = circuitToFunctions(circuit);
  } catch (e) {
    return refusal("refused", [{ ...nowhere, construct: "check", message: `The circuit could not be checked: ${e.message}` }], { files });
  }
  const { verdict, functions, names } = result;
  if (verdict.combinational) return { ok: true, circuit, imported, verdict, functions, names, top: imported.id, files };
  // With stored state the simulator's other findings follow from it, so only the stored state is listed.
  let stored = sequentialProblems(imported, files);
  if (!stored.length) stored = heldProblems(verdict.reasons, files);
  const problems = stored.length ? stored : reasonProblems(verdict.reasons, imported, files);
  return refusal("refused", problems, { sequential: stored.length > 0, files });
}

/**
 * Import and check. `items` are [{ name, text }]; `options` is { top }; the third argument goes to runImport (signal,
 * onProgress, onAsk; `run` replaces runImport in tests). Never throws.
 */
export async function loadCombinational(items, { top } = {}, { run = runImport, check = checkImported, ...runOptions } = {}) {
  const prepared = prepareFiles(items);
  if (prepared.error) return refusal("input", [{ ...nowhere, construct: "input", message: prepared.error }], { files: {} });
  const { files } = prepared;
  const r = await run(files, { top }, { ...runOptions, synthesis: true });
  if (r.circuit) return check(r.circuit, files, r.problems);
  const tops = candidateTops(r.problems);
  const kind = r.problems.some((p) => p.construct === "cancel") ? "cancel"
    : r.problems.some((p) => p.construct === "engine" || /synthesis engine/.test(p.message)) ? "engine"
    : tops.length ? "top" : "import";
  return refusal(kind, r.problems, { tops, files });
}

/** The same import with no combinational check, for a host that takes any module (the Workbench's SystemVerilog section). */
export const loadModule = (items, options, runOptions = {}) =>
  loadCombinational(items, options, { ...runOptions, check: (imported, files, problems = []) => ({ ok: true, top: imported.id, imported, files, problems }) });
