// DOCFIG2: document styles as options, and the embed config that limits styles, the default style and export formats.
import { configFromQuery, embedConfig, STYLE_IDS, STYLES } from "../src/styles.js";
import { compile, newDoc, parseDoc, serializeDoc, setStyle } from "../src/model.js";
import { PRESETS } from "../src/outline.js";
import { createSession } from "../src/state.js";
import { docProvider } from "../src/export-provider.js";
import { meta } from "../src/index.js";
import { fakeDocument } from "../../shared/test/shell-dom.js";
import { createView } from "../src/view.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

Deno.test("embedConfig: defaults offer everything", () => {
  const c = embedConfig();
  eq(c.styles, STYLE_IDS); eq(c.defaultStyle, "ieee"); eq(c.exports, ["project", "tex", "figures"]); eq(c.warnings, []);
});

Deno.test("embedConfig: limits, default, and safe fallbacks", () => {
  const c = embedConfig({ styles: ["corporate", "bogus", "article", "corporate"], defaultStyle: "article", exports: "tex" });
  eq(c.styles, ["corporate", "article"]); eq(c.defaultStyle, "article"); eq(c.exports, ["tex"]); eq(c.warnings.length, 1);
  const d = embedConfig({ styles: ["article"], defaultStyle: "ieee" });
  eq(d.defaultStyle, "article", "default not offered"); assert(d.warnings.length === 1);
  const e = embedConfig({ styles: [], exports: 42 });
  eq(e.styles, STYLE_IDS, "empty list"); eq(e.exports, ["project", "tex", "figures"], "not a list"); eq(e.warnings.length, 2);
  eq(embedConfig(null).styles, STYLE_IDS, "null config");
  eq(embedConfig({ styles: ["__proto__", "constructor"] }).styles, STYLE_IDS, "prototype names are not styles");
});

Deno.test("configFromQuery reads styles, style and exports", () => {
  eq(configFromQuery("?embed&styles=ieee,corporate&style=corporate&exports=tex,figures"),
    { styles: "ieee,corporate", defaultStyle: "corporate", exports: "tex,figures" });
  eq(configFromQuery(""), {});
  eq(meta.options.includes("styles") && meta.options.includes("defaultStyle") && meta.options.includes("exports"), true);
});

Deno.test("compile uses the document's style; IEEE is unchanged by default", () => {
  const doc = newDoc(PRESETS[0]);
  assert(compile(doc).tex.includes("\\documentclass[journal,onecolumn,11pt]{IEEEtran}"), "ieee default");
  const art = compile(setStyle(doc, "article")).tex;
  assert(art.includes("\\documentclass[11pt]{article}") && art.includes("\\raggedbottom") && !art.includes("IEEEtran}"), "article");
  const corp = compile(setStyle(doc, "corporate")).tex;
  assert(corp.includes("corpblue") && corp.indexOf("\\documentclass") < corp.indexOf("\\usepackage"), "corporate, class first");
  assert(!corp.includes("\\usepackage{xcolor}"), "corporate already loads xcolor");
  eq(setStyle(doc, "nope"), doc, "unknown style ignored");
  const back = parseDoc(serializeDoc(setStyle(doc, "corporate")));
  eq(back.style, "corporate", "style round-trips");
  eq(parseDoc(serializeDoc({ ...doc, style: "evil" })).style, undefined, "unknown style dropped on load");
});

Deno.test("session: style limited to what the embed offers; default applies", () => {
  const s = createSession({ config: embedConfig({ styles: ["article", "corporate"], defaultStyle: "corporate" }) });
  eq(s.style.id, "corporate");
  assert(s.result().tex.includes("corpblue"));
  s.setStyle("ieee"); eq(s.style.id, "corporate", "not offered");
  s.setStyle("article"); eq(s.style.id, "article"); assert(s.result().tex.includes("{article}"));
  s.undo(); eq(s.style.id, "corporate", "one Undo step");
  const t = createSession({ config: embedConfig({ styles: ["article"] }) });
  t.loadDocument({ ...t.doc, style: "corporate" });
  eq(t.style.id, "article", "a loaded style the embed does not offer falls back");
});

Deno.test("export provider offers only the configured formats", async () => {
  const s = createSession({ config: embedConfig({ exports: ["tex"] }) });
  const p = docProvider({ session: s, pngs: async () => [], download: () => {} });
  eq(p.targets.project, false); eq(p.targets.data, true);
  eq(p.describe("data").items.map((i) => i.id), ["tex"]);
  const files = await p.files("data", { items: ["tex", "figures", "project"] });
  eq(files.files.map((f) => f.path.endsWith(".tex")), [true]);
  const all = docProvider({ session: createSession({}), pngs: async () => [], download: () => {} });
  eq(all.targets.project, true); eq(all.describe("data").items.map((i) => i.id), ["tex", "figures"]);
});

let afters = 0;   // mountOutputActions places its buttons with output.after
function view(config) {
  const doc = fakeDocument(), make = doc.createElement;
  doc.createElement = (tag) => { const el = make(tag); Object.assign(el, { value: "", checked: false, after() { afters++; } }); return el; };
  globalThis.document = doc; globalThis.confirm = () => true;
  const session = createSession({ config }), root = doc.createElement("div");
  doc.body.append(root);
  return { session, root, v: createView(root, session, { doc }) };
}

Deno.test("view: Style picker lists only offered styles; hidden with one", () => {
  const a = view(embedConfig({ styles: ["ieee", "corporate"] }));
  const sel = a.root.querySelector('[data-fk="style"]');
  eq(sel.querySelectorAll("option").map((o) => o.value), ["ieee", "corporate"]);
  a.v.destroy();
  const b = view(embedConfig({ styles: ["article"] }));
  assert(!b.root.querySelector('.dg-front [data-fk="style"]'), "one style: no picker");
  b.v.destroy();
  assert(STYLES.ieee && STYLES.corporate);
});

Deno.test("view: Copy LaTeX follows the tex export option", () => {
  afters = 0;
  const a = view(embedConfig({ exports: ["project"] }));
  const n = afters;
  a.v.destroy();
  afters = 0;
  const b = view(embedConfig());
  const m = afters;
  b.v.destroy();
  assert(m > n, `copy buttons: with tex ${m}, without ${n}`);
});

Deno.test("mount: URL options apply only with ?embed", async () => {
  const { mount } = await import("../src/index.js");
  const doc = fakeDocument(), make = doc.createElement;
  doc.createElement = (tag) => { const el = make(tag); Object.assign(el, { value: "", checked: false, after() {} }); return el; };
  globalThis.document = doc;
  const run = async (search) => {
    globalThis.location = { search, hash: "" };
    const root = doc.createElement("div"); doc.body.append(root);
    const t = await mount(root, {}); const ids = t.session.config.styles; t.destroy(); return ids;
  };
  eq(await run("?styles=article"), STYLE_IDS, "standalone ignores URL");
  eq(await run("?embed&styles=article"), ["article"], "embed reads URL");
  delete globalThis.location;
});
