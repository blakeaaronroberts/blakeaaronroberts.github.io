// v1 -> v2 migration and the one entry point that reads a saved document (ER6.1).
// The conversion itself lives in the logic core (ER6.0, migrateToV2); not duplicated here.
import { PROBLEM, fill } from "./strings.js";
import { migrateToV2 } from "./core.js";
import { VERSION, problems } from "./model.js";

// Object (v1 or v2) -> valid v2 document, or throws.
export function migrate(doc) {
  if (!doc || typeof doc !== "object" || Array.isArray(doc) || !Array.isArray(doc.requirements)) throw new Error(PROBLEM.notDocument);
  if (doc.version !== 1 && doc.version !== VERSION) throw new Error(fill(PROBLEM.version, { version: doc.version }));
  const d = doc.version === VERSION ? doc : migrateToV2(doc);
  const bad = problems(d);
  if (bad.length) throw new Error(fill(PROBLEM.invalid, { list: bad.join("; ") }));
  return d;
}

// JSON text (autosave, file, project ZIP) -> v2 document, or throws.
export const parseDocument = (text) => migrate(JSON.parse(text));
