// IFSTYLE: the Interface Definition page in the Engineering Requirement look (tools/shared/form-card.css): one card panel with
// section headings and tinted hints, chip panels for the starting directions and suggested properties, orange primary add
// buttons, a "More" style disclosure and muted empty states. Ids, data-roles and the saved format are unchanged.
import { installDom } from "./form-dom.js";
import { createSession } from "../src/state.js";
import { createView } from "../src/view.js";
import { STRINGS as S } from "../src/strings.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const has = (el, c) => ` ${el?.className ?? ""} `.includes(` ${c} `);
function setup() {
  const { root, doc, win } = installDom();
  const session = createSession();
  createView(root, session, { doc, win, exportWindow: () => {} });
  const q = (sel) => root.querySelector(sel), all = (sel) => root.querySelectorAll(sel);
  const click = (el) => el.fire("click", { target: el });
  return { root, session, q, all, click };
}

Deno.test("IFSTYLE: column, card panels and chip panel use the shared classes", () => {
  const { q } = setup();
  assert(has(q(".if"), "ui-form"), "column");
  assert(has(q('[data-role="builder"]'), "ui-form-card") && has(q(".if-list"), "ui-form-card"), "cards");
  assert(has(q(".if-results"), "ui-form-pane"), "pane body");
  const bar = q('[data-role="add-bar"]');
  assert(has(bar, "ui-chips") && bar.getAttribute("role") === "toolbar", "add bar is a chip panel");
  assert(q('[data-role="builder"] [data-role="add-bar"]'), "add bar sits in the builder card");
  assert(q('[data-role="add-bar"] .ui-chips-head').textContent === S.addHead, "chip head");
  assert(has(q('[data-role="list"] p'), "ui-form-empty"), "muted empty list");
});

Deno.test("IFSTYLE: each builder section has a heading and a tinted hint", () => {
  const { q, all, click } = setup();
  click(q('[data-role="add-in"]'));
  for (const [role, head, help] of [["ends-section", S.endsHead, S.endsHelp], ["type-section", S.typeHead, S.typeHelp]]) {
    const sec = q(`[data-role="${role}"]`);
    assert(sec && sec.querySelector("h3").textContent === head, `${role} heading`);
    assert(has(sec.querySelector("p"), "ui-note") && sec.querySelector("p").textContent === help, `${role} hint`);
  }
  const props = q('[data-role="props-section"]');
  assert(props.querySelector('h3[data-role="prop-head"]'), "properties heading is h3");
  assert(props.querySelector("p.ui-note").textContent === S.propertiesHelp, "properties hint");
  assert(has(q('[data-role="builder"] > p'), "ui-note") && q('[data-role="builder"] > p').textContent === S.addHelp, "builder hint");
  assert(all("h4").length === 0 || !q('h4[data-role="prop-head"]'), "no h4 property head");
});

Deno.test("IFSTYLE: one orange primary per card (the commit); suggested properties are chips; empty properties are muted", () => {
  const { q, all, click } = setup();
  click(q('[data-role="add-in"]'));
  assert(has(q('[data-role="commit"]'), "is-primary") && !has(q('[data-role="prop-add"]'), "is-primary"), "one primary");
  assert(q('[data-role="ends-section"] [data-role="boundary"]'), "boundary note sits in the Ends section");
  const empty = q('[data-role="props-empty"]');
  assert(has(empty, "ui-form-empty") && empty.textContent === S.noProperties, "empty properties");
  const t = q('[data-role="type"]'); t.value = "dcpwr"; t.fire("input", { target: t }); t.fire("change", { target: t });
  const hints = q('[data-role="prop-hints"]');
  assert(hints, "suggestion panel");
  {
    assert(has(hints, "ui-chips") && hints.querySelector(".ui-chips-head").textContent === S.suggestHead, "suggestion chip panel");
    for (const b of all('[data-role="prop-hint"]')) assert(!has(b, "is-quiet"), "chip buttons are not quiet");
  }
});

Deno.test("IFSTYLE: the Why and how disclosure takes the shared More look", () => {
  const { q, click } = setup();
  click(q('[data-role="add-in"]'));
  click(q('[data-role="prop-add"]'));
  assert(has(q('[data-role="more"]'), "ui-form-more"), "disclosure");
  assert(!q('[data-role="props-empty"]'), "empty line gone once a property exists");
});

Deno.test("IFSTYLE: the page loads form-card.css before its own sheet; no copied form rules in the tool sheet", () => {
  const rd = (p) => Deno.readTextFileSync(new URL(p, import.meta.url));
  const css = rd("../src/interface-definition.css");
  for (const [page, own] of [["../index.qmd", "src/interface-definition.css"], ["../../workbench/index.qmd", "../interface-definition/src/interface-definition.css"]]) {
    let q; try { q = rd(page); } catch (e) { if (e instanceof Deno.errors.NotCapable || e?.name === "NotCapable") continue; throw e; } // workbench page is outside the suite's read scope
    const at = q.indexOf("../shared/form-card.css");
    assert(at > 0 && at < q.indexOf(own), `${page}: load order`);
  }
  assert(!/\.if \.ui-input|\.if \.ui-btn:not|\.if h3|text-transform|margin-top: -/.test(css), "copied rules");
});

Deno.test("IFSTYLE: while an interface is edited the start chips and their hint hide, so a click cannot drop the edit", () => {
  const { q, click, session } = setup();
  click(q('[data-role="add-in"]'));
  for (const n of ["a", "b", "c"]) { click(q('[data-role="prop-add"]')); }
  click(q('[data-role="commit"]'));
  const id = session.doc.interfaces[0]?.id;
  assert(id, "an interface was saved");
  const edit = q('[data-role="list"] button');
  click(edit);
  assert(q('[data-role="builder-title"]').textContent.includes(id), "editing");
  assert(q('[data-role="add-bar"]').hidden && q('[data-role="add-help"]').hidden, "start chips and hint hidden while editing");
  click(q('[data-role="cancel"]'));
  assert(!q('[data-role="add-bar"]').hidden && !q('[data-role="add-help"]').hidden, "back after Cancel");
});

Deno.test("IFSTYLE: the legacy box is not a grid row of its own, so no empty 40 px gap tops the column", () => {
  const { q } = setup();
  assert(q('.if > [data-role="legacy-box"]'), "legacy box is a column child");
  assert(/\.if > \[data-role="legacy-box"\] \{ display: contents; \}/.test(Deno.readTextFileSync(new URL("../src/interface-definition.css", import.meta.url))), "display: contents");
});
