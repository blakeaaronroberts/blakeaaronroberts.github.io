// PLAN1 step 4: the pure interface model (tools/shared/src/design/interface.js) and what the tool takes from it.
import * as D from "../../shared/src/design/interface.js";
import { interfaceName } from "../../shared/src/design/index.js";
import { OUTSIDE, SYSTEM, addInterface, addProperty, newInterfaceSet, problems } from "../../shared/src/design/index.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

const withProps = (n) => {
  let { set, id } = addInterface(newInterfaceSet(), { type: "dcpwr", from: OUTSIDE, to: "b1", erIds: ["R1"] });
  for (let k = 0; k < n; k++) ({ set } = addProperty(set, id, { name: `p${k}`, value: "1", why: { kind: "er", ref: "R1", text: "" }, how: { kinds: ["datasheet"], text: "" } }));
  return { set, id };
};
const diagram = (props) => ({ format: "block-diagram/0.5", blocks: [{ id: "b1", name: "CPU" }, { id: "b2", name: "Mem" }], edges: [{ id: "e1", from: { block: "b1" }, to: { block: "b2" }, label: { text: "CPU_Mem_bus" }, props }] });

Deno.test("setInterface changes ends and ER ids, keeps the input, drops unknown fields", () => {
  const { set, id } = withProps(0);
  const next = D.setInterface(set, id, { type: "usb", to: SYSTEM, erIds: ["R2", "R2"], bogus: 1 });
  eq(next.interfaces[0].type, "usb"); eq(next.interfaces[0].to, SYSTEM); eq(next.interfaces[0].erIds, ["R2"]);
  assert(!("bogus" in next.interfaces[0]), "unknown field kept");
  eq(set.interfaces[0].type, "dcpwr", "input changed");
  eq(problems(next), []);
  let threw = false; try { D.setInterface(set, "I9", {}); } catch { threw = true; }
  assert(threw, "unknown id");
});

Deno.test("setProperty and removeProperty; a removed property id is not reused", () => {
  const { set, id } = withProps(2);
  const edited = D.setProperty(set, id, "P1", { value: "5 V", why: { kind: "block", ref: "b2", text: "" } });
  eq(edited.interfaces[0].properties.map((p) => p.value), ["5 V", "1"]);
  const cut = D.removeProperty(edited, id, "P2");
  eq(cut.interfaces[0].properties.map((p) => p.id), ["P1"]);
  eq(addProperty(cut, id, {}).id, "P3");
  eq(set.interfaces[0].properties[0].value, "1", "input changed");
});

Deno.test("boundary names the two system interface kinds", () => {
  eq([D.boundary({ from: OUTSIDE, to: "b1" }), D.boundary({ from: "b1", to: OUTSIDE }), D.boundary({ from: "b1", to: "b2" })], ["in", "out", null]);
  eq(interfaceName({ from: OUTSIDE, to: "b1", type: "dcpwr" }, null), "outside_b1_dcpwr");
  eq(interfaceName({ from: "b1", to: OUTSIDE, type: "comm" }, null), "b1_outside_comm");
});

Deno.test("fromArrows moves arrow props onto an interface and links the arrow", () => {
  const r = D.fromArrows(diagram({ Vmax: "5.25V", Vmin: "4.4V" }));
  eq(r.links, [{ arrowId: "e1", interfaceId: "I1" }]);
  eq(r.set.interfaces[0].properties.map((p) => [p.name, p.value]), [["Vmax", "5.25V"], ["Vmin", "4.4V"]]);
  eq(r.set.interfaces[0].type, "bus");
  eq(D.fromArrows(null).set.interfaces, [], "not a diagram: nothing");
});

Deno.test("arrowsDiffer: same props agree, changed props differ", () => {
  assert(!D.arrowsDiffer(diagram({ a: "1" }), diagram({ a: "1" })));
  assert(D.arrowsDiffer(diagram({ a: "1" }), diagram({ a: "2" })));
});

Deno.test("interfaceFlags: under three properties is flagged; three complete ones are not", () => {
  const two = withProps(2), three = withProps(3);
  assert(D.interfaceFlags(two.set).some((f) => f.code === "few-properties" && f.interfaceId === "I1"));
  eq(D.interfaceFlags(three.set).map((f) => f.code), []);
});

Deno.test("interfaceFlags: missing value, why and how are flagged on the property; verification is not shown", () => {
  let { set, id } = withProps(3);
  set = D.setProperty(set, id, "P1", { value: "", why: null, how: null });
  const f = D.interfaceFlags(set).filter((x) => x.at === "P1").map((x) => x.code).sort();
  eq(f, ["no-how", "no-value", "no-why"]);
  assert(!D.interfaceFlags(set).some((x) => x.code === "unverified"));
});

Deno.test("interfaceFlags: a system interface with no ER is an orphan; ER ids are checked only when the ER document is given", () => {
  let { set, id } = withProps(3);
  set = D.setInterface(set, id, { erIds: [] });
  assert(D.interfaceFlags(set).some((f) => f.code === "orphan-interface"));
  set = D.setInterface(set, id, { erIds: ["R7"] });
  assert(!D.interfaceFlags(set).some((f) => f.code === "unknown-er"), "no ER document: not checked");
  const reqs = { customers: [{ id: "C1", text: "x" }], requirements: [{ id: "R1", customerId: "C1", statement: "s" }] };
  assert(D.interfaceFlags(set, { requirements: reqs }).some((f) => f.code === "unknown-er"));
});
