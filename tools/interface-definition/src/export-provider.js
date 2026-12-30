// The Export window's provider: data only, two files. No DOM; `download(name, text, mime)` is passed in.
import { STRINGS as S } from "./strings.js";
import { fill } from "./fill.js";
import { toJson, toMarkdown } from "./exports.js";

const ITEMS = [
  { id: "json", label: S.exportJson, path: "interfaces.json", make: toJson, mime: "application/json" },
  { id: "markdown", label: S.exportMd, path: "interfaces.md", make: toMarkdown, mime: "text/markdown;charset=utf-8" },
];

/** The provider for tools/shared/src/editor/shell/export.js. `doc` returns the current document. */
export function dataProvider({ doc, download }) {
  const build = (state) => ITEMS.filter((i) => state.items.includes(i.id)).map((i) => ({ ...i, data: i.make(doc()) }));
  return {
    targets: { project: false, data: true, figures: false, hardware: false },
    begin() {},
    describe() {
      const empty = !doc().interfaces.length;
      return { items: ITEMS.map(({ id, label }) => ({ id, label, checked: true, disabled: empty, why: empty ? S.empty : undefined })), options: [] };
    },
    async files(_target, state) { return { files: build(state).map(({ path, data }) => ({ path, data, size: new TextEncoder().encode(data).length })) }; },
    async run(_target, state, progress) {
      const written = build(state);
      for (const f of written) { progress(f.path); download(f.path, f.data, f.mime); }
      return written.length ? fill(S.exported, { names: written.map((f) => f.path).join(", ") }) : null;
    },
  };
}
