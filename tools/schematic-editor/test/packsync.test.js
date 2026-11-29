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
  const inPack = index.elements.filter((e) => e.status === "approved").map(stem).sort();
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
