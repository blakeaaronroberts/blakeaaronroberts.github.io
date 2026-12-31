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

/** What a record puts in the deck, and what the deck holds under a kind and name. */
const contentOf = (r) => (r.kind === "svg" ? imageDataUrl(new TextEncoder().encode(r.svg || r.source), "image/svg+xml") : r.source);
const heldAt = ({ attached, waves, images }, kind, name) => (kind === "svg" ? images.get(fileOf(name)) : (kind === "wavedrom" ? waves : attached).get(name));
/* FNV-1a: only to see whether a copy was edited since it was taken. */
const digest = (text) => { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193); return `${text.length}:${h >>> 0}`; };
/** Remember what the library gave the deck (`taken` also keeps the digest, under "copy:"). */
function note(deck, kind, name, hash) {
  deck.taken.set(`${kind}:${name}`, hash);
  deck.taken.set(`copy:${kind}:${name}`, digest(heldAt(deck, kind, name)));
}
/** Whether updating would overwrite something the deck changed. An older draft has no digest: ask. */
export const edited = (record, deck) => {
  const have = heldAt(deck, record.kind, record.name);
  return have !== undefined && have !== contentOf(record) && deck.taken.get(`copy:${record.kind}:${record.name}`) !== digest(have);
};

/** The first of name, name_2, ... under which every record is free, the same, or the deck's own copy from the library. */
function freeName(deck, records) {
  const fits = (r, name) => {
    const have = heldAt(deck, r.kind, name);
    return have === undefined || have === contentOf(r) || (name === r.name && deck.taken.has(`${r.kind}:${name}`));
  };
  for (let n = 1; ; n++) {
    const name = n === 1 ? records[0].name : `${records[0].name}_${n}`;
    if (records.every((r) => fits(r, name))) return name;
  }
}

/** Put a record's source into the deck's maps. */
export function copyIn(record, deck) {
  if (record.kind === "svg") deck.images.set(fileOf(record.name), contentOf(record));
  else for (const k of namesOf(`${record.name}.json`)) (record.kind === "wavedrom" ? deck.waves : deck.attached).set(k, record.source);
  note(deck, record.kind, record.name, record.hash);
}

/** The deck's files, as stored and as read back. */
export const filesOf = ({ attached, waves, images, taken }) => ({ circuits: [...stemsOf(attached)], waves: [...stemsOf(waves)], images: [...images], taken: [...taken] });
export function restoreFiles(state, { attached, waves, images, taken }) {
  for (const [n, t] of state?.circuits ?? []) for (const k of namesOf(`${n}.json`)) attached.set(k, t);
  for (const [n, t] of state?.waves ?? []) for (const k of namesOf(`${n}.json`)) waves.set(k, t);
  for (const [n, u] of state?.images ?? []) images.set(n, u);
  for (const [k, h] of state?.taken ?? []) taken.set(k, h);
}

/** The stored files with this tab's changes since `base` applied: another tab's files stay. */
export function mergeFiles(stored, base, mine) {
  const out = {};
  for (const part of Object.keys(mine)) {
    const was = new Map(base?.[part] ?? []), now = new Map(mine[part]), all = new Map(stored?.[part] ?? []);
    for (const k of was.keys()) if (!now.has(k)) all.delete(k);
    for (const [k, v] of now) if (was.get(k) !== v || !all.has(k)) all.set(k, v);
    out[part] = [...all];
  }
  return out;
}

/**
 * `deck`: { attached, waves, images, taken }. `say(msg)`; `insert(text)` puts Markdown at the caret; `figure(name, view)` puts a
 * figure block there; `changed(name)` draws the deck again after a source changed.
 */
export function installLibrary({ box, library, key, deck, say, insert, figure, changed, ask = (m) => globalThis.confirm(m) }) {
  const list = box.querySelector("ul");
  let last = Promise.resolve(), turn = 0;
  const failed = (e) => say(fill(S.libFailed, { error: String(e?.message ?? e) }));
  /** Keep the attached files and pictures; writes follow one another, and across tabs under a lock. */
  let base = null;   // the files as this tab last wrote or read them
  const write = async (mine) => {
    const act = async () => { await library.setState(key, mergeFiles(await library.getState(key), base, mine)); base = mine; };
    await (globalThis.navigator?.locks ? navigator.locks.request(`slides-files:${key}`, act) : act());
  };
  const keep = () => { const mine = filesOf(deck); return (last = last.then(() => write(mine)).catch(failed)); };
  const restore = async () => { try { restoreFiles(await library.getState(key), deck); base = filesOf(deck); } catch (e) { failed(e); } };

  /** Copy a record into the deck: { picture } or { figure, view } to write, or null (said why). */
  async function take(record) {
    const { name, kind } = record;
    // A timing diagram is drawn with its circuit: without one, its picture is inserted.
    const circuit = kind === "wavedrom" ? await library.get("circuit", name) : null;
    if (kind === "wavedrom" && !circuit && !deck.attached.has(name)) {
      if (record.svg) return take({ ...record, kind: "svg" });
      say(fill(S.libNoCircuit, { name }));
      return null;
    }
    const records = circuit ? [record, circuit] : [record];
    const as = freeName(deck, records);
    for (const r of records) {
      const copy = { ...r, name: as };
      if (heldAt(deck, r.kind, as) !== undefined) continue;
      copyIn(copy, deck);
      // A renamed copy is the deck's own: no library figure of that name stands behind it.
      if (as !== name) { deck.taken.delete(`${r.kind}:${as}`); deck.taken.delete(`copy:${r.kind}:${as}`); }
    }
    if (as !== name) say(fill(S.libRenamed, { name, as }));
    keep();
    changed(as);
    refresh();
    return kind === "svg" ? { picture: fileOf(as), alt: as } : { figure: as, view: kind === "circuit" ? "circuit" : "timing" };
  }
  async function place(record) {
    const got = await take(record);
    if (got?.picture) insert(`\n![${got.alt}](${got.picture})\n`);
    else if (got) figure(got.figure, got.view);
  }
  function update(record) {
    if (edited(record, deck) && !ask(fill(S.libOverwrite, { name: record.name }))) return;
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
      if (record.name === cleanName(name) && holds(record, deck)) { note(deck, kind, record.name, record.hash); await keep(); }
      say(fill(S.libSaved, { name: record.name }));
      await refresh();
    } catch (e) { failed(e); }
  }
  return { keep, restore, refresh, save, take, list: () => library.list() };
}
