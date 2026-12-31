// EMB1.7: what the pane says instead of a "has no ..." line when the Workbench is in a domain mode (combinational or
// sequential). No DOM. `null` hides the part. No mode (the full Workbench, the standalone page): the caller keeps its own text.
// The mode is the one the Workbench already holds (`mount(el, { mode })`: a name, or a function returning it).

import { MODE } from "./strings.js";

export { MODE as MODE_STRINGS };

/** The current mode: `mode` may be a name or a function returning one; anything but a known mode is none. */
export const modeOf = (mode) => {
  const m = typeof mode === "function" ? mode() : mode;
  return m === "combinational" || m === "sequential" ? m : null;
};

/**
 * What to show for a dead-end: { text } a next step, { hidden: true } nothing, or null for no mode (use today's text).
 * kind: "no-inputs" | "no-state-elements".
 */
export function modeNote(kind, mode) {
  const m = modeOf(mode);
  if (!m) return null;
  if (kind === "no-inputs") return { text: MODE.noInputs };
  if (kind === "no-state-elements") return m === "combinational" ? { hidden: true } : { text: MODE.noStateElements };
  return null;
}
