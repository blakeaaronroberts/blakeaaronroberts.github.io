// SHELL2.12: what the Export window offers for a deck: the HTML, the Markdown and the deck ZIP. No DOM; `save` is passed in.
import { S } from "./strings.js";

const ITEMS = [
  { id: "html", label: S.exportHtml, type: "text/html", path: (stem) => `${stem}.html` },
  { id: "markdown", label: S.exportMarkdown, type: "text/markdown", path: (stem) => `${stem}.md` },
  { id: "deck", label: S.exportDeck, type: "application/zip", path: () => "deck.zip" },
];

/** The shell Export window's provider. `html`, `markdown` and `deck` give each file's content; `ready()`: the deck is drawn. */
export function slidesExports({ stem, html, markdown, deck, ready, save }) {
  const content = { html, markdown, deck };
  const build = (state) => Promise.all(ITEMS.filter((i) => state.items.includes(i.id)).map(async (i) => {
    const data = await content[i.id]();
    return { path: i.path(stem()), data, size: data.size ?? data.length, type: i.type };
  }));
  return {
    targets: { project: false, data: true, figures: false, hardware: false },
    begin() {},
    describe: () => ({
      items: ITEMS.map((i) => {
        const off = i.id === "html" && !ready();
        return { id: i.id, label: i.label, checked: !off && i.id === "html", disabled: off, why: off ? "Still drawing." : "" };
      }),
      options: [],
    }),
    files: async (_, state) => ({ files: await build(state) }),
    async run(_, state) {
      const files = await build(state);
      for (const f of files) save(f.path, f.data, f.type);
      return `Downloaded ${files.length} file${files.length === 1 ? "" : "s"}.`;
    },
  };
}
