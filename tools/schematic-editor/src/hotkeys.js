// The editor's letter keys and the command each runs (NB1 added E). No DOM. Ctrl and Alt combinations are not here.

export const LETTER_KEYS = { w: "wire", p: "port", t: "label", r: "rotate", m: "mirror", v: "mirrorv", d: "diagonal", e: "elements" };

/** The command for a pressed key (any case), or null. */
export const commandForKey = (key) => LETTER_KEYS[String(key).toLowerCase()] ?? null;

/** Where the page's root key handler never acts: text fields and the import dialog keep their own keys. */
export const FIELDS = ["input", "textarea", "select", ".fe-import-dialog"];
/** Module panes with their own keys and undo stack (Block Diagram, Interface, FSM, module tabs, the simulator pane, BD2). */
export const MODULE_PANES = [".fe-blocksec", ".fe-ifsec", ".fe-fsmsec", ".fe-modsec", ".fe-mod-pane", ".sim-pane"];
/** SCHLAYOUT (code.md 5): true when the root handler leaves the key `e` alone. Ctrl+S (or Cmd+S) saves the project from a module pane
 *  too, so the browser's Save Page never runs; Ctrl+Z, Ctrl+Y and every other key there stay with the module, whose undo is its own. */
export function rootSkipsKey(e) {
  const inField = !!e.target?.closest?.(FIELDS.join(", "));
  const save = (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && String(e.key).toLowerCase() === "s";
  if (save) return inField;
  return inField || !!e.target?.closest?.(MODULE_PANES.join(", "));
}
