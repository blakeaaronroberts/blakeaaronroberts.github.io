// The Documentation Generator, as a tool (interface 1, tools/shared/src/tool.js). Its own page is tools/doc-generator/.
// Students build a design document from an outline, write or upload Markdown per section, and compile it to LaTeX (IEEE labels
// and references). Sections can autofill from the Block Diagram, Interface Definition and Requirements tools.
//
//   const tool = await mount(element, { storage, embedded, links })   storage: a key prefix for the autosave (none: nothing is kept).
//   A disconnected tool (embed) keeps its own copy under "embed/" and never reads other tools' storage.
//   tool.load(text) / tool.save()                      the document's own JSON (format doc-generator/1)
//   tool.panes: [] (none). Opened as #<id> from another tool, it scrolls to and focuses the element with that data-id, if any.
//   Events: change (no payload).
//   DOCFIG2 embed options: styles (ids offered), defaultStyle, exports (Export window items); or the page URL
//   ?styles=ieee,corporate&style=corporate&exports=tex,figures (mount options win). Invalid values fall back (styles.js embedConfig).
// Reads no shared format through the interface: sources are read from the other tools' own autosave keys and from files.
import { emitter } from "../../shared/src/tool.js";
import { focusTarget, targetId } from "../../shared/src/design/nav.js";
import { embedStorage, isDisconnected } from "../../shared/src/embed.js";
import { configFromQuery, embedConfig } from "./styles.js";
export { SOURCE_KEYS } from "./sources.js";
export { STYLES, STYLE_IDS, EXPORT_IDS, embedConfig } from "./styles.js";
// MDTEX: the Markdown to LaTeX converter, for the Markdown to LaTeX tool (tools/md-to-latex) through this module's index.js only.
export { mdToLatex, parseFrontMatter, inline, texEscape, bibItems, unicodeDecls } from "./markdown.js";

export const meta = {
  id: "doc-generator",
  name: "Documentation Generator",
  interface: 1,
  reads: [],
  writes: [],
  options: ["storage", "embedded", "links", "styles", "defaultStyle", "exports"],
  cannotShow: [],
};

export async function mount(element, options = {}) {
  const [{ createSession, STORAGE_NAME }, { createView }, { parseDoc, serializeDoc }, { readSources }] =
    await Promise.all([import("./state.js"), import("./view.js"), import("./model.js"), import("./sources.js")]);
  const off = isDisconnected(options), prefix = off ? embedStorage(options.storage) : options.storage;
  const key = prefix ? `${prefix}${STORAGE_NAME}` : null;
  const bus = emitter({ origin: "doc-generator" });
  const live = () => (off ? {} : readSources(options.sourceStorage ?? globalThis.localStorage));
  // URL options apply only to an embedded page (?embed); a standalone page always offers everything.
  const search = globalThis.location?.search ?? "", query = /[?&]embed(=|&|$)/.test(search) ? configFromQuery(search) : {};
  const config = embedConfig({ ...query, ...Object.fromEntries(["styles", "defaultStyle", "exports"].filter((k) => options[k] != null).map((k) => [k, options[k]])) });
  for (const w of config.warnings) globalThis.console?.warn?.(`doc-generator: ${w}`);
  const session = createSession({ key, live, config, onFail: () => view.say(view.strings.storageFailed, true) });
  const view = createView(element, session, { live, embed: off, embedded: !!options.embedded });
  const detach = session.attachPage(globalThis.window, globalThis.document);
  session.subscribe(() => bus.emit("change", {}));
  // BUG25: opened from another tool as #<id> (design/nav.js); a hash that names nothing here is ignored, the tool still opens.
  const win = globalThis.window, goHash = () => focusTarget(element, targetId(win?.location?.hash));
  goHash(); win?.addEventListener?.("hashchange", goHash);
  return {
    meta, session, panes: [],   // no rail panes: a host docks none (BUG25: the Workbench's tab needs the list)
    load(text) { session.loadDocument(parseDoc(String(text))); return { shown: true }; },
    save() { return serializeDoc(session.doc); },
    on: bus.on.bind(bus), off: bus.off.bind(bus),
    undo: () => session.undo(), redo: () => session.redo(),
    destroy() { win?.removeEventListener?.("hashchange", goHash); detach(); session.flush(); view.destroy(); },
  };
}
