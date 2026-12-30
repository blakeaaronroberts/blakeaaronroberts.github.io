// The outlines that ship with the tool, outline checking, and repeating sections.
import { expand, outlineProblems, parseOutline, PRESETS, presetById } from "../src/outline.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

Deno.test("the presets are valid outlines with unique ids", () => {
  eq(PRESETS.map((p) => p.id), ["system-doc", "block-doc", "jd1"]);
  for (const p of PRESETS) eq(outlineProblems(p), [], p.id);
  eq(presetById("jd1").id, "jd1"); eq(presetById("nope"), null);
  for (const p of PRESETS) { const ids = expand(p, { block: [{ key: "i1", name: "A" }, { key: "i2", name: "B" }] }).map((i) => i.id); eq(new Set(ids).size, ids.length, `${p.id} ids unique`); }
});

Deno.test("the system document follows the template: sections in order, prompts only as hints", () => {
  const items = expand(presetById("system-doc"));
  eq(items.map((i) => i.title), ["Table of contents", "Video link", "Team Member Work Distribution", "Engineering Requirements", "System Level Block Diagram", "System Description", "System Design Details and Validation", "Top Level Architecture", "System Design Details", "Block Design Documents List", "System Level Interface Validation Table", "Verification Process", "Future Recommendations", "References"]);
  for (const i of items) assert(!/[{}]/.test(i.title), `no brace in the title ${i.title}`);
  eq(items.find((i) => i.nodeId === "details-group").hasBody, false);
  eq(items.find((i) => i.nodeId === "toc").hasBody, false);
  eq(items.find((i) => i.nodeId === "architecture").depth, 2);
  assert(items.find((i) => i.nodeId === "video").hint.startsWith("Put the link"));
});

Deno.test("repeats expand once per instance, with names in the title and instance ids", () => {
  const items = expand(presetById("jd1"), { block: [{ key: "i1", name: "ADC", owner: "Ann" }, { key: "i2", name: "MCU", owner: "" }] });
  const titles = items.filter((i) => i.nodeId === "blocks").map((i) => i.title);
  eq(titles, ["Block 1: ADC (owner: Ann)", "Block 2: MCU (owner: [owner])"]);
  const kids = items.filter((i) => i.id.startsWith("details-group/blocks@i2/"));
  eq(kids.map((i) => i.nodeId), ["block-diagram", "description", "interfaces", "artifacts", "verification"]);
  eq(kids[0].depth, 3); eq(kids[0].instance.name, "MCU");
  eq(expand(presetById("jd1")).filter((i) => i.nodeId === "blocks").length, 0);
});

Deno.test("an outline with problems is refused with a plain message", () => {
  assert(outlineProblems(null).length); assert(outlineProblems({}).length);
  const ok = { format: "doc-outline/1", id: "x", name: "X", sections: [{ id: "a", title: "A" }] };
  eq(outlineProblems(ok), []);
  assert(outlineProblems({ ...ok, sections: [{ id: "a", title: "A" }, { id: "a", title: "B" }] })[0].includes("used twice"));
  assert(outlineProblems({ ...ok, sections: [{ id: "a b", title: "A" }] })[0].includes("id"));
  assert(outlineProblems({ ...ok, sections: [{ id: "a", title: "A", kind: "weird" }] })[0].includes("kind"));
  assert(outlineProblems({ ...ok, sections: [{ id: "a", title: "A", body: false }] })[0].includes("no body and no children"));
  assert(outlineProblems({ ...ok, sections: [{ id: "a", title: "A", repeat: { id: "r" } }, { id: "b", title: "B", repeat: { id: "r" } }] })[0].includes("twice"));
  eq(parseOutline("{").outline, null); assert(parseOutline("{").problems[0].includes("JSON"));
  eq(parseOutline(JSON.stringify(ok)).outline.id, "x");
});

Deno.test("the engine takes any outline given as data", () => {
  const custom = { format: "doc-outline/1", id: "lab", name: "Lab report", sections: [{ id: "intro", title: "Introduction", hint: "why" }, { id: "res", title: "Results", children: [{ id: "t", title: "Table", hint: "data" }], body: false }] };
  eq(expand(custom).map((i) => [i.id, i.depth, i.hasBody]), [["intro", 1, true], ["res", 1, false], ["res/t", 2, true]]);
});
