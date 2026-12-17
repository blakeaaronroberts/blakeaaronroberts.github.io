// Live requirement checker (ER6.2). check(statement) -> { empty, opener, flags, properties }. DOM-free.
// Hints only: "ok" reads "no problem found", never "proved". Never blocks.
import { S, STUDENT, REASON, EXPLAIN } from "./strings.js";
import { OPENERS, PROPERTIES } from "./model.js";
import { RULES, EXAMPLES, openerOf, measures } from "./rules.js";

// What only the student can judge, as questions (section "You check"). Order is fixed.
export const STUDENT_ITEMS = Object.keys(STUDENT).map((id) => ({ id, ask: STUDENT[id] }));

// Two sections: site = what this site checks (auto properties and flags); student = questions the site cannot answer.
const sectionsOf = (properties, flags) => ({
  site: { properties: properties.filter((p) => p.auto), flags },
  student: { items: STUDENT_ITEMS },
});

// ER8: each row also carries the standard's one-line explanation and one weak/strong example (from the first rule of that property).
const exampleOf = (id) => EXAMPLES[RULES.find((r) => r.property === id)?.example] ?? null;
const rowOf = (p, state, reason) => ({ id: p.id, label: p.label, auto: p.auto, state, reason, explain: EXPLAIN[p.id], example: exampleOf(p.id) });

// ctx.crCount: how many customer requirements the ER links to; omitted = not asked.
export function check(statement, ctx0 = {}) {
  const text = String(statement ?? "").trim().replace(/\s+/g, " ");
  if (!text) { const properties = PROPERTIES.map((p) => rowOf(p, "problem", p.ask)); return { empty: true, opener: null, flags: [], properties, sections: sectionsOf(properties, []) }; }
  const o = openerOf(text, OPENERS);
  const body = o ? o.rest : text;
  const ctx = { text, body, opener: o ? o.id : null, nums: measures(body) };
  const flags = [];
  for (const r of RULES) {
    const reason = r.reason(ctx);
    if (reason) flags.push({ rule: r.id, property: r.property, soft: !!r.soft, reason, example: EXAMPLES[r.example] });
  }
  if (ctx0.crCount === 0) flags.push({ rule: "crLink", property: "necessary", soft: true, reason: REASON.noCustomer, example: null });
  const properties = PROPERTIES.map((p) => {
    if (!p.auto) return rowOf(p, "ask", p.ask);
    const mine = flags.filter((f) => f.property === p.id);
    const hard = mine.find((f) => !f.soft);
    if (hard) return rowOf(p, "fix", hard.reason);
    if (mine.length) return rowOf(p, "hint", mine[0].reason);
    return rowOf(p, "ok", S.stateOk);
  });
  return { empty: false, opener: ctx.opener, flags, properties, sections: sectionsOf(properties, flags) };
}
