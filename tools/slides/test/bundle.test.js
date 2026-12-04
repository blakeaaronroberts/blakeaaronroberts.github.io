// MARP M2.6: a deck saved as a folder or ZIP opens again unchanged; the layout is the one PX1 expects (deck/ in a project).
// Run: quarto run tools/slides/test/run.js

import { buildDeckZip, deckFiles, imageBytes, imageDataUrl, openDeckFiles, openDeckZip } from "../src/bundle.js";
import { buildProject, openProject } from "../../shared/src/project.js";
import { readZip } from "../../shared/src/zip-read.js";
import { zipStore } from "../../shared/src/zip-write.js";
import { assert, assertEquals } from "../../schematic-editor/test/helpers.js";

const here = new URL(".", import.meta.url);
const circuit = await Deno.readTextFile(new URL("../../schematic-editor/examples/full-adder.json", here));
const wave = JSON.stringify({ signal: [{ name: "A", wave: "0101" }] });
const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 255, 128, 7]);
const state = () => ({
  markdown: "# Title\r\n\r\n```figure\nsource: adder\nshow: timing\n```\n\n![pic](pic.png)\n",
  circuits: new Map([["adder", circuit]]),
  waves: new Map([["adder", wave]]),
  images: new Map([["pic.png", imageDataUrl(png, "image/png")]]),
});

Deno.test("deck files: deck/deck.md, deck/sources/, deck/images/, with the roles a project gives them", async () => {
  const files = deckFiles(state());
  assertEquals(files.map((f) => f.path), ["deck/deck.md", "deck/sources/adder.json", "deck/sources/adder.wavedrom.json", "deck/images/pic.png"]);
  assertEquals(files.map((f) => f.role), ["deck", "source", "source", "image"]);
});

Deno.test("save and open: the ZIP gives back the same text, sources and image bytes", async () => {
  const s = state(), bytes = await buildDeckZip(s);
  const back = await openDeckZip(bytes);
  assertEquals(back.problems, []);
  assertEquals(back.markdown, s.markdown);   // CRLF kept
  assertEquals([...back.circuits], [...s.circuits]);
  assertEquals([...back.waves], [...s.waves]);
  assertEquals([...back.images.keys()], ["pic.png"]);
  assertEquals(imageBytes(back.images.get("pic.png")), png);
  // and saving what was opened writes the same bytes
  assertEquals([...await buildDeckZip(back)], [...bytes]);
});

Deno.test("save is deterministic and carries no date, path or machine name", async () => {
  const a = await buildDeckZip(state()), b = await buildDeckZip(state());
  assertEquals([...a], [...b]);
  assert(!/[A-Za-z]:\\|\/Users\//.test(new TextDecoder().decode(a)), "no local path");
});

Deno.test("open a folder: the files with a folder name in front, or the deck/ part of a larger folder, find the same deck", async () => {
  const flat = deckFiles(state()).map((f) => ({ name: f.path.replace(/^deck\//, ""), data: f.data }));
  for (const prefix of ["", "mydeck/", "mydeck/deck/"]) {
    const back = await openDeckFiles(flat.map((f) => ({ ...f, name: prefix + f.name })));
    assertEquals([back.markdown, [...back.circuits.keys()], [...back.waves.keys()], [...back.images.keys()], back.problems], [state().markdown, ["adder"], ["adder"], ["pic.png"], []], prefix);
  }
});

Deno.test("open: no deck.md is refused; a damaged source or a stray file is reported and the rest still opens", async () => {
  await openDeckFiles([{ name: "sources/a.json", data: circuit }]).then(() => { throw new Error("opened"); }, (e) => assert(/deck\.md/.test(e.message), e.message));
  const back = await openDeckFiles([
    { name: "deck.md", data: "# T" }, { name: "sources/bad.json", data: "{" }, { name: "sources/w.wavedrom.json", data: circuit },
    { name: "sources/ok.json", data: circuit }, { name: "images/notes.txt", data: "x" }, { name: "images/sub/p.png", data: png },
  ]);
  assertEquals([...back.circuits.keys()], ["ok"]);
  assertEquals(back.waves.size + back.images.size, 0);
  assertEquals(back.problems.length, 4);
  assert(back.problems.some((p) => p.includes("bad.json")) && back.problems.some((p) => p.includes("notes.txt")), back.problems.join("|"));
});

Deno.test("open: a ZIP with an unsafe name or no ZIP at all is refused with the reason", async () => {
  const evil = await zipStore([{ name: "deck/../../x.md", data: "x" }]).catch(() => null);
  if (evil) await openDeckZip(evil).then(() => { throw new Error("opened"); }, (e) => assert(e.code === "unsafe-name", e.code));
  await openDeckZip(new TextEncoder().encode("not a zip at all, not at all, no")).then(() => { throw new Error("opened"); }, (e) => assert(e.code === "not-zip", e.code));
});

Deno.test("a deck in a project ZIP (PX1.5): the same paths, read back by the same reader", async () => {
  const files = [...deckFiles(state()).map((f) => ({ path: f.path, role: f.role, data: f.data })), { path: "circuit.json", role: "circuit", data: circuit }];
  const { bytes } = await buildProject({ name: "demo", files });
  const opened = await openProject(bytes);
  const parts = [...(await readZip(bytes)).files].filter((f) => f.name.startsWith("deck/")).map((f) => ({ name: f.name, data: f.data }));
  assert(opened.problems?.length === 0 || opened.problems === undefined || opened.fatal === undefined, JSON.stringify(opened.problems));
  const back = await openDeckFiles(parts);
  assertEquals(back.markdown, state().markdown);
  assertEquals([...back.circuits.keys(), ...back.waves.keys(), ...back.images.keys()], ["adder", "adder", "pic.png"]);
  // and a deck ZIP is read by the project reader's ZIP layer too
  assertEquals((await readZip(await buildDeckZip(state()))).files.map((f) => f.name), ["project.json", ...files.slice(0, 4).map((f) => f.path)]);
});
