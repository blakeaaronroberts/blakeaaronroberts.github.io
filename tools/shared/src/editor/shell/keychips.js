// SHELL1.1: key-chip splitting for the Keys panel, moved from the schematic editor's tour.js (re-exported there).

const KEY = /^(?:(?:Ctrl|Control|Shift|Alt)\+)*(?:[A-Za-z0-9?+−=\\-]|Delete|Backspace|Esc|Escape|Enter|PageUp|PageDown|Arrow keys)$/;

/** A row's label of KEYS as key chips, or null when it describes a mouse action or a state, not keys. */
export function keyChips(label) {
  const parts = label.split(/,\s+|\s{2,}/);
  return parts.every((p) => KEY.test(p)) ? parts : null;
}
