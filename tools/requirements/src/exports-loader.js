// Lazy access to ER4's exports.js (toMarkdown, toLatex, toCsv, toJson, fromJson). A missing function is stubbed so the
// buttons still work: JSON falls back to the core's own, the others report "not available yet".
import { toJSON, fromJSON } from "./core.js";

export async function loadExports() {
  let mod = {};
  try { mod = await import("./exports.js"); } catch { /* ER4 has not landed yet */ }
  const missing = (name) => () => { throw new Error(`${name} is not available yet`); };
  return {
    toMarkdown: mod.toMarkdown ?? missing("toMarkdown"),
    toLatex: mod.toLatex ?? missing("toLatex"),
    toCsv: mod.toCsv ?? missing("toCsv"),
    toJson: mod.toJson ?? toJSON,
    fromJson: mod.fromJson ?? fromJSON,
    ready: { markdown: !!mod.toMarkdown, latex: !!mod.toLatex, csv: !!mod.toCsv },
  };
}
