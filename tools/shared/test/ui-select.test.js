// SEL1: the shared ui-select: DOM roles, keyboard, value and change.
import { fakeDocument } from "./shell-dom.js";
import { createUiSelect, hydrateSelects, uiSelectHtml } from "../src/editor/ui-select.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const OPTS = [["a", "Alpha"], ["b", "Beta"], ["c", "Gamma", true], ["d", "Delta"]];
const key = (el, k) => el.fire("keydown", { key: k });
const make = () => { const doc = fakeDocument(); const sel = createUiSelect(doc, { options: OPTS, value: "a", label: "Pick", role: "r" }); doc.body.append(sel); return { doc, sel, btn: sel.querySelector("button"), list: sel.querySelector("ul") }; };

Deno.test("SEL2: attrs, disabled and focus on the root", () => {
  const doc = fakeDocument(); doc.body.innerHTML = uiSelectHtml({ label: "L", options: [["a", "A"]], value: "a", attrs: { "data-strip": "lane" } });
  hydrateSelects(doc.body, doc);
  const el = doc.body.querySelector('[data-strip="lane"]'), btn = el.querySelector("button");
  eq(el.hasAttribute("data-field"), false);
  el.disabled = true; assert(btn.hasAttribute("disabled") && el.disabled);
  el.disabled = false; assert(!btn.hasAttribute("disabled") && !el.disabled);
  eq(typeof el.focus, "function");
});

Deno.test("no native select; combobox button and listbox with roles", () => {
  const { sel, btn, list } = make();
  eq(sel.querySelectorAll("select").length, 0);
  eq(btn.getAttribute("role"), "combobox"); eq(btn.getAttribute("aria-label"), "Pick"); eq(btn.getAttribute("aria-expanded"), "false");
  eq(list.getAttribute("role"), "listbox"); assert(list.hasAttribute("hidden"));
  eq(list.querySelectorAll('[role="option"]').length, 4); eq(btn.textContent, "Alpha"); eq(sel.value, "a");
});
Deno.test("keyboard: open, move past disabled, Enter picks and fires change", () => {
  const { sel, btn, list } = make(); const got = [];
  sel.addEventListener("change", (e) => got.push(e.target.value));
  key(btn, "ArrowDown"); eq(btn.getAttribute("aria-expanded"), "true"); assert(!list.hasAttribute("hidden"));
  key(btn, "ArrowDown"); key(btn, "ArrowDown");   // b, then skip disabled c to d
  key(btn, "Enter");
  eq(sel.value, "d"); eq(btn.textContent, "Delta"); eq(btn.getAttribute("aria-expanded"), "false");
  assert(list.querySelectorAll("li")[3].getAttribute("aria-selected") === "true");
});
Deno.test("Escape closes without change; setting value does not fire; click picks", () => {
  const { sel, btn, list } = make(); let n = 0;
  sel.addEventListener("change", () => n++);
  key(btn, "ArrowDown"); key(btn, "ArrowDown"); key(btn, "Escape");
  eq(sel.value, "a"); eq(btn.getAttribute("aria-expanded"), "false");
  sel.value = "b"; eq(btn.textContent, "Beta"); eq(n, 0);
  btn.fire("click"); list.querySelectorAll("li")[3].fire("click"); eq(sel.value, "d");
});
Deno.test("disabled option cannot be picked; letter jumps", () => {
  const { sel, btn, list } = make();
  btn.fire("click"); list.querySelectorAll("li")[2].fire("click"); eq(sel.value, "a");
  key(btn, "Escape"); key(btn, "D"); eq(sel.value, "d");
});
Deno.test("DGFIX: a shortcut (Ctrl, Cmd or Alt held) never picks or opens; Alt+ArrowDown still opens", () => {
  for (const mod of ["ctrlKey", "metaKey", "altKey"]) {
    const { sel, btn } = make(); let n = 0;
    sel.addEventListener("change", () => n++);
    const press = (k) => btn.fire("keydown", { key: k, [mod]: true });
    const shut = (m) => { eq(sel.value, "a", `${mod} ${m}`); eq(n, 0); eq(btn.getAttribute("aria-expanded"), "false", `${mod} ${m}`); };
    press("b"); shut("letter"); press("Enter"); shut("Enter"); press(" "); shut("Space");
    key(btn, "ArrowDown"); key(btn, "ArrowDown");   // open, on Beta
    press("d"); press("Enter"); press(" "); eq([sel.value, n], ["a", 0], `${mod} open list`);
    key(btn, "Enter"); eq(sel.value, "b", "the active row did not move");
  }
  const { btn } = make(); btn.fire("keydown", { key: "ArrowDown", altKey: true }); eq(btn.getAttribute("aria-expanded"), "true");
});
Deno.test("markup form hydrates, keeps data-field and value", () => {
  const doc = fakeDocument(); doc.body.innerHTML = uiSelectHtml({ label: "Type", name: "kind", options: [["moore", "Moore"], ["mealy", "Mealy"]], value: "mealy" });
  hydrateSelects(doc.body, doc);
  const el = doc.body.querySelector('[data-field="kind"]');
  eq(el.value, "mealy"); eq(el.querySelector("button").textContent, "Mealy"); eq(doc.body.querySelectorAll("select").length, 0);
});

Deno.test("BUG45: enhance never assigns Element.children and never calls forEach on a live collection (the page failed to mount)", async () => {
  const src = await Deno.readTextFile(new URL("../src/editor/ui-select.js", import.meta.url));
  assert(!/root\.children\s*=\s*root\.children/.test(src), "assigns a read-only property");
  assert(src.includes("[...list.children]") && !/list.children.forEach/.test(src), "iterates a collection with forEach");
});

Deno.test("DOC1: opens on a browser element, whose removeAttribute returns undefined and which has no attrs", () => {
  const { sel, btn, list } = make();
  // What a real Element gives: removeAttribute works and returns undefined; there is no `attrs`.
  const attrs = list.attrs;
  Object.defineProperty(list, "attrs", { get: () => undefined, configurable: true });
  list.removeAttribute = (k) => { delete attrs[k]; };
  list.setAttribute = (k, v) => { attrs[k] = String(v); };
  btn.fire("click");
  assert(!("hidden" in attrs), "the list shows");
  eq(btn.getAttribute("aria-expanded"), "true");
  assert(sel, "still mounted");
});
Deno.test("STAB2: an icon menu shows its icon; its name and tooltip are the label and the choice", () => {
  const doc = fakeDocument(); doc.body.innerHTML = uiSelectHtml({ label: "Goal", options: OPTS, value: "a", icon: "goal" });
  hydrateSelects(doc.body, doc);
  const sel = doc.body.querySelector(".ui-select-icon"), btn = sel.querySelector("button");
  eq(btn.textContent, ""); assert(btn.innerHTML.includes("<circle"), "icon");
  eq([btn.getAttribute("aria-label"), btn.getAttribute("data-tip")], ["Goal: Alpha", "Goal: Alpha"]);
  key(btn, "ArrowDown"); key(btn, "ArrowDown"); key(btn, "Enter");
  eq(sel.value, "b"); eq(btn.getAttribute("aria-label"), "Goal: Beta");
});
