// The value a colour input shows. A hex colour is shown as it is; anything else takes the fallback when that is hex, else "",
// which the browser shows as black. Pure: the caller reads the page's ink role and passes it in.
const HEX = /^#[\da-f]{6}$/i;

/** The value for a colour input: `colour`, else `fallback`, when hex; otherwise "". */
export const pickerValue = (colour, fallback) => [colour, fallback].find((c) => HEX.test(c ?? "")) ?? "";
