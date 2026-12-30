// What the tool offers the Export window.
import { dataProvider } from "../src/export-provider.js";
import { createSession } from "../src/state.js";
import { S } from "../src/strings.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const IDS = ["markdown", "latex", "json"];

Deno.test("export: Data only, three files, all ticked", async () => {
  const session = createSession(), wrote = [];
  session.addER({ statement: "The system shall weigh under 2 kg" });
  const p = dataProvider({ doc: () => session.doc, download: (name) => wrote.push(name) });
  eq(p.targets, { project: false, data: true, figures: false, hardware: false });
  eq(p.describe("data").items.map((i) => [i.id, i.checked, !!i.disabled]), IDS.map((id) => [id, true, false]));
  const { files } = await p.files("data", { items: IDS, values: {} });
  eq(files.map((f) => f.path), ["requirements.md", "requirements.tex", "requirements.json"]);
  assert(files.every((f) => f.size > 0), "sizes");
  const msg = await p.run("data", { items: ["latex"], values: {} }, () => {});
  eq(wrote, ["requirements.tex"]);
  assert(msg.includes("requirements.tex"), msg);
});

Deno.test("export: an empty document disables every item with the reason", () => {
  const session = createSession();
  const items = dataProvider({ doc: () => session.doc, download() {} }).describe("data").items;
  assert(items.every((i) => i.disabled && i.why === S.empty), "disabled");
});
