// The Export window's data: interfaces.json and interfaces.md. No DOM.
import { dataProvider } from "../src/export-provider.js";
import { toJson, toMarkdown } from "../src/exports.js";
import { createSession } from "../src/state.js";
import { STRINGS as S } from "../src/strings.js";
import { OUTSIDE } from "../../shared/src/design/index.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const filled = () => {
  const s = createSession();
  const id = s.addInterface({ from: OUTSIDE, to: "b1", type: "dcpwr" });
  const pid = s.addProperty(id, { name: "Vmax" });
  s.editProperty(id, pid, { value: "5 V" });
  return s;
};

Deno.test("toJson is the saved document; toMarkdown names the interface and lists its properties", () => {
  const s = filled();
  eq(JSON.parse(toJson(s.doc)), s.doc);
  const md = toMarkdown(s.doc);
  assert(md.startsWith("# "), "heading");
  assert(md.includes(s.doc.interfaces[0].id) && md.includes("5 V"), "id and value");
});

Deno.test("export: Data only, two files, all ticked", async () => {
  const s = filled(), wrote = [];
  const p = dataProvider({ doc: () => s.doc, download: (name) => wrote.push(name) });
  eq(p.targets, { project: false, data: true, figures: false, hardware: false });
  eq(p.describe("data").items.map((i) => [i.id, i.checked, !!i.disabled]), [["json", true, false], ["markdown", true, false]]);
  const { files } = await p.files("data", { items: ["json", "markdown"], values: {} });
  eq(files.map((f) => f.path), ["interfaces.json", "interfaces.md"]);
  assert(files.every((f) => f.size > 0), "sizes");
  const msg = await p.run("data", { items: ["json"], values: {} }, () => {});
  eq(wrote, ["interfaces.json"]);
  assert(msg.includes("interfaces.json"), msg);
});

Deno.test("export: an empty document disables every item with the reason", () => {
  const items = dataProvider({ doc: () => createSession().doc, download() {} }).describe("data").items;
  assert(items.every((i) => i.disabled && i.why === S.empty), "disabled");
});
