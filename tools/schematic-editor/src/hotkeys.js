// The editor's letter keys and the command each runs (NB1 added E). No DOM. Ctrl and Alt combinations are not here.

export const LETTER_KEYS = { w: "wire", p: "port", t: "label", r: "rotate", m: "mirror", v: "mirrorv", d: "diagonal", e: "elements" };

/** The command for a pressed key (any case), or null. */
export const commandForKey = (key) => LETTER_KEYS[String(key).toLowerCase()] ?? null;
