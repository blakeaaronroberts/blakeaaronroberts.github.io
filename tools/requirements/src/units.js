// ECE units for the measure dropdown (ER7). DOM-free. Groups of [symbol, name]; the symbol is what the sentence shows.
export const UNIT_GROUPS = [
  ["Time", [["ns", "nanosecond"], ["us", "microsecond"], ["ms", "millisecond"], ["s", "second"], ["min", "minute"], ["h", "hour"], ["ps", "picosecond"], ["days", "day"], ["years", "year"]]],
  ["Frequency", [["Hz", "hertz"], ["kHz", "kilohertz"], ["MHz", "megahertz"], ["GHz", "gigahertz"], ["rpm", "revolutions per minute"], ["sps", "samples per second"], ["bps", "bits per second"], ["kbps", "kilobits per second"], ["Mbps", "megabits per second"], ["Gbps", "gigabits per second"]]],
  ["Voltage", [["uV", "microvolt"], ["mV", "millivolt"], ["V", "volt"], ["kV", "kilovolt"], ["V rms", "volt rms"], ["V pk-pk", "volt peak to peak"], ["dBV", "decibel volt"]]],
  ["Current", [["nA", "nanoampere"], ["uA", "microampere"], ["mA", "milliampere"], ["A", "ampere"], ["kA", "kiloampere"]]],
  ["Power and energy", [["nW", "nanowatt"], ["uW", "microwatt"], ["mW", "milliwatt"], ["W", "watt"], ["kW", "kilowatt"], ["dBm", "decibel milliwatt"], ["J", "joule"], ["mJ", "millijoule"], ["Wh", "watt-hour"], ["mAh", "milliampere-hour"]]],
  ["Resistance, capacitance, inductance", [["mOhm", "milliohm"], ["Ohm", "ohm"], ["kOhm", "kilohm"], ["MOhm", "megohm"], ["pF", "picofarad"], ["nF", "nanofarad"], ["uF", "microfarad"], ["F", "farad"], ["nH", "nanohenry"], ["uH", "microhenry"], ["mH", "millihenry"], ["H", "henry"], ["S", "siemens"]]],
  ["Ratio and gain", [["%", "percent"], ["ppm", "parts per million"], ["dB", "decibel"], ["dBc", "decibel relative to carrier"], ["dBFS", "decibel full scale"], ["V/V", "volt per volt"], ["V/us", "volt per microsecond"], ["dB/decade", "decibel per decade"], ["bits", "bits"], ["LSB", "least significant bit"], ["ENOB", "effective number of bits"], ["degrees", "degree of phase"], ["rad", "radian"]]],
  ["Temperature and environment", [["C", "degree Celsius"], ["K", "kelvin"], ["F deg", "degree Fahrenheit"], ["C/W", "degree Celsius per watt"], ["% RH", "percent relative humidity"], ["g", "g-force"], ["m/s2", "metre per second squared"]]],
  ["Length, mass and area", [["nm", "nanometre"], ["um", "micrometre"], ["mm", "millimetre"], ["cm", "centimetre"], ["m", "metre"], ["mil", "thousandth of an inch"], ["mm2", "square millimetre"], ["g mass", "gram"], ["kg", "kilogram"]]],
  ["Data and logic", [["bit", "bit"], ["B", "byte"], ["kB", "kilobyte"], ["MB", "megabyte"], ["GB", "gigabyte"], ["cycles", "clock cycle"], ["gates", "logic gate"], ["LUTs", "look-up table"], ["ops/s", "operations per second"], ["errors/bit", "bit error rate"], ["packets", "packet"], ["frames/s", "frames per second"]]],
  ["Field and signal", [["T", "tesla"], ["mT", "millitesla"], ["V/m", "volt per metre"], ["A/m", "ampere per metre"], ["nV/rtHz", "noise density, nanovolt per root hertz"], ["pA/rtHz", "noise density, picoampere per root hertz"], ["dBuV", "decibel microvolt"], ["lm", "lumen"], ["lux", "lux"]]],
  ["Count", [["units", "units"], ["channels", "channels"], ["pins", "pins"], ["layers", "board layers"], ["ports", "ports"]]],
];
/** Every listed unit symbol, in one list. */
export const UNITS = UNIT_GROUPS.flatMap(([, list]) => list.map(([v]) => v));
// The groups to show, plus the current value as its own option when it is not a listed unit (an old requirement keeps its text).
export function unitGroups(current = "") {
  const c = String(current ?? "").trim();
  return c && !UNITS.includes(c) ? [["Current value", [[c, c]]], ...UNIT_GROUPS] : UNIT_GROUPS;
}
export const CONDITION_LEADS = ["when", "if", "while", "after", "before", "during", "unless"];
export const TIME_LEADS = ["within", "every", "after", "before", "for", "at least", "at most"];
/** The lead words to offer for a "time" or "condition" part, with the current one first when it is not listed. */
export const leadsFor = (kind, current = "") => {
  const base = kind === "time" ? TIME_LEADS : CONDITION_LEADS, c = String(current ?? "").trim();
  return c && !base.includes(c) ? [c, ...base] : base;
};
