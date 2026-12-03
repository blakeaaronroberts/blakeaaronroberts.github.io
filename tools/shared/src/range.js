// The fader fill (E2.2): a range input's track is ink up to the value and edge colour after it. The split is one custom
// property, --p, which tools/shared/ui.css reads. No DOM at import, so tests can read the arithmetic.
//
//   rangePercent(value, min, max)   the value's place in [min, max] as a number from 0 to 100; 0 when the range is empty or a value is not a number
//   fillRange(input)                set --p on one range input from its own value, min and max
//   bindRanges(root)                fill every .ui-range under root now and on each input event; returns a function that undoes it

export function rangePercent(value, min = 0, max = 100) {
  const v = Number(value), lo = Number(min), hi = Number(max);
  if (![v, lo, hi].every(Number.isFinite) || hi <= lo) return 0;
  return Math.min(100, Math.max(0, (v - lo) / (hi - lo) * 100));
}

export function fillRange(input) {
  const p = rangePercent(input.value, input.min === "" ? 0 : input.min, input.max === "" ? 100 : input.max);
  input.style.setProperty("--p", `${+p.toFixed(3)}%`);
}

export function bindRanges(root = document) {
  const on = (e) => { if (e.target.matches?.(".ui-range")) fillRange(e.target); };
  root.querySelectorAll(".ui-range").forEach(fillRange);
  root.addEventListener("input", on);
  return () => root.removeEventListener("input", on);
}
