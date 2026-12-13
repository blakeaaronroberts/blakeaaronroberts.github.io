// quarto run scripts/test/efficiency.test.js
import { upsert } from "../efficiency-rows.js";
const ok = (c, m) => { if (!c) throw new Error("FAIL " + m); console.log("ok " + m); };
const hook = (tokens) => ({ id: "a1", agent: "a1", d: null, tokens });
const mine = { id: "T1", agent: "a1", d: 3, tokens: 20 };
let rows = upsert(upsert([], hook(10)), hook(15));
ok(rows.length === 1 && rows[0].tokens === 15, "repeat hook rows collapse");
rows = upsert(rows, mine);
ok(rows.length === 1 && rows[0].id === "T1", "scored row replaces hook row");
rows = upsert(rows, hook(30));
ok(rows.length === 1 && rows[0].d === 3 && rows[0].tokens === 30, "later hook keeps the score");
ok(upsert([{ id: "a1", d: null }], mine).length === 1, "old hook row without agent field is replaced");
ok(upsert(rows, { id: "X", d: 1 }).length === 2, "rows without agent append");
