// L2.4: every on-screen string of the Setup and hold page. Unapproved (STR1): Blake edits them in strings.md.

export const UI = {
  name: "Setup and hold timing",
  intro: "Check a flip-flop to flip-flop path. Setup asks whether the data arrives early enough before the capturing clock edge; hold asks whether it stays put long enough after it. Use one time unit throughout (ps below).",
  inputs: "Timing",
  fields: {
    tc: ["Clock period Tc", "Time between clock edges."],
    tpcq: ["Clock to Q, max", "Slowest time from the clock edge to the flip-flop output changing."],
    tccq: ["Clock to Q, min", "Fastest time from the clock edge to the output changing."],
    tpd: ["Logic delay, max", "Slowest path through the logic between the flip-flops."],
    tcd: ["Logic delay, min", "Fastest path through the logic between the flip-flops."],
    tsetup: ["Setup time", "How long before the clock edge the data must be steady."],
    thold: ["Hold time", "How long after the clock edge the data must stay steady."],
    skew: ["Clock skew", "How much later the capturing clock arrives than the launching clock (negative if earlier). Later helps setup and hurts hold."],
  },
  setup: "Setup",
  hold: "Hold",
  slack: "Slack",
  pass: "Meets timing",
  fail: "Violates timing",
  minPeriod: "Least clock period",
  fmax: "Highest clock rate (1 / least period)",
  noLimit: "Setup sets no limit: the skew covers the whole path.",
  figure: "Timing figure",
  fig: { clk: "CLK", data: "D", setup: "setup", hold: "hold", change: "data may change", aria: "Clock and data waveforms with the setup and hold windows at the capturing clock edge" },
};

export const STEP = {
  setupNeed: "Setup needs: {tpcq} + {tpd} + {tsetup} - {skew} = {total}",
  setupSlack: "Setup slack: {tc} - {need} = {slack}",
  holdArrive: "Earliest new data: {tccq} + {tcd} = {total}",
  holdSlack: "Hold slack: {arrive} - {thold} - {skew} = {slack}",
};

export const ERRORS = {
  notNumber: "Enter a number in {field}.",
  negative: "{field} cannot be negative.",
  badPeriod: "The clock period must be more than 0.",
  minAboveMax: "A minimum delay cannot be larger than its maximum.",
};

export const fill = (text, params = {}) => String(text).replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m));
