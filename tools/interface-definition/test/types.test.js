// IF2: the type list matches Blake's document; presets fill properties.
import { PRESETS, TYPES, typeInfo } from "../src/types.js";
import { createConfig } from "../src/config.js";
import { createEditor } from "../../shared/src/editor/editor.js";
import * as D from "../../block-diagram/src/index.js";
import { page } from "./dom.js";
import { sample } from "./sample.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

Deno.test("the type list is the document's, with distinct codes", () => {
  eq(TYPES.map((t) => t.code), ["dcpwr", "acpwr", "usrin", "usrout", "comm", "rf", "asig", "dsig", "smech", "dmech", "sw", "envin", "envout", "data", "other"]);
  eq(TYPES.map((t) => t.name), ["DC Power", "AC Power", "User Input", "User Output", "Wired Communications", "Wireless Communications", "Analog Signal", "Digital Signal",
    "Static Mechanical Connection", "Dynamic Mechanical Connection", "Software Download", "Environmental Input", "Environmental Output", "Data", "Other"]);
  eq(new Set(TYPES.map((t) => t.code)).size, TYPES.length);
});

Deno.test("common and possible properties", () => {
  eq(typeInfo("dcpwr").common.map((x) => x.name), ["Vmin", "Vmax", "Inominal", "Ipeak"]);
  eq(typeInfo("dcpwr").common[0].description, "The minimum voltage that may be applied to the interface.");
  eq(typeInfo("dcpwr").possible.map((x) => x.name), ["Start-up time", "frequency range of noise", "specific charging profile"]);
  eq(typeInfo("acpwr").common.map((x) => x.name), ["Vnominal", "Inominal", "Ipeak"]);
  eq(typeInfo("acpwr").possible.map((x) => x.name), ["Power Factor", "Frequency (hard to test)"]);
  eq(typeInfo("comm").possible.map((x) => x.name), ["Protocol", "Logic Level (Voltage)", "Datarate"]);
  eq(typeInfo("other").possible, []);
});

Deno.test("UART is filed under comm", () => eq(PRESETS.find((x) => x.id === "uart").type, "comm"));

function mounted() {
  const p = page(), config = createConfig();
  const ed = createEditor(p.root, config, { actions: false, className: "bd" });
  ed.load("block-diagram", D.serialize(sample().doc));
  return { config, ed };
}

Deno.test("a preset sets the type (name from_to_type, one Undo step) and fills the properties", () => {
  const { config, ed } = mounted(), s = sample(), sel = { block: [], edge: [s.internal] };
  ed.commit(config.onField(ed.doc, "preset", "usb", sel));
  eq(D.edge(ed.doc, s.internal).label.text, "CPU_Mem_dcpwr");
  const pane = config.pane(ed.doc, sel);
  eq(pane.values["prop:Vmin"], "4.4V"); eq(pane.values["prop:Vmax"], "5.25V");
  assert(ed.undo()); assert(!ed.undo());
});

Deno.test("picking a type names the edge; a property edit is kept in the edge and is one Undo step", () => {
  const { config, ed } = mounted(), s = sample(), sel = { block: [], edge: [s.internal] };
  ed.commit(config.onField(ed.doc, "type", "smech", sel));
  eq(D.edge(ed.doc, s.internal).label.text, "CPU_Mem_smech");
  const doc = ed.doc;
  ed.commit(config.onField(doc, "prop:Screw type", "M3", sel));
  eq(D.edge(ed.doc, s.internal).props["Screw type"], "M3");
  eq(config.pane(ed.doc, sel).values["prop:Screw type"], "M3");
  eq(config.pane(ed.doc, { block: [], edge: [s.up] }).values["prop:Screw type"] ?? "", "");
  assert(ed.undo()); eq(D.edge(ed.doc, s.internal).props, {});
});

Deno.test("properties persist: save then load into a fresh editor keeps them", () => {
  const { config, ed } = mounted(), s = sample(), sel = { block: [], edge: [s.internal] };
  ed.commit(config.onField(ed.doc, "preset", "usb", sel));
  const text = ed.save("block-diagram");
  const again = mounted();
  again.ed.load("block-diagram", text);
  eq(D.edge(again.ed.doc, s.internal).props, D.edge(ed.doc, s.internal).props);
  eq(again.config.pane(again.ed.doc, sel).values["prop:Vmin"], "4.4V");
  const files = config.exports.projectFiles(ed.doc, { cache: new Map() });
  eq(D.parse(files[0].data).edges.find((e) => e.id === s.internal).props.Vmax, "5.25V");
});

Deno.test("the pane lists common properties first, possible ones in a closed group", () => {
  const { config, ed } = mounted(), s = sample(), sel = { block: [], edge: [s.internal] };
  ed.commit(config.onField(ed.doc, "type", "dcpwr", sel));
  const html = config.pane(ed.doc, sel).html;
  assert(html.indexOf("Vmin") < html.indexOf("<details") && html.indexOf("<details") < html.indexOf("Start-up time"));
  assert(!html.includes("<details open"));
});
