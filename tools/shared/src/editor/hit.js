// Ordered hit providers, shared by every editor. Pure: no DOM.
//
// A provider is `{ hits(doc, p, ctx), inBox(doc, box, ctx) }`, either optional. `hits` returns
// `{kind, id, d, ...}` items (`d` is the distance, when the kind has one). `inBox` returns
// `{group: [ids]}` for everything wholly inside the box. `ctx` is whatever the tool passes through
// (its symbol pack, cached geometry). Coordinates are the tool's own units.

/** Is p inside the box `{min: [x, y], max: [x, y]}`, edges included? */
export const within = (p, { min, max }) => p[0] >= min[0] && p[0] <= max[0] && p[1] >= min[1] && p[1] <= max[1];

/** Distance between two points. */
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/**
 * Things under p, most specific first: providers in the order given (their rank), and inside one
 * provider nearest first. The sort is stable, so equal distances keep the provider's own order, and
 * hits without a `d` keep it entirely.
 */
export function hitAt(providers, doc, p, ctx) {
  const out = [];
  for (const provider of providers) {
    if (!provider.hits) continue;
    out.push(...provider.hits(doc, p, ctx).slice().sort((a, b) => (a.d ?? 0) - (b.d ?? 0)));
  }
  return out;
}

/** Everything wholly inside a box: each provider's groups, merged (a group named twice is concatenated). */
export function inBoxOf(providers, doc, box, ctx) {
  const out = {};
  for (const provider of providers) {
    if (!provider.inBox) continue;
    for (const [group, ids] of Object.entries(provider.inBox(doc, box, ctx))) out[group] = [...(out[group] ?? []), ...ids];
  }
  return out;
}
