// Interface Definition, as a tool (interface 1, tools/shared/src/tool.js). A form tool: interfaces and their properties
// (value, why, how), linked by id to the Engineering Requirements and the Block Diagram. Its own page is tools/interface-definition/.
//
//   const tool = await mount(element, { storage, embedded, links })   storage: a key prefix for the autosave and the rail (none: nothing kept)
//
// Format: its own JSON, design-interfaces/0.1 (tools/shared/src/design/), through load(text) and save(); no shared format, so `reads`
// and `writes` are empty. The link to the other tools is severable: a disconnected tool (embed) reads nothing of theirs and keeps its
// own copy under "embed/"; when connected it reads the Requirements and Block Diagram autosaves to offer and check ids, and
// writes nothing to them. Events: change (no payload; read save() on demand).
import { emitter } from "../../shared/src/tool.js";
import { embedStorage, isDisconnected } from "../../shared/src/embed.js";

export const meta = {
  id: "interface-definition",
  name: "Interface Definition",
  interface: 1,
  reads: [],
  writes: [],
  options: ["storage", "embedded", "links", "sourceStorage"],
  cannotShow: [],
};

const OTHERS = Object.freeze({ requirements: "requirements/requirements", diagram: "block-diagram/source" });
const OLD_OWN = "interface-definition/source";   // before PLAN1 this tool kept its own copy of the diagram

const stored = (key) => { try { return globalThis.localStorage?.getItem(key) ?? null; } catch { return null; } };
const json = (text) => { try { return text ? JSON.parse(text) : null; } catch { return null; } };

/** What the connected tool may read of the other tools; nothing when disconnected. */
export const requirementsKeyFor = (diagramKey) => (typeof diagramKey === "string" && diagramKey.endsWith("block-diagram/source") ? diagramKey.slice(0, -"block-diagram/source".length) : "") + OTHERS.requirements;
export function readContext(off, diagramKey = OTHERS.diagram) {
  if (off) return {};
  const req = json(stored(requirementsKeyFor(diagramKey)));
  return { requirements: req?.doc ?? req ?? undefined, diagram: json(stored(diagramKey)) ?? undefined };
}

export async function mount(element, options = {}) {
  const [{ createSession, STORAGE_NAME }, { createView }] = await Promise.all([import("./state.js"), import("./view.js")]);
  const off = isDisconnected(options), prefix = off ? embedStorage(options.storage) : options.storage;
  const key = prefix ? `${prefix}${STORAGE_NAME}` : null, railKey = key ? `${key}-rail` : null;
  const railStore = {
    read() { return railKey ? stored(railKey) : null; },
    write(text) { try { if (railKey) globalThis.localStorage?.setItem(railKey, text); } catch { /* refused: not kept */ } },
  };
  const diagramKey = options.sourceStorage ?? OTHERS.diagram;   // BUG26: the Workbench keeps the diagram under its own prefix
  const legacyKeys = off ? [prefix && `${prefix}source`] : [prefix && `${prefix}source`, OLD_OWN, diagramKey];
  const legacy = () => [...new Set(legacyKeys.filter(Boolean).map(stored).filter(Boolean))];
  const bus = emitter({ origin: "interface-definition" });
  const session = createSession({ key, legacy, onFail: () => view.storageFailed() });
  session.setContext(readContext(off, diagramKey));
  const view = createView(element, session, { embed: off, embedded: !!options.embedded, railStore });
  const detach = session.attach(element.ownerDocument?.defaultView ?? globalThis.window, element.ownerDocument ?? globalThis.document);
  session.subscribe(() => bus.emit("change", {}));
  return {
    meta, session, panes: view.panes,
    load(text) { session.load(String(text)); return { shown: true }; },
    save() { return session.save(); },
    refresh() { session.setContext(readContext(off, diagramKey)); },
    on: bus.on.bind(bus), off: bus.off.bind(bus),
    undo: () => session.undo(), redo: () => session.redo(),
    destroy() { detach(); session.flush(); view.destroy(); },
  };
}

export { parseName, project, syncNames, typeOf, fullName, VIEWS, NAMES } from "./views.js";
