// BUG45: the symbol pack load survives a read that fails now and then, and never has more than 8 reads in flight.
import { steadyReader } from "../src/editor/symbols/pack.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const now = () => Promise.resolve();

Deno.test("BUG45: a read that fails twice then succeeds is retried", async () => {
  let n = 0;
  const read = steadyReader(async () => { if (++n < 3) throw new Error("dropped"); return "ok"; }, { wait: now });
  assert(await read("register_file.svg") === "ok" && n === 3);
});
Deno.test("BUG45: a read that always fails is reported after three tries", async () => {
  let n = 0;
  const read = steadyReader(async () => { n++; throw new Error("HTTP 503"); }, { wait: now });
  let err; try { await read("x"); } catch (e) { err = e; }
  assert(err?.message === "HTTP 503" && n === 3);
});
Deno.test("BUG45: at most 8 reads at once, all complete", async () => {
  let live = 0, peak = 0;
  const read = steadyReader(async (p) => { peak = Math.max(peak, ++live); await new Promise((r) => setTimeout(r, 1)); live--; return p; }, { wait: now });
  const out = await Promise.all(Array.from({ length: 60 }, (_, i) => read(`f${i}`)));
  assert(out.length === 60 && out[59] === "f59" && peak <= 8 && peak > 1, `peak ${peak}`);
});
