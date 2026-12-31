// S2b: the Insert pane's writing windows (deck settings, table, code, columns, pair, boxed answer). Browser only.
import { applyEdit, classAt, setClass, toggleClass } from "./insert.js";
import { insertBlock, slidesOf } from "./blocks.js";
import { boxed, codeBlock, columns, frontValue, LANGUAGES, pair, setFront, tableAt, toggleReveal, writeTable } from "./author.js";
import { themeEdit } from "./themes.js";
import { hydrateSelects, uiSelectHtml } from "../../shared/src/editor/ui-select.js";
import { BUTTON } from "../../shared/src/editor/shell/html.js";
import { bibList, citeAt, updateReferences } from "./cite.js";
import { S } from "./strings.js";

const fill = (text, values) => text.replace(/\{(\w+)\}/g, (slot, key) => values[key] ?? slot);

/** The pane's buttons: [id, name]. */
export const AUTHOR_BUTTONS = [["settings", S.deckSettings], ["columns", S.addColumns], ["pair", S.addPair], ["grid", S.tableEditor], ["code", S.addCode], ["boxed", S.addBoxed], ["reveal", S.oneAtATime], ["cite", S.addCitation], ["refs", S.updateRefs]];

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const input = (name, label, value = "", type = "text") => `<label class="slides-field">${esc(label)} <input class="ui-input" type="${type}" data-f="${name}" value="${esc(value)}"></label>`;
const check = (name, label, on) => `<label class="slides-check"><input type="checkbox" data-f="${name}"${on ? " checked" : ""}> ${esc(label)}</label>`;
const select = (name, label, options, value) => `<span class="slides-field">${esc(label)} ${uiSelectHtml({ label, options: options.map((o) => [o, o]), value, attrs: { "data-f": name } })}</span>`;
const area = (name, label, value = "") => `<label class="slides-field">${esc(label)} <textarea class="code-entry" data-f="${name}" rows="8" spellcheck="false">${esc(value)}</textarea></label>`;

/**
 * @param env {root, text(), index(), selected(), apply(next), goSlide(i), themes(), addImage(file), images, say(msg), focusText(), bib(), caret(), deckFigures(), library}
 */
export function installAuthoring(env) {
  const { root } = env;
  const dialog = Object.assign(document.createElement("dialog"), { className: "slides-dialog" });
  dialog.setAttribute("data-author-dialog", "");
  root.append(dialog);
  dialog.addEventListener("close", () => env.focusText());
  const f = (name) => dialog.querySelector(`[data-f="${name}"]`);
  let submit = null;
  function ask(title, body, ok, onOk) {
    dialog.innerHTML = `<form class="slides-form"><h2>${esc(title)}</h2>${body}<p class="slides-note" role="status"></p><div class="slides-actions"><button type="submit" class="btn fe-btn">${esc(ok)}</button><button type="button" class="btn fe-btn" data-cancel>${esc(S.cancel)}</button></div></form>`;
    hydrateSelects(dialog, document);
    submit = onOk;
    dialog.querySelector("[data-cancel]").addEventListener("click", () => dialog.close());
    dialog.querySelector("form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const problem = await submit();
      if (problem) dialog.querySelector(".slides-note").textContent = problem; else dialog.close();
    });
    dialog.showModal();
  }
  const startOf = (i) => slidesOf(env.text())[i]?.start ?? env.text().length;
  /** A new block on the slide in view, after the picked one. */
  async function add(snippet, md = env.text(), after = env.selected()) {
    const i = env.index();
    await env.apply(insertBlock(md, i, after, snippet).text);
    env.goSlide(i);
  }
  /** The slide gets the two-column class, unless it has it, then the columns go at its end. */
  async function addSplit(snippet) {
    const md = env.text(), at = startOf(env.index()), have = classAt(md, at);
    const next = have.split(/\s+/).includes("split") ? md : applyEdit(md, setClass(md, at, toggleClass(have, "split")));
    await add(snippet, next, null);
  }

  function settings() {
    const md = env.text(), theme = frontValue(md, "theme") || env.themes()[0];
    ask(S.deckSettings, select("theme", S.themeName, env.themes(), theme) + check("paginate", S.pageNumbers, frontValue(md, "paginate") === "true") + input("footer", S.footerText, frontValue(md, "footer")) + check("math", S.mathsOn, !!frontValue(md, "math")), S.apply, async () => {
      let next = env.text();
      const set = (key, value) => { if (frontValue(next, key) !== value) next = applyEdit(next, setFront(next, key, value)); };
      if (f("theme").value !== theme) next = applyEdit(next, themeEdit(next, f("theme").value));
      set("paginate", f("paginate").checked ? "true" : "");
      set("footer", f("footer").value);
      if (f("math").checked !== !!frontValue(next, "math")) set("math", f("math").checked ? "mathjax" : "");
      if (next !== env.text()) await env.apply(next);
    });
  }

  function grid() {
    const found = tableAt(env.text(), startOf(env.index()));
    let rows = found?.rows ?? [["", ""], ["", ""]];
    const paint = () => {
      dialog.querySelector("[data-grid]").innerHTML = rows.map((r, y) => `<div class="slides-row">${r.map((c, x) => `<input class="ui-input" data-cell="${y},${x}" value="${esc(c)}" aria-label="${esc(y ? `${S.row} ${y}` : S.headerRow)}, ${esc(S.column)} ${x + 1}">`).join("")}</div>`).join("");
    };
    const read = () => { for (const el of dialog.querySelectorAll("[data-cell]")) { const [y, x] = el.dataset.cell.split(",").map(Number); rows[y][x] = el.value; } };
    const buttons = [["row+", S.addRow], ["row-", S.removeRow], ["col+", S.addColumn], ["col-", S.removeColumn]].map(([id, name]) => `<button type="button" class="${BUTTON}" data-size="${id}">${esc(name)}</button>`).join("");
    ask(S.tableEditor, input("title", S.tableTitle, found?.title ?? "") + `<div class="slides-grid" data-grid></div><div class="slides-actions">${buttons}</div>`, found ? S.apply : S.insert, async () => {
      read();
      const table = writeTable({ title: f("title").value, rows, align: found?.align });
      if (!found) return add(table);
      await env.apply(applyEdit(env.text(), { from: found.from, to: found.to, insert: table }));
    });
    paint();
    for (const b of dialog.querySelectorAll("[data-size]")) b.addEventListener("click", () => {
      read();
      const id = b.dataset.size;
      if (id === "row+") rows.push(rows[0].map(() => ""));
      if (id === "row-" && rows.length > 2) rows.pop();
      if (id === "col+") rows.forEach((r) => r.push(""));
      if (id === "col-" && rows[0].length > 1) rows.forEach((r) => r.pop());
      paint();
    });
  }

  /** Number the citations of `md` and rebuild the references slides, as one undo step; say what was left out. */
  async function references(md) {
    const r = updateReferences(md, env.bib()), i = env.index();
    const said = r.ok ? fill(S.refsBuilt, { n: r.order.length, slides: r.slides }) : r.missing.length ? "" : S.noCitations;
    const notes = [said, r.missing.length ? fill(S.unknownKeys, { keys: r.missing.join(", ") }) : "", ...r.notes].filter(Boolean).join(" ");
    const next = r.ok ? r.deck : md;
    if (next !== env.text()) { await env.apply(next); env.goSlide(i); }
    env.say(notes);
  }
  function cite() {
    if (!env.bib().trim()) return env.say(S.noBib);
    const at = env.caret(), { entries } = bibList(env.bib()), i = env.index();
    if (!entries.length) return env.say(S.emptyBib);
    if (!citeAt(env.text(), at, i, entries[0].key)) return env.say(S.notOnRefs);
    const options = entries.map((e) => [e.key, `${e.key}: ${e.title}`]);
    ask(S.addCitation, `<span class="slides-field">${esc(S.reference)} ${uiSelectHtml({ label: S.reference, options, value: entries[0].key, attrs: { "data-f": "key" } })}</span>` + input("loc", S.citeLocator), S.insert,
      async () => { await references(applyEdit(env.text(), citeAt(env.text(), at, i, f("key").value, f("loc").value))); });
  }

  /** Each side: a new file, or a figure the deck or the library already has. */
  async function pairWindow() {
    let saved = [];
    try { saved = await env.library.list(); } catch (e) { env.say(fill(S.libFailed, { error: String(e?.message ?? e) })); }
    const here = env.deckFigures();
    const options = [["", S.fromFile], ...here.map(([label], i) => [`d${i}`, label]), ...saved.map((r, i) => [`l${i}`, fill(S.fromLibrary, { name: r.name })  + (r.kind === "wavedrom" ? `, ${S.kindTiming}` : r.kind === "svg" ? `, ${S.kindPicture}` : `, ${S.kindCircuit}`)])];
    const side = (n, from, file, alt) => `<span class="slides-field">${esc(from)} ${uiSelectHtml({ label: from, options, value: "", attrs: { "data-f": `${n}From` } })}</span>${input(n, file, "", "file")}${input(`${n}Alt`, alt)}`;
    ask(S.addPair, side("a", S.figureA, S.pictureA, S.altA) + side("b", S.figureB, S.pictureB, S.altB) + input("caption", S.captionText), S.insert, async () => {
      const picks = ["a", "b"].map((n) => ({ from: f(`${n}From`).value, file: f(n).files[0], alt: f(`${n}Alt`).value }));
      if (picks.some((p) => !p.from && !p.file)) return S.pickTwo;
      const sides = [];
      for (const { from, file, alt } of picks) {
        let got;
        if (!from) { await env.addImage(file); got = env.images.has(file.name) ? { picture: file.name } : null; }
        else got = from[0] === "d" ? here[from.slice(1)][1] : await env.library.take(saved[from.slice(1)]);
        if (!got) return from ? fill(S.libNoCircuit, { name: saved[from.slice(1)].name }) : S.pickTwo;
        sides.push(got.picture ? { picture: got.picture, alt: alt || got.alt } : got);
      }
      await addSplit(pair({ a: sides[0], b: sides[1], caption: f("caption").value }));
    });
  }

  const actions = {
    cite,
    refs: () => (env.bib().trim() ? references(env.text()) : env.say(S.noBib)),
    settings,
    grid,
    columns: () => addSplit(columns("- Item", "- Item")),
    pair: pairWindow,
    code: () => ask(S.addCode, select("lang", S.language, LANGUAGES, LANGUAGES[0]) + input("title", S.codeTitle) + area("code", S.codeText), S.insert, () => add(codeBlock({ lang: f("lang").value, title: f("title").value, code: f("code").value }))),
    boxed: () => ask(S.addBoxed, input("tex", S.answer, "F = A B"), S.insert, () => add(boxed(f("tex").value))),
    reveal: async () => {
      const i = env.index(), edit = toggleReveal(env.text(), startOf(i));
      if (!edit.insert) return env.say(S.noBullets);
      await env.apply(applyEdit(env.text(), edit));
      env.goSlide(i);
      env.say(edit.insert.trimStart().startsWith("*") ? S.revealOn : S.revealOff);
    },
  };
  for (const [id] of AUTHOR_BUTTONS) root.querySelector(`[data-author="${id}"]`).addEventListener("click", () => actions[id]());
}
