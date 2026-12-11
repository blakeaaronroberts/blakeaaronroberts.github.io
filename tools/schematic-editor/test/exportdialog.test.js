// PX1.4: the Export window's DOM-free parts: sizes, the summary line, the file tree, the target keys, and the tree against the written ZIP.
import { formatSize, summaryLine, fileTree, nextTarget, targetList, rememberedAuthor } from "../../shared/src/editor/shell/export-helpers.js";
import { projectZip } from "../src/projectfiles.js";
import { readZip } from "../../shared/src/zip-read.js";
import { assert, assertEquals } from "./helpers.js";

Deno.test("sizes read in bytes, kB and MB", () => {
  assertEquals(formatSize(0), "0 B");
  assertEquals(formatSize(999), "999 B");
  assertEquals(formatSize(1500), "1.5 kB");
  assertEquals(formatSize(310_400), "310 kB");
  assertEquals(formatSize(2_400_000), "2.4 MB");
});

Deno.test("the summary line counts files and totals their sizes", () => {
  assertEquals(summaryLine([{ size: 1000 }, { size: 2000 }]), "2 files, about 3.0 kB");
  assertEquals(summaryLine([{ size: 10 }]), "1 file, about 10 B");
  assertEquals(summaryLine([]), "No files");
});

Deno.test("the tree: project.json first, then folders, each with its files; leaves are the paths", () => {
  const files = ["report.tex", "figures/circuit.svg", "project.json", "figures/circuit.png", "code/a.sv", "circuit.json", "history/saves.json"].map((path) => ({ path, size: 1 }));
  const rows = fileTree(files);
  assertEquals(rows.filter((r) => !r.dir).map((r) => r.path), ["project.json", "circuit.json", "report.tex", "code/a.sv", "figures/circuit.png", "figures/circuit.svg", "history/saves.json"]);
  assertEquals(rows.filter((r) => r.dir).map((r) => r.path), ["code", "figures", "history"]);
  assertEquals(rows.find((r) => r.path === "figures/circuit.svg").depth, 1);
  assertEquals(rows.find((r) => r.path === "figures/circuit.svg").name, "circuit.svg");
});

Deno.test("the tree equals the names the ZIP writes", async () => {
  const files = [{ name: "figures/a.svg", data: "<svg/>" }, { name: "report.tex", data: "x" }, { name: "code/m.sv", data: "module m; endmodule" }];
  const parts = [{ role: "circuit", path: "circuit.json", data: "{}" }];
  const { bytes, names } = await projectZip({ name: "m", files, parts });
  const written = (await readZip(bytes)).files.map((e) => e.name).sort();
  assertEquals(fileTree(names.map((path) => ({ path, size: 0 }))).filter((r) => !r.dir).map((r) => r.path).sort(), written);
});

Deno.test("target keys: Up and Down move, Left and Right too, Home and End jump, arrows wrap round", () => {
  assertEquals(nextTarget(0, "ArrowDown", 4), 1);
  assertEquals(nextTarget(1, "ArrowUp", 4), 0);
  assertEquals(nextTarget(0, "ArrowUp", 4), 3);
  assertEquals(nextTarget(3, "ArrowRight", 4), 0);
  assertEquals(nextTarget(2, "Home", 4), 0);
  assertEquals(nextTarget(1, "End", 4), 3);
  assertEquals(nextTarget(1, "a", 4), null);
});

Deno.test("targets: Project first in the Workbench; frames show Figures alone", () => {
  assertEquals(targetList({ project: true, data: true }).map((t) => t.id), ["project", "figures", "hardware", "data"]);
  assertEquals(targetList({ project: false, data: false }).map((t) => t.id), ["figures", "hardware"]);
  assertEquals(targetList({ project: true, data: true, frames: true }).map((t) => t.id), ["figures"]);
});

Deno.test("the author is remembered only when the person ticks it", () => {
  const store = new Map(), api = { get: (k) => store.get(k) ?? null, set: (k, v) => store.set(k, v), remove: (k) => store.delete(k) };
  rememberedAuthor.save(api, "k", "A. Person", false);
  assertEquals(store.has("k"), false);
  rememberedAuthor.save(api, "k", "A. Person", true);
  assertEquals(rememberedAuthor.load(api, "k"), { author: "A. Person", remember: true });
  rememberedAuthor.save(api, "k", "A. Person", false);
  assertEquals(rememberedAuthor.load(api, "k"), { author: "", remember: false });
  rememberedAuthor.save(api, "k", "", true);
  assert(!store.has("k"));
});
