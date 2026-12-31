// Playbench on-screen strings (STR1). Edit strings.md beside this file, then /updatestrings.
export const S = {
  studio: "Resonance Studio",
  orbit: "Orbit Loom",
  generation: "Generation {generation} · {population} live cells",
  silent: " · silent",
};

/** Puts values into the {name} slots of a template. */
export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (slot, name) => (name in values ? String(values[name]) : slot));
