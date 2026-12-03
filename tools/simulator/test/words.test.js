// Words in the display (SIM1.5): the bits the engine simulates (model-v0.17.0 and v0.18.0) are shown as one word in the log
// and the grid. The expected lines are worked out by hand.
import { coverageText, logLines, logText, notYetText } from "../src/log.js";
import { inputWords, isOutputSignal, showChange, showWord, signalWords } from "../src/words.js";
import { run } from "../src/scenario.js";
import { assert, assertEquals } from "./fixtures.js";

const read = (rel) => JSON.parse(Deno.readTextFileSync(new URL(`../examples/${rel}`, import.meta.url)));

Deno.test("words are found among the engine's bit signals and ports named X_0 ...; scalars and gaps are not words", () => {
  const words = signalWords(["sum.0", "sum.1", "sum.2", "adder1.S_0", "adder1.S_1", "Q_0", "Q_1", "Cout", "n_g2", "lone.0", "gap_0", "gap_2", "v.0", "v.2"]);
  assertEquals(words.map((w) => [w.label, w.bits]), [
    ["sum[2:0]", ["sum.0", "sum.1", "sum.2"]], ["adder1.S[1:0]", ["adder1.S_0", "adder1.S_1"]], ["Q[1:0]", ["Q_0", "Q_1"]],
  ]);
  assertEquals(["U1.Q", "U1.S_0", "sum.0", "A_0", "Cout"].map(isOutputSignal), [true, true, false, false, false]);
});

Deno.test("a word of inputs is a run of X_0 ... in the input list, in order; apart or out of order they stay bits", () => {
  assertEquals(inputWords(["A_0", "A_1", "A_2", "Cin", "B_0", "B_1"]).map((w) => [w.label, w.last]), [["A[2:0]", 2], ["B[1:0]", 5]]);
  assertEquals(inputWords(["A_0", "Cin", "A_1"]), []);
  assertEquals(inputWords(["A_1", "A_0"]), []);
});

Deno.test("a word is shown in binary and hex, a hex digit unknown where any of its four bits is, Z where all four float", () => {
  assertEquals(showWord("0101"), "0101 (0x5)");
  assertEquals(showWord("11111010"), "11111010 (0xFA)");
  assertEquals(showWord("101"), "101 (0x5)");
  assertEquals(showWord("XX0X"), "XX0X (0xX)");
  assertEquals(showWord("ZZZZ1001"), "ZZZZ1001 (0xZ9)");
  assertEquals(showChange("0011", "0101"), "0011 -> 0101  (0x3 -> 0x5)");
});

Deno.test("the adder's log has one line per word: S[3:0] XXXX -> 0111 for 3 + 4, then 0111 -> 1111 for 9 + 6", () => {
  const r = run(read("ripple_adder_4bit.json"), read("ripple_adder_4bit.scenario.json"));
  const lines = logText(logLines(r.trace)).split("\n");
  assert(lines.includes("t=0  S[3:0]   XXXX -> 0111  (0xX -> 0x7)"), lines.join("\n"));
  assert(lines.includes("t=1  S[3:0]   0111 -> 1111  (0x7 -> 0xF)"), lines.join("\n"));
  assert(lines.includes("t=2  Cout     0 -> 1"), "a one-bit signal is still one bit");
  assert(!lines.some((l) => /S_\d|\.\d /.test(l.split("  ")[1] ?? "")), "no bit signals are listed on their own");
  // 1 + 2 + ... each word line at most once per instant
  const t1 = lines.filter((l) => l.startsWith("t=1  S[3:0]"));
  assertEquals(t1.length, 1);
});

Deno.test("the filter finds a word by its name or by a bit's name", () => {
  const r = run(read("ripple_adder_4bit.json"), read("ripple_adder_4bit.scenario.json"));
  const names = (match) => new Set(logLines(r.trace, { match }).filter((l) => l.kind === "change").map((l) => l.text.split(/\s+/)[1]));
  assertEquals([...names("S[")], ["S[3:0]"]);
  assertEquals([...names("S_2")], ["S[3:0]"]);
  assertEquals([...names("Cout")], ["Cout"]);
});

Deno.test("element outputs show only when asked: adder1.S[3:0] appears with signals: all, and as a word", () => {
  const r = run(read("ripple_adder_4bit.json"), read("ripple_adder_4bit.scenario.json"));
  const text = logText(logLines(r.trace, { signals: "all" }));
  assert(/adder1\.S\[3:0\]\s+XXXX -> 0111/.test(text), text);
  assert(!/adder1\.S/.test(logText(logLines(r.trace))), "not in the default log");
});

Deno.test("the standing line names what does not simulate", () => {
  const text = notYetText();
  for (const type of ["alu", "encoder", "multiplier", "divider", "adder_chevron", "cla_adder", "prefix_adder"]) assert(text.includes(type), type);
  assert(text.includes("decoder wider than 1 bit") && text.includes("params.trace"), text);
  assertEquals(coverageText([]), "Every element in this circuit simulates.");
});
