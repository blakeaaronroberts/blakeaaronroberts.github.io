// HF4.1: exact rounding of a ratio of integers, and exact decimal text. No DOM. Shared by fixedpoint.js and ieee754.js.
// Everything is BigInt, so a 64-bit result is exact and nothing passes through a floating-point number.

/** The IEEE 754 rounding directions. */
export const MODES = ["nearest-even", "nearest-away", "toward-zero", "up", "down"];
export const MODE_NAMES = {
  "nearest-even": "Round to nearest, ties to even",
  "nearest-away": "Round to nearest, ties away from zero",
  "toward-zero": "Round toward zero (truncate the magnitude)",
  up: "Round toward +infinity",
  down: "Round toward -infinity",
};

const floorDiv = (a, b) => { const q = a / b; return (a % b !== 0n && (a < 0n) !== (b < 0n)) ? q - 1n : q; };

/**
 * Round num/den (den > 0) to an integer. Returns the whole record, so a page can show each step:
 * { value, floor, rem, den, cmpHalf (-1 below the half, 0 a tie, 1 above), exact, tie, up (value is floor + 1), mode }
 * where num = floor * den + rem and 0 <= rem < den.
 */
export function roundDiv(num, den, mode = "nearest-even") {
  if (den <= 0n) throw new Error("roundDiv needs a positive denominator");
  const floor = floorDiv(num, den), rem = num - floor * den;
  const twice = rem * 2n, cmpHalf = twice < den ? -1 : twice > den ? 1 : 0;
  let value = floor;
  if (rem !== 0n) {
    if (mode === "up") value = floor + 1n;
    else if (mode === "down") value = floor;
    else if (mode === "toward-zero") value = num < 0n ? floor + 1n : floor;
    else if (mode === "nearest-away") value = cmpHalf > 0 || (cmpHalf === 0 && num >= 0n) ? floor + 1n : floor;
    else if (mode === "nearest-even") value = cmpHalf > 0 || (cmpHalf === 0 && floor % 2n !== 0n) ? floor + 1n : floor;
    else throw new Error(`unknown rounding mode ${mode}`);
  }
  return { value, floor, rem, den, cmpHalf, exact: rem === 0n, tie: rem !== 0n && cmpHalf === 0, up: value !== floor, mode };
}

/**
 * Read a number as an exact ratio: "-2.25", "1e3", "25e-2", "3/4", "1_000". Returns { num, den, negativeZero } (den > 0),
 * or { empty: true } or { error }. `negativeZero` is true for "-0", "-0.0": IEEE 754 keeps the sign of a zero.
 */
export function parseRational(text) {
  const s = String(text).replace(/[\s_]/g, "");
  if (s === "") return { empty: true };
  const frac = /^([+-]?)(\d+)\/(\d+)$/.exec(s);
  if (frac) {
    const den = BigInt(frac[3]);
    if (den === 0n) return { error: "A fraction cannot have 0 as its denominator." };
    const n = BigInt(frac[2]);
    return { num: frac[1] === "-" ? -n : n, den, negativeZero: frac[1] === "-" && n === 0n };
  }
  const m = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(s);
  if (!m || (m[2] === "" && (m[3] ?? "") === "")) return { error: `"${String(text).trim()}" is not a number. Use digits with an optional point, such as 3.14 or -2.5e-3, or a fraction such as 1/3.` };
  const digits = (m[2] + (m[3] ?? "")) || "0", scale = (m[3] ?? "").length - Number(m[4] ?? 0);
  if (Math.abs(scale) > 5000) return { error: "That exponent is too large for this tool." };
  let num = BigInt(digits), den = 1n;
  if (scale >= 0) den = 10n ** BigInt(scale); else num *= 10n ** BigInt(-scale);
  const neg = m[1] === "-";
  return { num: neg ? -num : num, den, negativeZero: neg && num === 0n };
}

/**
 * num/den as decimal text. A denominator made only of 2s and 5s terminates, and is written exactly.
 * Any other ratio is written to `digits` places with a leading "≈". Returns { text, exact }.
 */
export function ratToDecimal(num, den, digits = 12) {
  const neg = num < 0n !== den < 0n && num !== 0n;
  let n = num < 0n ? -num : num, d = den < 0n ? -den : den;
  const sign = neg ? "-" : "";
  let twos = 0, fives = 0, rest = d;
  while (rest % 2n === 0n) { rest /= 2n; twos++; }
  while (rest % 5n === 0n) { rest /= 5n; fives++; }
  const place = (digitsN, places) => {
    const s = digitsN.toString().padStart(places + 1, "0");
    const int = s.slice(0, s.length - places), fr = places ? s.slice(s.length - places).replace(/0+$/, "") : "";
    return fr ? `${int}.${fr}` : int;
  };
  if (rest === 1n) {
    const places = Math.max(twos, fives);
    const scaled = n * (10n ** BigInt(places)) / d;
    const text = place(scaled, places);
    return { text: text === "0" ? "0" : sign + text, exact: true };
  }
  const scaled = roundDiv(n * 10n ** BigInt(digits), d, "nearest-away").value;
  const text = place(scaled, digits);
  return { text: `≈${scaled === 0n ? "" : sign}${text}`, exact: false };
}

/** The value (num / 2^k, k may be negative) as exact decimal text. */
export function dyadicToDecimal(num, k) {
  return k >= 0 ? ratToDecimal(num, 1n << BigInt(k)).text : ratToDecimal(num << BigInt(-k), 1n).text;
}
