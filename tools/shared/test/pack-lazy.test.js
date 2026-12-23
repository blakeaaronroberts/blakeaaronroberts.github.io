// PERF2: the symbol pack parses an element's SVG on first use, not at load; a missing SVG is logged, not silently blank.
import { loadPack } from "../src/editor/symbols/pack.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const base = new URL("../../schematic-editor/symbol-pack/", import.meta.url);
const read = (p) => Deno.readTextFile(new URL(p, base));

Deno.test("PERF2: loading parses only the buffer's source (not_gate); other symbols parse on first get", async () => {
  const pack = await loadPack(read);
  assert(pack.svgs.parsed === 1, `parsed at load: ${pack.svgs.parsed}`);
  pack.svgs.get("and_gate");
  assert(pack.svgs.parsed === 2, `after and_gate: ${pack.svgs.parsed}`);
  pack.svgs.get("and_gate");
  assert(pack.svgs.parsed === 2, "a second get does not parse again");
});

Deno.test("PERF2: the mirrored copy of a mux is derived on first get, not at load", async () => {
  const pack = await loadPack(read);
  const before = pack.svgs.parsed;
  assert(pack.svgs.has("mux--mirrored") === true, "mirrored copy is known");
  assert(pack.svgs.parsed === before, "has() does not parse");
  pack.svgs.get("mux--mirrored");
  assert(pack.svgs.parsed === before + 1, "get() derives and parses the mux once");
});

Deno.test("PERF2: drawStem logs when a placed element's SVG is missing, and stays silent when present", async () => {
  const pack = await loadPack(read);
  const logged = [];
  const orig = console.error;
  console.error = (...a) => logged.push(a.join(" "));
  try {
    const missing = pack.drawStem({ type: "no_such_symbol", params: {} });
    assert(missing === "no_such_symbol", "returns the stem");
    assert(logged.length === 1 && /no_such_symbol/.test(logged[0]), `logs the missing stem: ${logged.length}`);
    pack.drawStem({ type: "and_gate", params: {} });
    assert(logged.length === 1, "a present SVG is not logged");
  } finally { console.error = orig; }
});
