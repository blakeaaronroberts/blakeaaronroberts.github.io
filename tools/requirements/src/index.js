// The Engineering Requirement tool, as a tool (interface 1, tools/shared/src/tool.js). Its own page is tools/requirements/.
//
//   const tool = await mount(element, { storage, embedded, links })   storage: a key prefix for the autosave and the rail
//   (none: nothing is kept); a disconnected tool (embed) keeps its own copy under "embed/". tool.panes: Inputs and Results, for a host.
//
// No shared format: the requirements document is this tool's own JSON (model.js, version 2; version 1 is migrated), so `reads` and
// `writes` are empty. The tool offers load(text)/save() of that JSON directly. Events: change (no payload; read save() on demand).
import { emitter } from "../../shared/src/tool.js";
import { embedStorage, isDisconnected } from "../../shared/src/embed.js";

export const meta = {
  id: "requirements",
  name: "Engineering Requirement",
  interface: 1,
  reads: [],
  writes: [],
  options: ["storage", "embedded", "links"],
  cannotShow: [],
};

export async function mount(element, options = {}) {
  const [{ createSession, STORAGE_NAME }, { createView }] = await Promise.all([import("./state.js"), import("./view.js")]);
  const off = isDisconnected(options), prefix = off ? embedStorage(options.storage) : options.storage;
  const key = prefix ? `${prefix}${STORAGE_NAME}` : null;
  const railKey = key ? `${key}-rail` : null;
  const railStore = {
    read() { try { return railKey ? globalThis.localStorage?.getItem(railKey) : null; } catch { return null; } },
    write(text) { try { if (railKey) globalThis.localStorage?.setItem(railKey, text); } catch { /* refused: not kept */ } },
  };
  const bus = emitter({ origin: "requirements" });
  const session = createSession({ key, onFail: () => view.storageFailed() });
  const view = createView(element, session, { embed: off, embedded: !!options.embedded, railStore });
  const detach = session.attach(globalThis.window, globalThis.document);
  session.subscribe(() => bus.emit("change", {}));
  return {
    meta, session, panes: view.panes,
    load(text) { session.load(String(text)); return { shown: true }; },
    save() { return session.save(); },
    on: bus.on.bind(bus), off: bus.off.bind(bus),
    undo: () => session.undo(), redo: () => session.redo(),
    destroy() { detach(); session.flush(); view.destroy(); },
  };
}
