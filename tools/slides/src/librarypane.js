// SLIDES2 S2d: the deck's side of the figure library (shared/src/library.js): the Library list in the Figures pane, and the
// attached files and pictures kept across reloads. A figure is updated only when its Update button is pressed.

import { cleanName } from "../../shared/src/library.js";
import { imageDataUrl, stemsOf } from "./bundle.js";
import { namesOf } from "./figures.js";
import { S } from "./strings.js";

const BUTTON = "btn fe-btn";
const fill = (t, v) => t.replace(/\{(\w+)\}/g, (_, k) => v[k]);
const fileOf = (name) => `${name}.svg`;

/** What the deck took from the library is older than the library's: true only for a figure the deck holds and took from it. */
export function isNewer(record, deck) {
  const was = deck.taken.get(`${record.kind}:${record.name}`);
  return !!was && was !== record.hash && holds(record, deck);
}
/** Whether the deck already has this record's file. */
export const holds = (record, { attached, waves, images }) => (record.kind === "svg" ? images.has(fileOf(record.name)) : (record.kind === "wavedrom" ? waves : attached).has(record.name));

/** Put a record's source into the deck's maps. */
export function copyIn(record, { attached, waves, images, taken }) {
  if (record.kind === "svg") images.set(fileOf(record.name), imageDataUrl(new TextEncoder().encode(record.svg || record.source), "image/svg+xml"));
  else for (const k of namesOf(`${record.name}.json`)) (record.kind === "wavedrom" ? waves : attached).set(k, record.source);
  taken.set(`${record.kind}:${record.name}`, record.hash);
}

/** The deck's files, as stored and as read back. */
export const filesOf = ({ attached, waves, images, taken }) => ({ circuits: [...stemsOf(attached)], waves: [...stemsOf(waves)], images: [...images], taken: [...taken] });
export function restoreFiles(state, { attached, waves, images, taken }) {
  for (const [n, t] of state?.circuits ?? []) for (const k of namesOf(`${n}.json`)) attached.set(k, t);
  for (const [n, t] of state?.waves ?? []) for (const k of namesOf(`${n}.json`)) waves.set(k, t);
  for (const [n, u] of state?.images ?? []) images.set(n, u);
  for (const [k, h] of state?.taken ?? []) taken.set(k, h);
}

/**
 * `deck`: { attached, waves, images, taken }. `say(msg)`; `insert(text)` puts Markdown at the caret; `figure(name, view)` puts a
 * figure block there; `changed(name)` draws the deck again after a source changed.
 */
export function installLibrary({ box, library, key, deck, say, insert, figure, changed }) {
  const list = box.querySelector("ul");
  let last = Promise.resolve(), turn = 0;
  const failed = (e) => say(fill(S.libFailed, { error: String(e?.message ?? e) }));
  /** Keep the attached files and pictures; writes follow one another, so the newest wins. */
  const keep = () => (last = last.then(() => library.setState(key, filesOf(deck))).catch(failed));
  const restore = async () => { try { restoreFiles(await library.getState(key), deck); } catch (e) { failed(e); } };

  /** Copy a record into the deck: { picture } or { figure, view } to write, or null (said why). */
  async function take(record) {
    const { name, kind } = record;
    const has = holds(record, deck);
    let out;
    if (kind === "svg") {
      if (!has) copyIn(record, deck);
      out = { picture: fileOf(name), alt: name };
    } else if (kind === "circuit") {
      if (!has) copyIn(record, deck);
      out = { figure: name, view: "circuit" };
    } else {
      // A timing diagram is drawn with its circuit: without one, its picture is inserted.
      const circuit = deck.attached.has(name) ? null : await library.get("circuit", name);
      if (circuit) copyIn(circuit, deck);
      if (deck.attached.has(name)) { if (!has) copyIn(record, deck); out = { figure: name, view: "timing" }; }
      else if (record.svg) return take({ ...record, kind: "svg" });
      else { say(fill(S.libNoCircuit, { name })); return null; }
    }
    keep();
    changed(name);
    refresh();
    return out;
  }
  async function place(record) {
    const got = await take(record);
    if (got?.picture) insert(`\n![${got.alt}](${got.picture})\n`);
    else if (got) figure(got.figure, got.view);
  }
  function update(record) {
    copyIn(record, deck);
    keep();
    changed(record.name);
    say(fill(S.libUpdated, { name: record.name }));
    refresh();
  }
  function item(record) {
    const li = document.createElement("li"), newer = isNewer(record, deck);
    li.innerHTML = `<span class="slides-figure-name"></span> <span class="slides-newer" data-newer>${S.libNewer}</span> <button type="button" class="${BUTTON}" data-lib-update>${S.libUpdate}</button> <button type="button" class="${BUTTON}" data-lib-insert>${S.libInsert}</button> <button type="button" class="${BUTTON}" data-lib-remove>${S.libRemove}</button>`;
    li.querySelector(".slides-figure-name").textContent = `${record.name}, ${record.kind === "wavedrom" ? S.kindTiming : record.kind === "svg" ? S.kindPicture : S.kindCircuit}`;
    li.querySelector("[data-newer]").hidden = li.querySelector("[data-lib-update]").hidden = !newer;
    li.querySelector("[data-lib-update]").addEventListener("click", () => update(record));
    li.querySelector("[data-lib-insert]").addEventListener("click", () => place(record).catch(failed));
    li.querySelector("[data-lib-remove]").addEventListener("click", () => library.remove(record.kind, record.name).then(refresh, failed));
    return li;
  }
  async function refresh() {
    const run = ++turn;
    try {
      const records = await library.list();
      if (run !== turn) return;
      box.querySelector("[data-lib-empty]").hidden = !!records.length;
      list.replaceChildren(...records.map(item));
    } catch (e) { failed(e); }
  }
  /** Save one of the deck's sources; the deck then has what the library has. */
  async function save(name, kind, source, svg) {
    try {
      const record = await library.put({ name, kind, source, svg });
      if (record.name === cleanName(name) && holds(record, deck)) { deck.taken.set(`${kind}:${record.name}`, record.hash); await keep(); }
      say(fill(S.libSaved, { name: record.name }));
      await refresh();
    } catch (e) { failed(e); }
  }
  return { keep, restore, refresh, save, take, list: () => library.list() };
}
