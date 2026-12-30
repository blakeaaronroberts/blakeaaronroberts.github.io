// IF5: the Interface Definition's property rows for the shared checker (tools/shared/src/editor/checker.js). DOM-free.
// A property is "ok" only when the page has interfaces and none of them is flagged for it; with no interfaces every property is a problem.
import { STRINGS as S } from "./strings.js";

/** The checker's rows, in display order. */
export const ROW_IDS = ["ends", "type", "ers", "value", "why", "how", "arrow"];
// Which interfaceFlags codes belong to which row. "type" has no flag: an interface with no type is the problem.
export const ROW_OF = {
  "missing-end": "ends", "unknown-block": "ends", "orphan-interface": "ers", "unknown-er": "ers",
  "few-properties": "value", "no-value": "value", "no-why": "why", "unknown-why": "why", "no-how": "how", "no-arrow": "arrow",
};

/** One row per property for the checker. `flags` is interfaceFlags() of the same interfaces. */
export function interfaceRows(interfaces, flags) {
  const bad = (id) => (id === "type" ? interfaces.some((i) => !i.type) : flags.some((f) => ROW_OF[f.code] === id));
  return ROW_IDS.map((id) => ({ id, label: S.rows[id].label, explain: S.rows[id].explain, state: interfaces.length && !bad(id) ? "ok" : "problem", example: null }));
}
