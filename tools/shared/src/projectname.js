// NB2: the project name and the lowercase_underscore stem it generates for file names. DOM-free.
// The stem is what exports and the project ZIP are named after (<stem>_schematic.svg, <stem>.zip); the name is what the person typed.

/** Longest project name, longest file name stem, and the stem when a name leaves nothing usable. */
export const NAME_MAX = 80;
export const STEM_MAX = 64;
export const FALLBACK_STEM = "untitled";

/** "Half Adder (2-bit)" -> "half_adder_2_bit". Accents drop to their base letter; any run of other characters becomes one "_";
 *  a stem always starts with a letter (so it is also a valid figure id), is at most STEM_MAX long, and is never empty. */
export function projectSlug(name) {
  let s = String(name ?? "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  if (!s) return FALLBACK_STEM;
  if (!/^[a-z]/.test(s)) s = `p_${s}`;
  if (s.length > STEM_MAX) s = s.slice(0, STEM_MAX).replace(/_+$/g, "");
  return s;
}

/** What a typed name becomes: { name, stem }, or null when it is blank (the edit is then cancelled and the old name stays).
 *  Control characters go, runs of white space collapse, and the length is capped. */
export function resolveName(input) {
  const name = String(input ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, NAME_MAX).trim();
  return name ? { name, stem: projectSlug(name) } : null;
}
