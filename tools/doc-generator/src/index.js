// The Documentation Generator, as a tool (interface 1, tools/shared/src/tool.js). Its own page is tools/doc-generator/.
// Students build a design document from an outline, write or upload Markdown per section, and compile it to LaTeX (IEEE labels
// and references). Sections can autofill from the Block Diagram, Interface Definition and Requirements tools.
//
//   const tool = await mount(element, { storage, embedded, links })   storage: a key prefix for the autosave (none: nothing is kept).
//   A disconnected tool (embed) keeps its own copy under "embed/" and never reads other tools' storage.
//   tool.load(text) / tool.save()                      the document's own JSON (format doc-generator/1)
//   Events: change (no payload).
// Reads no shared format through the interface: sources are read from the other tools' own autosave keys and from files.
import { emitter } from "../../shared/src/tool.js";
import { embedStorage, isDisconnected } from "../../shared/src/embed.js";

export const meta = {
  id: "doc-generator",
  name: "Documentation Generator",
  interface: 1,
  reads: [],
  writes: [],
  options: ["storage", "embedded", "links"],
  cannotShow: [],
};

export async function mount(element, options = {}) {
  const [{ createSession, STORAGE_NAME }, { createView }, { parseDoc, serializeDoc }, { readSources }] =
    await Promise.all([import("./state.js"), import("./view.js"), import("./model.js"), import("./sources.js")]);
  const off = isDisconnected(options), prefix = off ? embedStorage(options.storage) : options.storage;
  const key = prefix ? `${prefix}${STORAGE_NAME}` : null;
  const bus = emitter({ origin: "doc-generator" });
  const live = () => (off ? {} : readSources(options.sourceStorage ?? globalThis.localStorage));
  const session = createSession({ key, live, onFail: () => view.say(view.strings.storageFailed, true) });
  const view = createView(element, session, { live, embed: off, embedded: !!options.embedded });
  const detach = session.attachPage(globalThis.window, globalThis.document);
  session.subscribe(() => bus.emit("change", {}));
  return {
    meta, session,
    load(text) { session.loadDocument(parseDoc(String(text))); return { shown: true }; },
    save() { return serializeDoc(session.doc); },
    on: bus.on.bind(bus), off: bus.off.bind(bus),
    undo: () => session.undo(), redo: () => session.redo(),
    destroy() { detach(); session.flush(); view.destroy(); },
  };
}
