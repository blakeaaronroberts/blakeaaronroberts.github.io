// HF1.3: the pinned symbol pack, the site's record of what it approved (APPROVED.json) and the Elements pane agree.
// A re-pin that changes the pack's statuses or its registry_sha without the copy script fails here, and so does a
// palette that shows "draft" on an element the pack calls approved (or the reverse). HF1.4: every sample figure
// still meets its pins in the pinned pack (no wire runs into a symbol or ends off a pin).

import { paletteSections } from "../src/categories.js";
import { endpoint, wireCorners } from "../src/doc.js";
import { assert, assertEquals, pack } from "./helpers.js";

const read = async (u) => JSON.parse(await Deno.readTextFile(new URL(u, import.meta.url)));
const index = pack.index;
const recorded = await read("../APPROVED.json");
const stem = (e) => e.json.replace(/\.json$/, "");

Deno.test("APPROVED.json records the pinned pack: tag, commit and registry_sha", async () => {
  const [tag, commit] = (await Deno.readTextFile(new URL("../symbol-pack/VERSION", import.meta.url))).trim().split(" ");
  assertEquals([recorded.tag, recorded.commit], [tag, commit], "APPROVED.json and VERSION name different pins");
  assert(/^[0-9a-f]{64}$/.test(index.registry_sha ?? ""), "the pack's index.json carries no registry_sha");
  assertEquals(recorded.registry_sha, index.registry_sha, "the pack's registry_sha differs from APPROVED.json");
});

Deno.test("the elements APPROVED.json lists are exactly the ones the pack marks approved", () => {
  const inPack = index.elements.filter((e) => e.status === "approved" && !e.derived).map(stem).sort();
  assertEquals(inPack, [...recorded.approved].sort());
});

Deno.test("the Elements pane shows draft on an element only if the pack says draft", () => {
  const status = new Map(index.elements.map((e) => [stem(e), e.status]));
  const seen = paletteSections(pack, ["full_adder", "decoder2to4", "mux2"]);
  const shown = seen.flatMap((s) => s.types);
  for (const s of seen) for (const t of s.types) {
    const isDraft = s.draft.includes(t), says = status.get(t);
    assert(isDraft === (says !== "approved"), `${t}: pane draft=${isDraft}, pack status ${says}`);
    if (recorded.approved.includes(t)) assert(!isDraft, `${t} is approved in APPROVED.json but the pane shows draft`);
  }
  assert(shown.length > 0);
});

Deno.test("superseded elements are hidden from the pane unless an open figure uses them", () => {
  const replaced = index.elements.filter((e) => e.superseded_by).map((e) => e.type);
  assert(replaced.length > 0);
  const plain = paletteSections(pack).flatMap((s) => s.types);
  for (const t of replaced) assert(!plain.includes(t), `${t} is shown without a figure using it`);
  const used = paletteSections(pack, replaced).flatMap((s) => s.types);
  for (const t of replaced) assert(used.includes(t), `${t} is hidden although a figure uses it`);
});

for (const name of ["full-adder", "full-adder-levels", "cla-chevron", "ripple-carry-blocks"]) {
  Deno.test(`sample figure ${name}: every wire starts and ends on a pin tip and leaves it outward`, async () => {
    const doc = await read(`../examples/${name}.json`);
    const problems = [];
    for (const w of doc.wires) {
      const a = endpoint(doc, pack, w.from), b = endpoint(doc, pack, w.to), c = wireCorners(doc, pack, w);
      if (!a || !b || !c) { problems.push(`${w.id}: an end names a pin the pack does not have`); continue; }
      for (let i = 1; i < c.length; i++) if (c[i][0] !== c[i - 1][0] && c[i][1] !== c[i - 1][1]) problems.push(`${w.id}: leg ${i} is not axis-aligned`);
      for (const [end, p, at, other] of [[w.from, a, c[0], c[1]], [w.to, b, c.at(-1), c.at(-2)]]) {
        if (p.kind !== "pin") continue;
        if (at[0] !== p.at[0] || at[1] !== p.at[1]) problems.push(`${w.id}: ${end} ends off its pin`);
        const d = [other[0] - at[0], other[1] - at[1]];
        if (d[0] * p.dir[0] + d[1] * p.dir[1] < 0) problems.push(`${w.id}: ${end} leaves into the symbol`);
      }
    }
    assertEquals(problems, []);
  });
}

Deno.test("every file in the index is found from its options, number and word stems alike", () => {
  const missed = index.elements.filter((e) => pack.stemOf({ type: e.type, params: e.variant }) !== stem(e)).map(stem);
  assertEquals(missed, []);
  assertEquals(pack.stemOf({ type: "d_flipflop", params: { edge: "falling" } }), "d_flipflop--edge-falling");
  assertEquals(pack.stemOf({ type: "register", params: { reset: "async-low", bits: 8 } }), "register--bits8--reset-async-low");
  assertEquals(pack.stemOf({ type: "register", params: { bits: 4, reset: "async-low" } }), "register--reset-async-low", "a listed default adds no suffix");
  assertEquals(pack.stemOf({ type: "d_flipflop", params: { edge: "rising" } }), "d_flipflop", "the default word of an unlisted option");
  assertEquals(pack.stemOf({ type: "and_gate", params: { n: 99 } }), "and_gate", "no such file: the type's own");
});

Deno.test("with nothing open, no tile and no option offers a draft file", () => {
  const status = new Map(index.elements.map((e) => [stem(e), e.status]));
  const shown = paletteSections(pack).flatMap((s) => s.types);
  assert(index.elements.some((e) => e.status === "draft" && !e.variant?.n), "the pack holds drafts");
  for (const type of shown) {
    assertEquals(status.get(type), "approved", type);
    const params = pack.parametersOf(type);
    // every combination the popover would let through
    let picks = [{}];
    for (const q of params) picks = picks.flatMap((p) => q.values.map((v) => (v === q.default ? p : { ...p, [q.name]: v })));
    for (const p of picks) if (pack.offers(type, p)) assertEquals(status.get(pack.stemOf({ type, params: p })), "approved", `${type} ${JSON.stringify(p)}`);
    for (const q of params) for (const v of q.values) if (v !== q.default) assertEquals(status.get(pack.stemOf({ type, params: { [q.name]: v } })), "approved", `${type} ${q.name}=${v}`);
  }
});

Deno.test("a draft type or variant an open figure uses is offered, and no other draft", () => {
  assertEquals(pack.statusOf("summing_junction"), "draft");
  assertEquals(pack.parametersOf("summing_junction"), []);
  const used = [{ type: "summing_junction", params: { s1: "minus" } }];
  const s = paletteSections(pack, ["summing_junction"]);
  assert(s.some((x) => x.types.includes("summing_junction") && x.draft.includes("summing_junction")));
  assertEquals(pack.parametersOf("summing_junction", used), [{ name: "s1", default: "plus", values: ["plus", "minus"] }]);
  assert(pack.offers("summing_junction", { s1: "minus" }, used));
  assert(!pack.offers("summing_junction", { s2: "plus" }, used));
  assert(pack.offers("summing_junction", {}, used), "the default of a type the figure uses");
  assert(!pack.offers("summing_junction", {}));
  assert(!pack.offers("rom", { addr_bits: 8, bits: 16 }), "the pack has no file for this combination");
  assert(!pack.offers("d_flipflop", { edge: "falling" }));
  assert(pack.offers("d_flipflop", { edge: "falling" }, [{ type: "d_flipflop", params: { edge: "falling" } }]));
});

Deno.test("SYM1: symbols-v0.6.1 lamp parts are on the palette and the inductor offers an iron core", async () => {
  const { addElement, newDoc } = await import("../src/doc.js");
  const { drawing } = await import("../src/export.js");
  const shown = paletteSections(pack).flatMap((s) => s.types);
  for (const t of ["terminal_open", "fluorescent_tube", "fluorescent_tube_2pin", "inductor"]) {
    assert(shown.includes(t), t);
    assertEquals(pack.statusOf(t), "approved", t);
  }
  assertEquals(pack.parametersOf("inductor"), [{ name: "core", default: "air", values: ["air", "iron"] }]);
  assert(pack.offers("inductor", { core: "iron" }));
  assertEquals(pack.stemOf({ type: "inductor", params: { core: "iron" } }), "inductor--core-iron");
  const r = addElement(newDoc(), pack, "inductor", [0, 0], 0, { core: "iron" });
  const doc = r.doc ?? r;
  const el = doc.elements.at(-1);
  assertEquals(el.params?.core, "iron");
  const svg = JSON.stringify(drawing(doc, pack));
  assert(svg.length > 0, "the iron-core inductor draws");
});
