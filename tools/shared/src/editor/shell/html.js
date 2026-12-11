// SHELL1.2: the small string helpers every shell part shares. Pure.
/** Escape text for HTML content and double-quoted attributes. */
export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** The class of a shell button (the Schematic Editor's own). */
export const BUTTON = "btn btn-sm fe-btn";
