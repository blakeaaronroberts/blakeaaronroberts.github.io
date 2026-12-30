// The Export window's provider (SHELL2.10): data only, three files. No DOM; `download(name, text, mime)` is passed in.
import { S, fill } from "./strings.js";
import { loadExports } from "./exports-loader.js";

const ITEMS = [
  { id: "markdown", label: S.exportMd, path: "requirements.md", make: "toMarkdown", mime: "text/markdown;charset=utf-8" },
  { id: "latex", label: S.exportTex, path: "requirements.tex", make: "toLatex", mime: "application/x-tex" },
  { id: "json", label: S.exportJson, path: "requirements.json", make: "toJson", mime: "application/json" },
];

/** The provider for tools/shared/src/editor/shell/export.js. `doc` returns the current document. */
export function dataProvider({ doc, download }) {
  const build = async (state) => {
    const make = await loadExports();
    return ITEMS.filter((i) => state.items.includes(i.id)).map((i) => ({ ...i, data: make[i.make](doc()) }));
  };
  return {
    targets: { project: false, data: true, figures: false, hardware: false },
    begin() {},
    describe() {
      const empty = !doc().customers.length && !doc().requirements.length;
      return { items: ITEMS.map(({ id, label }) => ({ id, label, checked: true, disabled: empty, why: empty ? S.empty : undefined })), options: [] };
    },
    async files(_target, state) { return { files: (await build(state)).map(({ path, data }) => ({ path, data, size: new TextEncoder().encode(data).length })) }; },
    async run(_target, state, progress) {
      const written = await build(state);
      for (const f of written) { progress(f.path); download(f.path, f.data, f.mime); }
      return written.length ? fill(S.exported, { names: written.map((f) => f.path).join(", ") }) : null;
    },
  };
}
