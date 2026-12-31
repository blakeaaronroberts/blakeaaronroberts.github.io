// A deck as files (M2.6): `deck/deck.md`, `deck/sources/` (circuit `<name>.json`, timing diagram `<name>.wavedrom.json`) and
// `deck/images/`, as a folder or one ZIP. The `deck/` part is the one a project ZIP carries (PX1.5), with the roles `deck`,
// `source` and `image`. No DOM, no storage. Reading and writing the ZIP is tools/shared/src/project.js and zip-read.js.
//
// PX1.5: a deck ZIP is now a project ZIP (project.json, then deck/...), so the Workbench opens it. Opening reads that, a project
// from the Workbench (its other files are kept as they were and written back by the next save), or a deck ZIP saved by M2.6
// (no project.json). `deck.project` carries what a save must write back besides the deck.
//
//   const bytes = await buildDeckZip({ markdown, circuits, waves, images, bib })  bib: the text of deck/refs.bib;     circuits, waves: Map name -> text; images: Map file name -> data URL
//   const deck = await openDeckZip(bytes)                                        { markdown, circuits, waves, images, bib, problems }
//   openDeckFiles([{ name, data }])                                              the same, from a picked folder or the entries of a project

import { readZip } from "../../shared/src/zip-read.js";
import { buildProject, checkProject, MANIFEST, ROLES } from "../../shared/src/project.js";
import { imageType } from "./deck.js";
import { kindOfJson } from "./figures.js";

export const DECK_DIR = "deck/";
const ROLE_OK = new Set(ROLES);
const WAVE = ".wavedrom.json";
const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
const bytesOf = (d) => (typeof d === "string" ? new TextEncoder().encode(d) : d instanceof Uint8Array ? d : new Uint8Array(d));

/** Bytes as a data URL (the form Slides keeps an image in). */
export function imageDataUrl(bytes, type) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${type};base64,${btoa(s)}`;
}
/** A data URL back to bytes. */
export function imageBytes(url) {
  const bin = atob(String(url).slice(String(url).indexOf(",") + 1));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

/** The names of attached files by their plain names: an attach lists each file as `name.json` and as `name`; this keeps `name`. */
export const stemsOf = (map) => new Map([...map].filter(([k]) => !/\.json$/i.test(k)));

const byName = (map) => [...map].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));

/** The files of a deck, in a fixed order, each `{ path, role, data }` (data: text or bytes). Paths begin with `deck/`. */
export function deckFiles({ markdown, circuits = new Map(), waves = new Map(), images = new Map(), bib = "" }) {
  return [
    { path: `${DECK_DIR}deck.md`, role: "deck", data: String(markdown) },
    ...(bib ? [{ path: `${DECK_DIR}refs.bib`, role: "source", data: bib }] : []),
    ...byName(circuits).map(([n, t]) => ({ path: `${DECK_DIR}sources/${n}.json`, role: "source", data: t })),
    ...byName(waves).map(([n, t]) => ({ path: `${DECK_DIR}sources/${n}${WAVE}`, role: "source", data: t })),
    ...byName(images).map(([n, url]) => ({ path: `${DECK_DIR}images/${n}`, role: "image", data: imageBytes(url) })),
  ];
}

/** One ZIP of the deck's files. The same deck gives the same bytes. */
export async function buildDeckZip(deck) {
  const p = deck.project ?? {}, mine = deckFiles(deck).map((f) => ({ path: f.path, role: f.role, data: f.data }));
  const keep = (list = []) => list.filter((f) => !mine.some((m) => m.path.toLowerCase() === f.path.toLowerCase()));
  const files = [...keep(p.before), ...mine, ...keep(p.after)];
  return (await buildProject({ name: p.name ?? "deck", tool: p.tool ?? "slides", files, ...(p.author !== undefined ? { author: p.author } : {}), ...(p.date !== undefined ? { date: p.date } : {}) })).bytes;
}

/**
 * Read a deck from files: `[{ name, data }]` with the deck's own names (`deck.md`, `sources/...`), a folder name in front of
 * them, or `deck/` inside a larger folder. Throws if there is no `deck.md`. A file that cannot be used is left out and named
 * in `problems`; the rest opens.
 */
export async function openDeckFiles(files) {
  const all = files.map((f) => ({ name: String(f.name).replaceAll("\\", "/"), data: f.data })).filter((f) => !f.name.endsWith("/"));
  const heads = all.filter((f) => f.name === "deck.md" || f.name.endsWith("/deck.md")).sort((a, b) => a.name.split("/").length - b.name.split("/").length);
  if (!heads.length) throw new Error("This is not a deck: there is no deck.md in it.");
  const prefix = heads[0].name.slice(0, -"deck.md".length);
  const out = { markdown: "", bib: "", circuits: new Map(), waves: new Map(), images: new Map(), problems: [], used: [] };
  const say = (m) => out.problems.push(m);
  const read = (f) => { try { return text.decode(bytesOf(f.data)); } catch { return null; } };
  for (const f of all) {
    if (!f.name.startsWith(prefix)) continue;
    const rest = f.name.slice(prefix.length), [dir, ...tail] = rest.split("/");
    if (rest === "deck.md") {
      const t = read(f);
      if (t === null) throw new Error("deck.md is not text.");
      out.markdown = t; out.used.push(f.name);
    } else if (rest === "refs.bib") {
      const t = read(f);
      if (t === null) say(`Not used: ${rest} (not text).`);
      else { out.bib = t; out.used.push(f.name); }
    } else if (dir === "sources" && tail.length === 1) {
      const file = tail[0], isWave = file.endsWith(WAVE), stem = file.replace(isWave ? WAVE : /\.json$/i, "");
      const t = /\.json$/i.test(file) ? read(f) : null, kind = t === null ? null : kindOfJson(t);
      if (kind === null) say(`Not used: ${rest} (not a JSON file).`);
      else if (isWave && kind !== "wavedrom") say(`Not used: ${rest} (not a timing diagram).`);
      else if (!isWave && kind !== "circuit") say(`Not used: ${rest} (a timing diagram belongs in ${stem}${WAVE}).`);
      else { (isWave ? out.waves : out.circuits).set(stem, t); out.used.push(f.name); }
    } else if (dir === "images" && tail.length === 1) {
      const type = imageType(tail[0]);
      if (!type) say(`Not used: ${rest} (not an image type).`);
      else { out.images.set(tail[0], imageDataUrl(bytesOf(f.data), type)); out.used.push(f.name); }
    } else if (rest !== "") say(`Not used: ${rest}.`);
  }
  return out;
}

const refuse = (code, message) => Object.assign(new Error(message), { code });

/**
 * Read a deck from a ZIP: a deck ZIP (no project.json), or a project ZIP with a `deck/` part. Throws a ZipError for a ZIP that is
 * unsafe or damaged, and an Error with a `code` (the project reader's code, or "no-deck") for a project that is refused. A
 * project's other files come back in `project` (before and after the deck) and the next save writes them back as they were.
 */
export async function openDeckZip(bytes) {
  const { files } = await readZip(bytes);
  if (!files.some((f) => f.name === MANIFEST)) return { ...(await openDeckFiles(files.map((f) => ({ name: f.name, data: f.data })))), project: null };
  const chk = await checkProject(files);
  if (!chk.ok) throw refuse(chk.problems[0].code, chk.problems[0].message);
  const mine = [...chk.files].filter(([n]) => n.startsWith(DECK_DIR)).map(([name, data]) => ({ name, data }));
  if (!mine.some((f) => f.name === `${DECK_DIR}deck.md`)) throw refuse("no-deck", "This project has no deck: there is no deck/deck.md in it.");
  const out = await openDeckFiles(mine);
  const raw = new Map(files.map((f) => [f.name, f.data]));
  const project = { name: chk.manifest.name, tool: chk.manifest.tool, before: [], after: [] };
  for (const k of ["author", "date"]) if (typeof chk.manifest[k] === "string") project[k] = chk.manifest[k];
  let side = "before";   // the deck's files are written where the first of them was
  for (const f of chk.manifest.files) {
    if (out.used.includes(f.path)) { side = "after"; continue; }
    if (ROLE_OK.has(f.role)) project[side].push({ path: f.path, role: f.role, data: raw.get(f.path) });   // an unknown role was reported by checkProject and cannot be written back
  }
  out.problems.push(...chk.problems.map((p) => p.message));
  if (chk.version.status === "newer-minor") out.problems.push(`The project is format ${chk.manifest.format}, newer than this tool reads; saving writes the current format and may drop what it does not know.`);
  if (chk.unlisted.length) out.problems.push(`Not kept: ${chk.unlisted.length} file(s) not listed in project.json.`);
  delete out.used;
  return { ...out, project };
}
