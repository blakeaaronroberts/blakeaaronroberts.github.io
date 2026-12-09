// PX1.2: the Workbench's ZIP export as a project. DOM-free: no storage access of its own (a `store` is passed in), no clock.
// `projectKeys` names the browser-storage key of each part; `projectZip` adds the data files and `project.json` (shared/src/project.js)
// to the files the export already makes (figures, report, code, data), which keep their names and become `derived`.
import { buildProject } from "../../shared/src/project.js";

/** The storage key of each carried part for host prefix `prefix`, timing prefix `tprefix` and circuit `id` (the same keys as STORAGE_KEYS). */
export function projectKeys({ prefix, tprefix = `${prefix}timing-`, id }) {
  return {
    circuit: `${prefix}autosave`,
    timing: `${tprefix}source`,
    truth: `${prefix}truth-table:${encodeURIComponent(id)}`,
    simulator: `${prefix}simulator/scenario/${id}`,
    settings: `${prefix}options`,
    history: `${prefix}saves`,
    diagram: `${prefix}block-diagram/source`,   // BD2: the Block Diagram section keeps its source under its own prefix
  };
}

/** The files each part has in the ZIP, in the order written. `history` only with `include.history`. */
const PART_FILES = [["circuit", "circuit.json"], ["timing", "timing.json"], ["truth", "truth-table.json"], ["simulator", "simulator.json"], ["settings", "settings.json"], ["history", "history/saves.json"], ["diagram", "diagram.json"]];
/** A Block Diagram with nothing drawn is not worth a file. */
const hasBlocks = (text) => { try { return JSON.parse(text).blocks.length > 0; } catch { return false; } };

/**
 * Read the parts from `store` (`get(key)` -> text or null). Only the keys of `projectKeys` are read, never `report-author`, the tour flag,
 * the private theme or an embed key. A part given in `given` (the live circuit, the timing source) is used in place of the stored one.
 * @returns {{ role: string, path: string, data: string }[]}
 */
export function projectParts({ store, keys, given = {}, include = {} }) {
  const out = [];
  for (const [part, path] of PART_FILES) {
    if (part === "history" && !include.history) continue;
    if (part === "settings" && include.settings === false) continue;
    let text = given[part];
    if (typeof text !== "string" || !text) { try { text = store.get(keys[part]); } catch { text = null; } }
    if (typeof text !== "string" || !text.trim()) continue;
    if (part === "diagram" && !hasBlocks(text)) continue;
    out.push({ role: part === "truth" ? "truth" : part, path, data: text });
  }
  return out;
}

/**
 * Build the project ZIP. `files`: the export's own [{ name, data, role? }] (role "derived" unless given; M2.7 writes `deck` and `source` files). `name` is the circuit id; `author` and `date` only if typed.
 * @returns {Promise<{ bytes: Uint8Array, manifest: object, names: string[] }>}
 */
export async function projectZip({ name, files, parts, author, date }) {
  const listed = [...parts, ...files.map((f) => ({ path: f.name, role: f.role ?? "derived", data: f.data }))];   // data: text, bytes or a Blob (buildProject reads it)
  const { bytes, manifest } = await buildProject({ name, files: listed, ...(author ? { author } : {}), ...(date ? { date } : {}) });
  return { bytes, manifest, names: ["project.json", ...listed.map((f) => f.path)] };
}

