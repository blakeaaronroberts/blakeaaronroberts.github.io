// The Engineering Requirement tool, as a tool (interface 1, tools/shared/src/tool.js). Its own page is tools/requirements/.
//
//   const tool = await mount(element, { storage })   storage: a key prefix for the autosave (none: nothing is kept)
//
// No shared format: the requirements document is this tool's own JSON (tools/logic/requirements, version 1), so `reads` and
// `writes` are empty. The tool offers load(text)/save() of that JSON directly. Events: change (no payload; read save() on demand).
import { emitter } from "../../shared/src/tool.js";

export const meta = {
  id: "requirements",
  name: "Engineering Requirement",
  interface: 1,
  reads: [],
  writes: [],
  options: ["storage", "embedded"],
  cannotShow: [],
};

export async function mount(element, options = {}) {
  const [{ createSession, STORAGE_NAME }, { createView }] = await Promise.all([import("./state.js"), import("./view.js")]);
  const key = options.storage ? `${options.storage}${STORAGE_NAME}` : null;
  const bus = emitter({ origin: "requirements" });
  const session = createSession({ key, onFail: () => view.say(view.strings.storageFailed, true) });
  const view = createView(element, session);
  const detach = session.attach(globalThis.window, globalThis.document);
  session.subscribe(() => bus.emit("change", {}));
  return {
    meta, session,
    load(text) { session.load(String(text)); return { shown: true }; },
    save() { return session.save(); },
    on: bus.on.bind(bus), off: bus.off.bind(bus),
    undo: () => session.undo(), redo: () => session.redo(),
    destroy() { detach(); session.flush(); view.destroy(); },
  };
}
