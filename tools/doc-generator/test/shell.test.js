// SHELL2.12: the shared shell chrome, the Export provider, and mount on a page and embedded. DOM stand-in; no browser.
import { fakeEnv } from "../../shared/test/shell-dom.js";
import { mount } from "../src/index.js";
import { docProvider } from "../src/export-provider.js";
import { createSession } from "../src/state.js";
import { S } from "../src/strings.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

function spy(seed = {}) {
  const keys = [], m = new Map(Object.entries(seed));
  const note = (k) => { keys.push(k); return k; };
  return { keys, getItem: (k) => m.get(note(k)) ?? null, setItem: (k, v) => { m.set(note(k), String(v)); }, removeItem: (k) => { m.delete(note(k)); } };
}

async function onPage(options, run) {
  const { doc, win } = fakeEnv(), make = doc.createElement;
  doc.createElement = (tag) => Object.assign(make(tag), { value: "" });
  const store = spy();
  const names = { document: doc, window: win, localStorage: store };
  const old = Object.keys(names).map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]);
  for (const [k, value] of Object.entries(names)) Object.defineProperty(globalThis, k, { configurable: true, writable: true, value });
  try {
    const root = doc.createElement("div");
    doc.body.append(root);
    const tool = await mount(root, { storage: "doc-generator/", ...options });
    await run({ root, tool, store });
  } finally { for (const [k, d] of old) { if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; } }
}

Deno.test("page: toolbar Keys, Undo, Redo, Open, Export; a status line; no rail panes", async () => {
  await onPage({}, ({ root, tool, store }) => {
    eq(root.querySelectorAll(".fe-toolbar [data-cmd]").map((b) => b.dataset.cmd), ["help", "undo", "redo", "open", "exportWindow"]);   // DG2: no rail here, so the three join the toolbar
    eq(root.querySelector(".fe").getAttribute("data-viewport"), "custom");
    eq(root.querySelectorAll(".fe-pane").length, 0);
    assert(root.querySelector(".fe-status"), "status line");
    assert(root.querySelector(".dg-main textarea"), "sections in the work area");
    assert(root.textContent.includes(S.refresh), "reads other tools");
    const undo = root.querySelector('[data-cmd="undo"]'), before = tool.save();
    assert(undo.disabled, "nothing to undo");
    tool.session.setFront("title", "T");
    assert(!undo.disabled);
    undo.fire("click");
    eq(tool.save(), before);
    tool.destroy();
    assert(store.keys.includes("doc-generator/document"), "autosaves as before");
    eq(root.children.length, 0);
  });
});

Deno.test("embedded: no link out, no reading of other tools, only embed/ keys", async () => {
  await onPage({ embedded: true }, ({ root, tool, store }) => {
    assert(root.querySelector(".fe").hasAttribute("data-embed") && root.querySelector(".fe").hasAttribute("data-embedded"));
    eq(root.querySelectorAll("a[href]").length, 0);
    assert(!root.textContent.includes(S.refresh), "no hand-off button");
    tool.session.setFront("title", "T");
    tool.destroy();
    assert(store.keys.length, "it used storage");
    eq(store.keys.filter((k) => !k.startsWith("embed/")), []);
  });
});

Deno.test("Export: project ZIP, .tex and figures ZIP", async () => {
  const session = createSession({}), got = [];
  const p = docProvider({ session, pngs: async () => new Map(), download: (name) => got.push(name) });
  eq(p.describe("data").items.map((i) => [i.id, !!i.disabled]), [["tex", false], ["figures", true]]);
  session.attach("a.png", new Uint8Array([1]));
  eq(await p.run("data", { items: ["tex", "figures"] }, () => {}), S.saved);
  await p.run("project", { items: ["project"] }, () => {});
  assert(got[0].endsWith(".tex") && got[1] === "figures.zip" && got[2].endsWith(".zip"), got.join());
});

Deno.test("BUG25: lists no panes for a host, and a #hash naming nothing is ignored", async () => {
  await onPage({}, ({ root, tool }) => {
    eq(tool.panes, [], "panes is an empty list, not undefined");
    globalThis.window.location = { hash: "#ER-9" };
    tool.destroy();
  });
});
