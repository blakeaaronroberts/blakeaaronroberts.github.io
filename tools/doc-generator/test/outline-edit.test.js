// Every outline edit returns a new, checked outline or a plain reason, and never changes its input.
import { addSection, moveSection, nextId, removeSection, renameSection, reset, setAutofill, setHint, setKind, setRepeat, setBody, setFrontFields, locate } from "../src/outline-edit.js";
import { expand, outlineProblems, parseOutline, PRESETS } from "../src/outline.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const small = () => ({ format: "doc-outline/1", id: "x", name: "X", sections: [{ id: "a", title: "A" }, { id: "b", title: "B", children: [{ id: "c", title: "C" }] }, { id: "d", title: "D" }] });
const order = (o) => expand(o).map((i) => `${i.depth}${i.id}`);

Deno.test("stricter checks: adapter, one references, depth, ids", () => {
  const o = small();
  assert(outlineProblems({ ...o, sections: [{ id: "a", title: "A", autofill: "zzz" }] })[0].includes("autofill"));
  assert(outlineProblems({ ...o, sections: [{ id: "a", title: "A", kind: "references" }, { id: "b", title: "B", kind: "references" }] })[0].includes("only one"));
  assert(outlineProblems({ ...o, sections: [{ id: "__proto__", title: "A" }] }).length);
  assert(outlineProblems({ ...o, nextId: -1 }).length);
  let n = { id: "n6", title: "6" };
  for (let i = 5; i >= 1; i--) n = { id: `n${i}`, title: `${i}`, children: [n] };
  assert(outlineProblems({ ...o, sections: [n] })[0].includes("deep"));
  for (const p of PRESETS) eq(outlineProblems(p), [], p.id);
});

Deno.test("add, rename, hint, kind, autofill, repeat, body", () => {
  let r = addSection(small(), null, 1); eq(r.id, "s1"); eq(order(r.outline), ["1a", "1s1", "1b", "2b/c", "1d"]);
  r = addSection(r.outline, "b"); eq(r.id, "s2"); eq(order(r.outline).slice(2, 5), ["1b", "2b/c", "2b/s2"]);
  const o = r.outline;
  eq(expand(renameSection(o, "a", "Intro").outline)[0].title, "Intro");
  assert(renameSection(o, "a", "  ").error); assert(renameSection(o, "zz", "x").error.includes("no section"));
  eq(expand(setHint(o, "a", "why").outline)[0].hint, "why");
  eq(expand(setHint(setHint(o, "a", "why").outline, "a", "").outline)[0].hint, "");
  eq(expand(setKind(o, "a", "references").outline)[0].kind, "references"); assert(setKind(o, "a", "weird").error);
  eq(expand(setAutofill(o, "a", "er").outline)[0].autofill, "er"); assert(setAutofill(o, "a", "nope").error);
  eq(expand(setRepeat(o, "a", { id: "r", label: "R" }).outline, { r: [{ key: "i1", name: "N" }] })[0].id, "a@i1");
  eq(expand(setBody(o, "b", false).outline).find((i) => i.nodeId === "b").hasBody, false);
  assert(setBody(o, "a", false).error.includes("no body"));   // a heading with no children
  eq(o.sections[0].title, "A", "input untouched");
  assert(setFrontFields(o, [{ key: "title", label: "T" }]).outline.front.length === 1);
  assert(setFrontFields(o, [{ key: "a b", label: "T" }]).error);
});

Deno.test("nextId never reuses an id, even after removal", () => {
  let r = addSection(small()); const o2 = removeSection(r.outline, "s1").outline;
  eq(nextId(o2), "s2"); eq(addSection(o2).id, "s2");
  eq(nextId({ ...small(), sections: [{ id: "s9", title: "x" }] }), "s10");
});

Deno.test("move: reorder, nest, un-nest, refuse into itself and past depth", () => {
  const o = small();
  eq(order(moveSection(o, "d", null, 0).outline), ["1d", "1a", "1b", "2b/c"]);
  eq(order(moveSection(o, "a", null, 2).outline), ["1b", "2b/c", "1d", "1a"]);   // index counted without the moved node
  eq(order(moveSection(o, "a", "b", 0).outline), ["1b", "2b/a", "2b/c", "1d"]);
  eq(order(moveSection(o, "c", null, 1).outline), ["1a", "1c", "1b", "1d"]);   // b loses children, still has a body
  assert(moveSection(o, "b", "c").error.includes("itself")); assert(moveSection(o, "b", "b").error);
  let n = { id: "n5", title: "5" };
  for (let i = 4; i >= 1; i--) n = { id: `n${i}`, title: `${i}`, children: [n] };
  const deep = { ...o, sections: [n, { id: "z", title: "Z" }] };
  assert(moveSection(deep, "z", "n5").error.includes("deep"));
});

Deno.test("remove refuses the last section and leaves a childless parent as a section with a body", () => {
  eq(order(removeSection(small(), "c").outline), ["1a", "1b", "1d"]);
  eq(order(removeSection(small(), "b").outline), ["1a", "1d"]);
  assert(removeSection({ ...small(), sections: [{ id: "a", title: "A" }] }, "a").error.includes("at least one"));
  const hd = { ...small(), sections: [{ id: "g", title: "G", body: false, children: [{ id: "k", title: "K" }] }, { id: "a", title: "A" }] };
  assert(removeSection(hd, "k").error.includes("no body"));
});

Deno.test("every op on every preset round-trips through parseOutline", () => {
  for (const p of PRESETS) {
    let o = p;
    const steps = [(x) => addSection(x, null, 1), (x) => renameSection(x, x.sections[0].id, "Renamed"), (x) => setHint(x, x.sections[0].id, "h"), (x) => moveSection(x, x.sections[0].id, null, 2)];
    for (const f of steps) { const r = f(o); assert(!r.error, `${p.id}: ${r.error}`); o = r.outline; }
    eq(parseOutline(JSON.stringify(o)).problems, [], p.id);
    eq(JSON.stringify(p).includes("Renamed"), false, "preset untouched");
  }
});

Deno.test("random op sequences keep outlines valid or refuse", () => {
  let seed = 7; const rnd = (n) => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % n;
  for (const p of PRESETS) {
    let o = JSON.parse(JSON.stringify(p));
    for (let i = 0; i < 150; i++) {
      const ids = []; const w = (l) => l.forEach((n) => { ids.push(n.id); n.children && w(n.children); }); w(o.sections);
      const id = ids[rnd(ids.length)], other = rnd(3) ? ids[rnd(ids.length)] : null;
      const r = [() => addSection(o, other, rnd(4)), () => removeSection(o, id), () => moveSection(o, id, other, rnd(4)), () => renameSection(o, id, `t${i}`), () => setBody(o, id, rnd(2) ? false : undefined), () => setKind(o, id, ["text", "toc", "references"][rnd(3)])][rnd(6)]();
      assert(r.error || r.outline, "result");
      if (r.outline) { eq(outlineProblems(r.outline), [], `${p.id} step ${i}`); o = r.outline; } else assert(typeof r.error === "string");
    }
  }
});

Deno.test("reset gives a fresh copy of the preset", () => {
  const o = reset({ origin: { preset: "jd1" } }); eq(o.id, "jd1"); o.name = "changed"; eq(reset({ origin: { preset: "jd1" } }).name === "changed", false);
  eq(reset({}).id, "system-doc"); eq(reset({ origin: { preset: "nope" } }), null);
});

Deno.test("scenario: add, nest, move, remove then expand", () => {
  let o = small();
  o = addSection(o, null, 0, "Zero").outline;          // s1 first
  o = moveSection(o, "a", "s1").outline;               // a under s1
  o = moveSection(o, "c", null, 1).outline;            // c top-level after s1
  o = removeSection(o, "d").outline;
  eq(order(o), ["1s1", "2s1/a", "1c", "1b"]);
  assert(locate(o, "a").depth === 2);
});
