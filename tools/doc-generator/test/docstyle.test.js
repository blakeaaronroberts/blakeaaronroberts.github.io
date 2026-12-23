// DOCSTYLE: the Documentation Generator in the Engineering Requirement look, on the shared DOM stand-in. No browser.
// Cards with a heading and a tinted hint, floating-label fields, orange primary buttons, an Insert chip panel,
// collapsible optional cards, muted empty states, and data-tip in place of native title tooltips (TIP1).
import { fakeDocument } from "../../shared/test/shell-dom.js";
import { createView } from "../src/view.js";
import { createSession } from "../src/state.js";
import { S } from "../src/strings.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

function setup() {
  const doc = fakeDocument(), make = doc.createElement;
  doc.createElement = (tag) => {
    const el = make(tag);
    Object.assign(el, { value: "", checked: false, after() {} });
    el.focus = () => { doc.activeElement = el; el.fire("focus"); };
    return el;
  };
  globalThis.document = doc;
  globalThis.confirm = () => true;
  const session = createSession({});
  const root = doc.createElement("div");
  doc.body.append(root);
  const view = createView(root, session, { doc });
  return { doc, root, session, view, main: root.querySelector(".dg-main") };
}
const walk = (el, out = []) => { out.push(el); for (const c of el.children ?? []) walk(c, out); return out; };
const cls = (el, c) => (el.className ?? "").split(/\s+/).includes(c);
const head = (card) => walk(card).find((n) => /^(h[2-6]|summary)$/i.test(n.tagName ?? n.tag ?? ""));

Deno.test("every panel is a card with a heading and a tinted hint under it", () => {
  const t = setup();
  const cards = t.main.querySelectorAll(".ui-form-card");
  assert(cards.length >= 5, `cards: ${cards.length}`);
  for (const c of cards) {
    const h = head(c);
    assert(h && h.textContent.trim(), `card has a heading: ${c.className}`);
    if (cls(c, "dg-sec")) continue;   // a section's hint is its own and optional
    assert(c.querySelector(".ui-note"), `card has a hint line: ${h.textContent}`);
  }
  t.view.destroy();
});

Deno.test("fields float their label; the outline choice sits in the Document card", () => {
  const t = setup();
  const floats = t.main.querySelectorAll(".ui-float");
  assert(floats.length >= 3, "floating-label fields");
  const front = t.main.querySelector(".dg-front");
  assert(front && cls(front, "ui-form-card"), "Document card");
  assert(front.querySelector("select"), "outline choice in the Document card");
  assert(front.querySelector('[data-fk="mode"]'), "Edit outline in the Document card");
  t.view.destroy();
});

Deno.test("primary actions are orange; optional cards collapse; empty states are muted", () => {
  const t = setup();
  const primary = t.main.querySelectorAll(".ui-btn.is-primary").map((b) => b.textContent);
  assert(primary.includes(S.attach) && !primary.includes(S.refresh), `primary: ${primary}`);
  const mores = t.main.querySelectorAll(".ui-form-card > details.ui-form-more");
  assert(mores.length >= 2, "Sources and Figure files collapse inside their cards");
  const empty = t.main.querySelectorAll(".ui-form-empty").map((p) => p.textContent);
  assert(empty.includes(S.figsNone), `figure files empty state: ${empty}`);
  t.main.querySelector('[data-fk="mode"]').fire("click");
  assert(t.main.querySelectorAll(".ui-form-empty").some((p) => p.textContent === S.noOutlines), "no saved outlines is muted");
  assert(t.main.querySelector('[data-fk="lib-save"]').className.includes("is-primary"), "Save to my outlines is primary");
  assert(t.main.querySelector("details.dg-options.ui-form-more"), "section Options is the More disclosure");
  t.view.destroy();
});

Deno.test("TIP1: no native title tooltips; the status line and hints use data-tip", () => {
  const t = setup();
  t.view.say("A long message");
  const status = t.root.querySelector(".fe-status");
  eq(status.getAttribute("data-tip"), "A long message");
  assert(!walk(t.root).some((n) => n.getAttribute?.("title") || n.title), "no title attribute");
  t.view.say("");
  assert(!status.getAttribute("data-tip"), "no empty tip");
  t.view.destroy();
});

Deno.test("Insert chips put Markdown at the caret of the last section, one Undo step", () => {
  const t = setup();
  const bar = t.main.querySelector(".dg-insert");
  assert(bar && bar.getAttribute("role") === "toolbar", "Insert panel");
  assert(cls(bar, "ui-chips") && bar.querySelector(".ui-chips-head").textContent === S.insertHead, "small-caps head");
  const chip = (k) => bar.querySelector(`[data-insert="${k}"]`);
  chip("citation").fire("click");
  eq(t.root.querySelector(".fe-status").textContent, S.insertWhere, "asks for a section first");
  const area = t.main.querySelector(".dg-sec textarea");
  area.focus(); area.value = "AB"; area.selectionStart = area.selectionEnd = 1; area.fire("input");
  chip("citation").fire("click");
  eq(area.value, `A${S.snippet.citation}B`);
  const item = t.session.items().find((it) => it.id === area.getAttribute("data-sec"));
  eq(t.session.content(item).body, `A${S.snippet.citation}B`);
  t.session.undo();
  eq(t.session.content(item).body, "AB", "the insert is its own Undo step");
  t.view.destroy();
});

Deno.test("Insert offers a cross-reference chip for each label in the document", () => {
  const t = setup();
  const area = t.main.querySelector(".dg-sec textarea");
  area.focus(); area.value = "![Plot](p.png){#fig:plot}"; area.fire("input");
  const ref = t.main.querySelector('.dg-insert [data-ref="fig:plot"]');
  assert(ref, "a chip for fig:plot");
  area.selectionStart = area.selectionEnd = area.value.length;
  ref.fire("click");
  assert(area.value.endsWith("@fig:plot"), area.value);
  t.view.destroy();
});

Deno.test("the page and the Workbench load form-card.css before the Doc Generator sheet", () => {
  for (const f of ["../index.qmd", "../../workbench/index.qmd"]) {
    const q = Deno.readTextFileSync(new URL(f, import.meta.url));
    const card = q.indexOf("../shared/form-card.css"), own = q.indexOf("doc-generator.css");
    assert(card > 0 && card < own, `${f}: form-card.css before doc-generator.css`);
  }
});

Deno.test("the Doc Generator sheet uses the shared sticky chips and textarea rule, no local copies", () => {
  const css = Deno.readTextFileSync(new URL("../src/doc-generator.css", import.meta.url));
  assert(!/position: sticky|\.ui-float textarea|\.ui-form-card \{|\.ui-chips \{/.test(css), "local copy");
  const view = Deno.readTextFileSync(new URL("../src/view.js", import.meta.url));
  assert(/class: "ui-chips is-sticky dg-insert"/.test(view), "is-sticky");
});
