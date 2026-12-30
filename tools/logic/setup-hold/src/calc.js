// L2.4: setup and hold timing between two flip-flops, and the figure of it. No DOM.
// Same unit throughout (the page says ps). Skew is the capture clock arriving late (positive) or early (negative).
//   setup: tpcq + tpd + tsetup - skew <= Tc          hold: tccq + tcd >= thold + skew
// So a late capture clock helps setup and hurts hold.

/** Slacks, the least period, the highest clock rate (1 / period) and the working as steps ({ key, params }).
 * When skew covers the whole path, setup sets no limit: minPeriod is 0 and fmax is Infinity. */
export function timing({ tc, tpcq, tccq, tpd, tcd, tsetup, thold, skew }) {
  const setupNeed = tpcq + tpd + tsetup - skew;
  const minPeriod = Math.max(setupNeed, 0);
  const setupSlack = tc - setupNeed;
  const holdArrive = tccq + tcd;
  const holdSlack = holdArrive - thold - skew;
  return {
    setupNeed, setupSlack, setupOk: setupSlack >= 0,
    holdArrive, holdSlack, holdOk: holdSlack >= 0,
    minPeriod, fmax: minPeriod > 0 ? 1 / minPeriod : Infinity,
    steps: [
      { key: "setupNeed", params: { tpcq, tpd, tsetup, skew, total: setupNeed } },
      { key: "setupSlack", params: { tc, need: setupNeed, slack: setupSlack } },
      { key: "holdArrive", params: { tccq, tcd, total: holdArrive } },
      { key: "holdSlack", params: { arrive: holdArrive, thold, skew, slack: holdSlack } },
    ],
  };
}

const FIELDS = ["tc", "tpcq", "tccq", "tpd", "tcd", "tsetup", "thold", "skew"];
/** Text fields to numbers, or { error, field }. Everything is 0 or more but skew; the period is above 0; a minimum delay is at most its maximum. */
export function readNumbers(raw) {
  const out = {};
  for (const f of FIELDS) {
    const t = String(raw[f] ?? "").trim();
    const v = t === "" ? NaN : Number(t);
    if (!Number.isFinite(v)) return { error: "notNumber", field: f };
    if (v < 0 && f !== "skew") return { error: "negative", field: f };
    out[f] = v;
  }
  if (out.tc <= 0) return { error: "badPeriod", field: "tc" };
  if (out.tccq > out.tpcq) return { error: "minAboveMax", field: "tccq" };
  if (out.tcd > out.tpd) return { error: "minAboveMax", field: "tcd" };
  return out;
}

const n2 = (v) => String(Math.round(v * 100) / 100);

/**
 * The figure: clock edge 0 launches, edge 1 captures at Tc + skew. Data changes after the launch edge between
 * the earliest (tccq + tcd) and latest (tpcq + tpd) arrival. Setup window ends and hold window begins at the capture edge.
 * Colours are the figure theme's tokens (var(--fig-*)); `label` supplies the words.
 */
export function timingFigure(r, p, label = {}) {
  const L = { clk: "CLK", data: "D", setup: "setup", hold: "hold", change: "data may change", aria: "Timing figure", ...label };
  const W = 640, H = 230, x0 = 60, x1 = W - 30;
  const span = Math.max(p.tc + Math.abs(p.skew), r.setupNeed, r.holdArrive, p.tpcq + p.tpd) * 1.15 || 1;
  const X = (t) => x0 + (t / span) * (x1 - x0);
  const cap = p.tc + p.skew;
  const late = p.tpcq + p.tpd, early = r.holdArrive;
  const ink = "var(--fig-ink)", muted = "var(--fig-muted)";
  const clk = (hi, lo) => `M${n2(x0)} ${lo}H${n2(X(0))}V${hi}H${n2(X(p.tc / 2))}V${lo}H${n2(X(p.tc))}V${hi}H${n2(X(p.tc + p.tc / 2 > span ? span : p.tc + p.tc / 2))}`;
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${L.aria}" font-family="var(--fig-font, sans-serif)" font-size="12">`,
    `<rect width="${W}" height="${H}" fill="var(--fig-background)"/>`,
    `<text x="8" y="50" fill="${ink}">${L.clk}</text>`,
    `<path d="${clk(30, 60)}" fill="none" stroke="${ink}" stroke-width="1.5"/>`,
    // data row: stable before the earliest change, uncertain until the latest, stable after
    `<text x="8" y="150" fill="${ink}">${L.data}</text>`,
    `<path d="M${n2(x0)} 130H${n2(X(early))}" fill="none" stroke="${ink}" stroke-width="1.5"/>`,
    `<rect x="${n2(X(early))}" y="130" width="${n2(Math.max(X(late) - X(early), 1))}" height="30" fill="var(--fig-shade)" stroke="${muted}"/>`,
    `<path d="M${n2(X(late))} 160H${n2(x1)}" fill="none" stroke="${ink}" stroke-width="1.5"/>`,
    // setup window before the capture edge, hold window after it
    `<rect x="${n2(X(cap - p.tsetup))}" y="100" width="${n2(X(p.tsetup) - x0)}" height="14" fill="var(--fig-accent)" opacity="0.55"/>`,
    `<rect x="${n2(X(cap))}" y="100" width="${n2(X(p.thold) - x0)}" height="14" fill="var(--fig-high)" opacity="0.55"/>`,
    `<line x1="${n2(X(cap))}" y1="22" x2="${n2(X(cap))}" y2="175" stroke="${muted}" stroke-dasharray="4 3"/>`,
    `<line x1="${n2(X(0))}" y1="22" x2="${n2(X(0))}" y2="175" stroke="${muted}" stroke-dasharray="4 3"/>`,
    `<text x="${n2(X(cap - p.tsetup))}" y="96" fill="${ink}" text-anchor="start">${L.setup}</text>`,
    `<text x="${n2(X(cap))}" y="128" fill="${ink}" text-anchor="start" dx="2" dy="-18">${L.hold}</text>`,
    `<text x="${n2((X(early) + X(late)) / 2)}" y="178" fill="${muted}" text-anchor="middle">${L.change}</text>`,
    `<text x="${n2(x0)}" y="205" fill="${muted}">Tc = ${n2(p.tc)}, skew = ${n2(p.skew)}</text>`,
    `</svg>`,
  ];
  return parts.join("");
}
