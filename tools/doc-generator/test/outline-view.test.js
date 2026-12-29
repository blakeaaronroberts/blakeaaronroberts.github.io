// DOM tests of the edit-outline UI (DG2.3), on the shared DOM stand-in. No browser.
import { fakeDocument } from "../../shared/test/shell-dom.js";
import { createView } from "../src/view.js";
import { createSession } from "../src/state.js";
import { expand, outlineProblems, PRESETS } from "../src/outline.js";
import { S, fill } from "../src/strings.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

let asked = [], answer = true;
function setup(outline) {
  const doc = fakeDocument(), make = doc.createElement;
  doc.createElement = (tag) => {
    const el = make(tag);
    Object.assign(el, { value: "", checked: false, after() {} });
    el.focus = () => { doc.activeElement = el; };
    return el;
  };
  globalThis.document = doc;
  asked = []; answer = true;
  globalThis.confirm = (t) => (asked.push(t), answer);
  const session = createSession({});
  if (outline) session.use(outline);
  const root = doc.createElement("div");
  doc.body.append(root);
  createView(root, session);
  const all = (fk) => root.querySelectorAll(`[data-fk="${fk}"]`);
  const get = (fk) => { const el = all(fk)[0]; assert(el, `no control ${fk}`); return el; };
  const click = (fk) => { const el = get(fk); assert(!el.disabled, `${fk} is disabled`); el.focus(); el.fire("click"); };
  const type = (fk, v) => { const el = get(fk); el.focus(); el.value = v; el.fire("input"); el.fire("change"); };
  const pick = (fk, v) => { const el = get(fk); el.focus(); el.value = v; el.fire("change"); };
  const check = (fk, v) => { const el = get(fk); el.focus(); el.checked = v; el.fire("change"); };
  const key = (fk, k) => { const el = get(fk); el.focus(); return el.fire("keydown", { key: k, altKey: true }); };
  const focused = () => doc.activeElement?.closest("[data-fk]")?.getAttribute("data-fk");
  const ids = () => expand(session.outline, session.doc.repeats).map((i) => `${i.depth}${i.nodeId}`);
  return { doc, root, session, all, get, click, type, pick, check, key, focused, ids };
}
const tiny = { format: "doc-outline/1", id: "t", name: "T", front: [{ key: "title", label: "Title" }, { key: "authors", label: "Authors" }], sections: [{ id: "a", title: "A" }, { id: "b", title: "B" }] };
const open = (o = tiny) => { const t = setup(o); t.click("mode"); return t; };

Deno.test("edit mode toggles; the writing view is unchanged when off", () => {
  const t = setup(tiny);
  eq(t.all("title:a").length, 0);
  t.click("mode");
  eq(t.get("mode").getAttribute("aria-pressed"), "true");
  eq(t.get("title:a").value, "A");
  eq(t.focused(), "mode");
  t.click("mode");
  eq(t.all("title:a").length, 0);
  assert(t.root.querySelectorAll("textarea").some((x) => x.getAttribute("aria-label") === fill(S.fieldLabel, { title: "A" })));
});

Deno.test("add section and subsection, focus on the new title", () => {
  const t = open();
  t.click("add:a");
  eq(t.ids(), ["1a", "1s1", "1b"]); eq(t.focused(), "title:s1");
  t.click("addsub:b");
  eq(t.ids(), ["1a", "1s1", "1b", "2s2"]); eq(t.focused(), "title:b/s2");
  t.click("add-end");
  eq(t.ids(), ["1a", "1s1", "1b", "2s2", "1s3"]);
});

Deno.test("rename and hint: one Undo step per field, focus kept, empty title refused", () => {
  const t = open();
  const el = t.get("title:a");
  el.focus(); el.value = "In"; el.fire("input"); el.value = "Intro"; el.fire("input"); el.fire("change");
  assert(t.get("title:a") === el, "typing does not rebuild");
  eq(t.session.outline.sections[0].title, "Intro");
  t.type("hint:a", "why");
  eq(t.session.outline.sections[0].hint, "why");
  t.session.undo(); eq(t.session.outline.sections[0].hint, undefined);
  t.session.undo(); eq(t.session.outline.sections[0].title, "A");
  t.type("title:a", "  ");
  eq(t.session.outline.sections[0].title, "A"); eq(t.get("title:a").value, "A");
});

Deno.test("reorder, indent, outdent by buttons keep focus", () => {
  const t = open();
  assert(t.get("up:a").disabled); assert(t.get("in:a").disabled); assert(t.get("out:a").disabled);
  t.click("down:a"); eq(t.ids(), ["1b", "1a"]); eq(t.focused(), "title:a");   // Down is now disabled
  t.click("up:a"); eq(t.ids(), ["1a", "1b"]); eq(t.focused(), "title:a");
  t.click("in:b"); eq(t.ids(), ["1a", "2b"]);
  t.click("out:a/b"); eq(t.ids(), ["1a", "1b"]); eq(t.focused(), "title:b");
});

Deno.test("keyboard only: Alt+arrows on a title move and nest, focus stays on the title", () => {
  const t = open();
  t.key("title:b", "ArrowUp"); eq(t.ids(), ["1b", "1a"]); eq(t.focused(), "title:b");
  t.key("title:b", "ArrowDown"); eq(t.ids(), ["1a", "1b"]);
  const e = t.key("title:b", "ArrowRight"); eq(t.ids(), ["1a", "2b"]); assert(e.prevented);
  eq(t.focused(), "title:a/b");
  t.key("title:a/b", "ArrowLeft"); eq(t.ids(), ["1a", "1b"]); eq(t.focused(), "title:b");
  t.key("title:a", "ArrowLeft"); eq(t.ids(), ["1a", "1b"]);
});

Deno.test("remove: confirm only when text would go to Removed text", () => {
  const t = open();
  t.click("add:a"); t.click("remove:s1");
  eq(asked, []); eq(t.ids(), ["1a", "1b"]); eq(t.focused(), "title:b");
  t.session.setBody("a", "words");
  answer = false; t.click("remove:a"); eq(asked, [S.confirmRemove]); eq(t.ids(), ["1a", "1b"]);
  answer = true; t.click("remove:a"); eq(t.ids(), ["1b"]);
  eq(t.session.doc.orphans.map((o) => o.body), ["words"]);
});

Deno.test("options disclosure: kind, heading only, autofill, repeat, starter; stays open", () => {
  const t = open();
  const d = t.get("options:a"); assert(!d.open);
  d.open = true; d.fire("toggle");
  t.pick("auto:a", "er"); eq(t.session.outline.sections[0].autofill, "er");
  assert(t.get("options:a").open, "stays open");
  eq(t.focused(), "auto:a");
  t.type("starter:a", "Start"); eq(t.session.outline.sections[0].starter, "Start");
  t.pick("kind:a", "references"); eq(t.session.outline.sections[0].kind, "references");
  t.pick("kind:a", "text"); eq(t.session.outline.sections[0].kind, undefined);
  t.check("repeat:a", true); eq(t.session.outline.sections[0].repeat.id, "r-a");
  t.type("replabel:a", "Blocks"); eq(t.session.outline.sections[0].repeat.label, "Blocks");
  t.check("repeat:a", false); eq(t.session.outline.sections[0].repeat, undefined);
  t.check("nobody:a", true);   // no children: refused
  eq(t.session.outline.sections[0].body, undefined); eq(t.get("nobody:a").checked, false);
});

Deno.test("front fields: add, rename, reorder, remove; title and authors stay", () => {
  const t = open();
  assert(t.get("fremove:title").disabled);
  t.click("fadd"); eq(t.session.outline.front.map((f) => f.key), ["title", "authors", "f1"]); eq(t.focused(), "flabel:f1");
  t.type("flabel:f1", "Course"); t.type("fhint:f1", "Code");
  eq(t.session.outline.front[2], { key: "f1", label: "Course", hint: "Code" });
  t.click("fup:f1"); eq(t.session.outline.front.map((f) => f.key), ["title", "f1", "authors"]); eq(t.focused(), "fup:f1");
  t.click("fremove:f1"); eq(t.session.outline.front.length, 2);
});

Deno.test("name, reset this section, reset outline to default", () => {
  const t = setup();
  t.click("mode");
  assert(t.get("reset").disabled);
  t.type("name", "Mine"); eq(t.session.outline.name, "Mine");
  t.type("title:video", "Clip"); t.click("resetsec:video");
  eq(t.session.outline.sections.find((n) => n.id === "video").title, "Video link");
  t.click("add-end"); t.session.setBody("s1", "kept");
  answer = false; t.click("reset"); eq(asked, [S.confirmReset]); assert(t.session.doc.outline);
  answer = true; t.click("reset"); eq(t.session.doc.outline, null);
  eq(t.session.doc.orphans.map((o) => o.body), ["kept"]);
});

Deno.test("removed text panel restores into a section, appending to text there", () => {
  const t = open();
  eq(t.all("restore:0").length, 0);
  t.session.setBody("a", "from a"); t.session.setBody("b", "from b");
  t.click("remove:a");
  t.pick("into:0", "b"); t.click("restore:0");
  eq(t.session.doc.sections.b.body, "from b\n\nfrom a"); eq(t.session.doc.orphans, []);
  eq(t.all("restore:0").length, 0);
  t.session.undo(); eq(t.session.doc.orphans.length, 1);
});

Deno.test("scenario: build a four-section outline from scratch and compile", () => {
  const t = open({ ...tiny, sections: [{ id: "a", title: "A" }] });
  t.type("title:a", "Intro");
  t.click("add:a"); t.type("title:s1", "Design");
  t.click("add:s1"); t.type("title:s2", "Power");
  t.key("title:s2", "ArrowRight");
  t.click("add:s1"); t.type("title:s3", "Results & cost");
  eq(outlineProblems(t.session.outline), []);
  eq(t.ids(), ["1a", "1s1", "2s2", "1s3"]);
  const tex = t.session.result().tex;
  assert(tex.indexOf("\\section{Design}") < tex.indexOf("\\subsection{Power}") && tex.includes("Results \\& cost"), tex);
});

Deno.test("an id used in two places edits the section that was clicked (jd1)", () => {
  const t = open(PRESETS.find((p) => p.id === "jd1"));
  t.type("title:details-group/blocks/description", "Mine");
  const at = (id) => t.session.outline.sections.find((n) => n.id === id);
  eq(at("description").title, "System Description");
  eq(at("details-group").children[1].children[1].title, "Mine");
  t.click("down:details-group/blocks/description");
  eq(at("details-group").children[1].children.map((n) => n.id).slice(1, 3), ["interfaces", "description"]);
});

Deno.test("my outlines: save, rename, duplicate, delete, picker, new document", () => {
  const t = open();
  t.click("lib-save"); const id = t.session.doc.outlineId;
  eq(id, "u-t"); eq(t.focused(), "lib-save");
  t.pick(`lib-name:${id}`, "Mine"); eq(t.session.library.get(id).name, "Mine");
  t.click(`lib-copy:${id}`); eq(t.session.library.list().map((e) => e.name), ["Mine", "Mine copy"]);
  t.click(`lib-del:${id}`); eq(asked, [fill(S.confirmDelete, { name: "Mine" })]); eq(t.session.library.list().length, 1);
  const other = t.session.library.list()[0];
  const sel = t.get("outline");
  sel.value = `lib:${other.id}`; sel.fire("change"); eq(t.session.doc.outlineId, other.id);
});

Deno.test("my outlines: update this document shows what changes", () => {
  const t = open();
  t.click("lib-save"); const id = t.session.doc.outlineId;
  t.session.library.save({ ...t.session.library.get(id).outline, sections: [{ id: "a", title: "A2" }, { id: "b", title: "B" }] });
  t.click("mode"); t.click("mode");
  t.click(`lib-update:${id}`);
  eq(asked, [fill(S.confirmUpdate, { changes: `\n${fill(S.diffRenamed, { list: "A -> A2" })}` })]); eq(t.session.outline.sections[0].title, "A2");
});

Deno.test("needs a block: flagged in the options and the writing view", () => {
  const t = open();
  t.pick("auto:a", "block-diagram");
  assert(t.root.querySelectorAll("p").some((p) => p.textContent === S.needsBlockHint));
  t.click("mode");
  assert(t.root.querySelectorAll("span").some((p) => p.textContent === S.statusNeedsBlock));
});
