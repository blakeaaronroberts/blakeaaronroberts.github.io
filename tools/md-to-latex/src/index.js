// The Markdown to LaTeX module (tools/md-to-latex). Stand-alone: a page, listed in tools/shared/src/tools.js, but
// not a tool-interface module: it reads and writes no shared state. The page code loads on mount; the converter is pure (convert.js).
//
//   await mount(element)   the page: paste or open Markdown, copy or download the .tex
//   toDocument(md, { cls }) -> { tex, meta, cites, figures, warnings }   (convert.js, no DOM)
export const meta = { id: "md-to-latex", name: "Markdown to LaTeX", standalone: true, reads: [], writes: [] };

export async function mount(element) {
  const { mount: mountPage } = await import("./page.js");
  return mountPage(element);
}

export { toDocument } from "./convert.js";
