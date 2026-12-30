// N1.2: which task the page opens on, and the Convert entries, from the address. No DOM.
//
// New addresses: task = convert | signed | add | bcd | fixed | float; for Convert also n (the number), from and to (bases 2 to 16).
// Add and subtract also reads a, b (the two numbers), radix (2 to 16, default 2), w (width in bits, binary only) and op (add or sub).
// BCD (N1.5) reads mode (encode, decode or add; default encode), a and b; mode=fixed and mode=ieee still open the real-number tasks.
// Old addresses still work: mode=fixed and mode=ieee open Fixed point and Floating point; n, base, w or sys with no task
// open Signed, which is the old Integers view (it reads n, base, w, sys as before). No address opens Convert.

/** The task tabs, in order. The first is the default. */
export const TASKS = ["convert", "signed", "add", "bcd", "fixed", "float", "codes"];
const MODES = { fixed: "fixed", ieee: "float", float: "float" };

const base = (v, fallback) => {
  if (v === null || !/^\d{1,2}$/.test(v)) return fallback;
  const b = Number(v);
  return b >= 2 && b <= 16 ? b : fallback;
};

/** { task, legacy, convert: { n, from, to } } from a URLSearchParams. */
export function readParams(q = new URLSearchParams()) {
  let task = TASKS.includes(q.get("task")) ? q.get("task") : null;
  let legacy = false;
  if (!task && Object.hasOwn(MODES, q.get("mode") ?? "")) { task = MODES[q.get("mode")]; legacy = true; }
  if (!task && ["n", "base", "w", "sys"].some((k) => q.has(k))) { task = "signed"; legacy = true; }
  task ??= "convert";
  const add = { a: q.get("a") ?? "", b: q.get("b") ?? "", base: base(q.get("radix"), 2), w: q.get("w") ?? "", op: q.get("op") === "sub" ? "sub" : "add" };
  const bcd = { mode: ["encode", "decode", "add"].includes(q.get("mode")) ? q.get("mode") : "encode", a: q.get("a") ?? "", b: q.get("b") ?? "" };
  // Codes (BUG15): code (gray, ungray, xs3, unxs3, offset or unoffset), a, and w (offset binary only).
  const codes = { mode: q.get("code") ?? "", a: q.get("a") ?? "", w: q.get("w") ?? "" };
  return { task, legacy, codes, convert: { n: q.get("n") ?? "", from: base(q.get("from"), 10), to: base(q.get("to"), 2) }, add, bcd };
}
