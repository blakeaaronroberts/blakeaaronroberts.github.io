// The live checker: each rule against its weak and strong examples.
import { check } from "../src/check.js";
import { EXAMPLES } from "../src/rules.js";
import { PROPERTIES } from "../src/model.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const rules = (s, soft = false) => check(s).flags.filter((f) => soft || !f.soft).map((f) => f.rule);
const has = (s, r) => assert(rules(s, true).includes(r), `${s} should flag ${r}, got ${rules(s, true)}`);
const lacks = (s, r) => assert(!rules(s, true).includes(r), `${s} should not flag ${r}`);

Deno.test("ER8: empty statement lists all nine properties as problem found, each explained", () => {
  const c = check("  ");
  assert(c.empty && c.flags.length === 0 && c.properties.length === 9 && c.properties.every((p) => p.state === "problem" && p.explain.length > 10));
});

Deno.test("property labels are 29148:2018 and manual ones stay prompts", () => {
  const c = check("The system shall respond within 200 ms.");
  assert(c.properties.length === 9);
  for (const id of ["necessary", "feasible", "correct"]) assert(c.properties.find((p) => p.id === id).state === "ask", id);
  assert(c.properties.find((p) => p.id === "verifiable").state === "ok");
  assert(c.properties.find((p) => p.id === "verifiable").reason === "no problem found");
  assert(PROPERTIES.filter((p) => !p.auto).map((p) => p.id).join() === "necessary,feasible,correct");
});

Deno.test("openers", () => {
  for (const s of ["The system shall respond within 200 ms.", "the SYSTEM must  respond within 200 ms.", "9 out of 10 users shall complete setup in under 5 minutes."]) lacks(s, "opener");
  has("The system will respond within 200 ms.", "opener");
  has("It should be quick.", "opener");
  assert(check("The system must be small.").opener === "must");
});

Deno.test("vague words", () => {
  has("The system shall be fast.", "vague");
  has("The system shall be user-friendly.", "vague");
  lacks("The system shall respond within 200 ms.", "vague");
  lacks("The system shall be breakfast ready in 5 minutes.", "vague"); // whole word only
});

Deno.test("comparatives need a reference", () => {
  has("The system must be bigger.", "comparative");
  has("The system must be bigger than the old one.", "comparative");
  lacks("The system must be smaller than 4 in x 3 in.", "comparative");
});

Deno.test("units and numbers", () => {
  has("The system shall run for 8.", "unit");
  lacks("The system shall run for 8 hours.", "unit");
  lacks("The system can transmit at least 100'.", "unit");
  lacks("The system shall hold -46.64C or lower.", "unit");
  has("The system shall run for hours.", "number");
  has("The system shall be accurate.", "noMeasure");
  lacks("The system shall use 802.11 channels.", "unit"); // identifier, not a value
});

Deno.test("users opener needs a time", () => {
  has("9 out of 10 users shall like it.", "usersTime");
  lacks("9 out of 10 users shall complete setup in under 5 minutes.", "usersTime");
  lacks("9 out of 10 users shall like it.", "noMeasure");
});

Deno.test("compound (singular)", () => {
  has("The system shall log and upload data.", "compound");
  has("The system shall log data and the system shall upload it.", "compound");
  has("The system must store or send data.", "compound");
  has("The system must log data, and it must upload data.", "compound");
});

Deno.test("compound false-positive guards", () => {
  for (const s of ["The system shall show red and blue lights.", "The system shall report temperature and pressure.", "The system shall run between 5 and 10 V.", "The system shall be 4 or 5 mm thick."]) lacks(s, "compound");
  has("The system shall show red and blue lights.", "andOr"); // soft hint only
  lacks("The system shall run between 5 and 10 V.", "andOr");
  assert(!rules("The system shall show red and blue lights.").includes("andOr"), "soft hints are not hard flags");
  const c = check("The system shall show red and blue lights within 1 s.");
  assert(c.properties.find((p) => p.id === "singular").state === "hint");
});

Deno.test("how, not what", () => {
  has("The system must use an 802.11 router.", "how");
  lacks("The system must connect to a local network.", "how");
});

// One test per example pair: weak trips its rule, strong does not.
const PAIRS = { vague: "vague", vagueDoc: "vague", comparative: "comparative", unit: "unit", number: "number", noMeasure: "noMeasure",
  users: "opener", usersTime: "usersTime", compound: "compound", how: "how", howShort: "how", opener: "opener" };
for (const [key, rule] of Object.entries(PAIRS)) {
  Deno.test(`example pair: ${key}`, () => {
    const { weak, strong } = EXAMPLES[key];
    has(weak, rule);
    if (key !== "compound") lacks(strong, rule); // compound strong is two sentences; each is checked below
  });
}
Deno.test("compound strong sentences are clean", () => {
  for (const s of ["The system shall log data.", "The system shall upload data."]) lacks(s, "compound");
});
Deno.test("testable pair is an author prompt, not auto-flagged as fixable", () => {
  const { weak, strong } = EXAMPLES.testable;
  assert(!rules(weak).includes("vague"));
  assert(rules(strong).filter((r) => r !== "opener").length === 0, `strong flags ${rules(strong)}`);
});
