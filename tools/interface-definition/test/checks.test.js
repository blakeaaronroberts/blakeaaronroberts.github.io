// The checker's rows: which property is marked for which flag.
import { interfaceRows, ROW_IDS } from "../src/checks.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const state = (rows, id) => rows.find((r) => r.id === id).state;

Deno.test("IF5: no interfaces: every property is a problem", () => {
  const rows = interfaceRows([], []);
  assert(rows.map((r) => r.id).join() === ROW_IDS.join() && ROW_IDS.length === 7);
  assert(rows.every((r) => r.state === "problem" && r.explain.length > 10));
});

Deno.test("IF5: a property is ok only when every interface passes it", () => {
  const ifs = [{ id: "I1", type: "" }, { id: "I2", type: "pwr" }];
  const rows = interfaceRows(ifs, [{ code: "no-how", interfaceId: "I2" }]);
  assert(state(rows, "type") === "problem" && state(rows, "how") === "problem");
  assert(state(rows, "ends") === "ok" && state(rows, "arrow") === "ok" && state(rows, "why") === "ok");
  const clean = interfaceRows([{ id: "I1", type: "pwr" }], []);
  assert(clean.every((r) => r.state === "ok"));
});

Deno.test("IF5: flag codes map to their property", () => {
  const f = (code) => state(interfaceRows([{ id: "I1", type: "x" }], [{ code, interfaceId: "I1" }]), { "missing-end": "ends", "unknown-block": "ends", "orphan-interface": "ers", "unknown-er": "ers", "no-value": "value", "few-properties": "value", "no-why": "why", "unknown-why": "why", "no-how": "how", "no-arrow": "arrow" }[code]);
  for (const c of ["missing-end", "unknown-block", "orphan-interface", "unknown-er", "no-value", "few-properties", "no-why", "unknown-why", "no-how", "no-arrow"]) assert(f(c) === "problem", c);
});
