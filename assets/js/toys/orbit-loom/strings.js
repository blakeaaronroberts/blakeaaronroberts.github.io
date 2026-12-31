// Orbit Loom on-screen strings (STR1). Edit strings.md beside this file, then /updatestrings.
export const S = {
  readout: "{count} points / multiplier {multiplier}",
  description: "{count} points arranged on a circle, connected using multiplier {multiplier}.",
  minimize: "Minimize controls",
  show: "Show controls",
};

/** Puts values into the {name} slots of a template. */
export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (slot, name) => (name in values ? String(values[name]) : slot));
