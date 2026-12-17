// WB3d: Open in FSM Editor (Workbench host): a machine circuit lands in the FSM tab; others are refused with a sentence; no storage write before the hand-off.
import { circuitOf } from "../../fsm-editor/src/circuit.js";
import { fromFsm } from "../../fsm-editor/src/index.js";
import { fsmOfCircuit, fsmOfSv, fsmPageUrl, openInFsm, STRINGS } from "../src/tofsm.js";
import { KEY, take } from "../../shared/src/handoff.js";

const assert = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => assert(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);
const detector = async () => JSON.stringify(circuitOf(fromFsm(JSON.parse(await Deno.readTextFile(new URL("../../shared/src/logic/model/examples/fsm/detector_1011.json", import.meta.url))))));
const store = () => { const m = new Map(); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };
const host = (over = {}) => { const log = { said: [], loaded: [], shown: 0, went: 0 }; return { log, h: { inPlace: true, load: (t) => { log.loaded.push(t); }, show: () => log.shown++, stash: () => true, go: () => log.went++, say: (m, e) => log.said.push([m, !!e]), ...over } }; };

Deno.test("a detector_1011 circuit is read as a machine and loads in the FSM tab", async () => {
  const c = await detector(), read = fsmOfCircuit(c);
  assert(read.text, `read: ${read.error}`);
  const fsm = JSON.parse(read.text);
  eq(fsm.schema, "fsm/0.1", "schema"); assert(fsm.states.length >= 4, "states");
  const { log, h } = host();
  assert(await openInFsm(c, h), "handed over");
  eq([log.loaded.length, log.shown, log.went], [1, 1, 0], "loaded and shown in place, no page change");
});

Deno.test("a circuit that is not a state machine is refused with a sentence; nothing loads, shows or is stored", async () => {
  const comb = JSON.stringify({ format: "circuit/0.4", id: "x", elements: [], wires: [] });
  for (const bad of [comb, "not json", "", "   "]) {
    const s = store(), { log, h } = host({ stash: (e) => { s.setItem(KEY, "x"); return true; } });
    assert(!(await openInFsm(bad, h)), "refused");
    eq([log.loaded.length, log.shown, log.went, s.m.size], [0, 0, 0, 0], "nothing happened");
    assert(log.said.length === 1 && log.said[0][1] && log.said[0][0].length > 10, `worded refusal: ${JSON.stringify(log.said)}`);
  }
  eq(fsmOfCircuit("nope").error, "This is not a circuit file.", "not json");
});

Deno.test("with no FSM tab the circuit is stashed for the FSM page and read once; in place writes no hand-off", async () => {
  const c = await detector(), s = store(), at = Date.now();
  const inplace = host({ stash: () => { s.setItem(KEY, "x"); return true; } });
  await openInFsm(c, inplace.h);
  eq(s.m.size, 0, "in place: store untouched");
  const { log, h } = host({ inPlace: false, stash: ({ format, text }) => { s.setItem(KEY, JSON.stringify({ format, text, at })); return true; } });
  assert(await openInFsm(c, h), "handed over");
  eq([log.loaded.length, log.went], [0, 1], "page change");
  assert(take(s, at)?.format === "circuit", "page reads it"); eq(take(s, at), null, "read once");
  const refuse = host({ inPlace: false, stash: () => false });
  assert(!(await openInFsm(c, refuse.h)) && refuse.log.said[0][0] === STRINGS.noStorage && refuse.log.went === 0, "storage refused: said, no page change");
});

Deno.test("a refusal from the tab itself is shown and the tab is not selected", async () => {
  const { log, h } = host({ load: () => ({ cannotShow: "not-a-state-machine", message: "This is not a state machine: x" }) });
  assert(!(await openInFsm(await detector(), h)), "refused"); eq(log.shown, 0, "not shown"); eq(log.said[0][0], "This is not a state machine: x", "said");
});

Deno.test("fsmPageUrl: the FSM page on the same site with ?handoff", () => {
  eq(fsmPageUrl("https://x.test/site/tools/workbench/?domain=digital").href, "https://x.test/site/tools/fsm-editor/?handoff=1", "subpath");
  eq(fsmPageUrl("https://x.test/tools/workbench/").href, "https://x.test/tools/fsm-editor/?handoff=1", "root");
});

// FSM2.14: a selected SystemVerilog source (this tool's own text) hands over like a circuit.
import { toSv } from "../../fsm-editor/src/sv.js";
const svOf = async () => toSv(fromFsm(JSON.parse(await Deno.readTextFile(new URL("../../shared/src/logic/model/examples/fsm/detector_1011.json", import.meta.url)))));

Deno.test("SV source: read as a machine and loaded in the FSM tab", async () => {
  const sv = await svOf(), read = fsmOfSv(sv);
  assert(read.text, `read: ${read.error}`); eq(JSON.parse(read.text).schema, "fsm/0.1", "schema");
  const { log, h } = host();
  assert(await openInFsm({ sv }, h), "handed over");
  eq([log.loaded.length, log.shown, log.went], [1, 1, 0], "in place");
});

Deno.test("SV source with no FSM tab: stashed as a circuit for the FSM page", async () => {
  const sv = await svOf(), got = [];
  const { log, h } = host({ inPlace: false, stash: (e) => { got.push(e); return true; } });
  assert(await openInFsm({ sv }, h), "handed over");
  eq([got[0].format, log.went], ["circuit", 1], "circuit stashed, page change");
  assert(!fsmOfCircuit(got[0].text).error, "the page can read it");
});

Deno.test("SV that is not a machine, or empty, is refused with a sentence; nothing happens", async () => {
  for (const sv of ["module m; endmodule", "", "  "]) {
    const { log, h } = host({ stash: () => { throw new Error("stashed"); } });
    assert(!(await openInFsm({ sv }, h)), "refused");
    eq([log.loaded.length, log.shown, log.went], [0, 0, 0], "nothing happened");
    assert(log.said.length === 1 && log.said[0][1] && log.said[0][0].length > 10, `worded: ${JSON.stringify(log.said)}`);
  }
  eq(fsmOfSv("").error, STRINGS.noSv, "empty sentence");
});

Deno.test("BUG35: a complete machine builds a circuit for the Workbench; an incomplete one gives a sentence", async () => {
  const { circuitOfFsmText } = await import("../src/tofsm.js");
  const fsm = await Deno.readTextFile(new URL("../../shared/src/logic/model/examples/fsm/detector_1011.json", import.meta.url));
  const r = circuitOfFsmText(fsm, { id: "wb" });
  assert(r.text, `built: ${r.error}`);
  const c = JSON.parse(r.text);
  eq(c.id, "wb", "id kept"); assert(c.elements.length > 4, "elements");
  assert(fsmOfCircuit(r.text).text, "the circuit reads back as a machine (round trip)");
  const bad = circuitOfFsmText(JSON.stringify({ ...JSON.parse(fsm), transitions: [] }));
  assert(bad.error && !bad.text, "incomplete machine refused with a sentence");
  assert(circuitOfFsmText("not json").error, "bad text refused");
});

Deno.test("BUG35b: JK and an incomplete machine are refused with a sentence the FSM tab can show", async () => {
  const { circuitOfFsmText } = await import("../src/tofsm.js");
  const fsm = JSON.parse(await Deno.readTextFile(new URL("../../shared/src/logic/model/examples/fsm/detector_1011.json", import.meta.url)));
  assert(circuitOfFsmText(JSON.stringify(fsm)).text, "the base machine builds");
  const jk = circuitOfFsmText(JSON.stringify(fsm), { flipflop: "jk" });
  assert(/JK flip-flop has no circuit symbol/.test(jk.error ?? ""), String(jk.error));
  const bad = circuitOfFsmText(JSON.stringify({ ...fsm, transitions: fsm.transitions.slice(1) }));
  assert(!!bad.error && !bad.text, "an incomplete machine has no circuit");
});
