// The mount interface every tool in tools/ shares (R1; VISION.md section 4). No DOM. Interface version 1 (W2).
//
//   import { meta, mount } from "<tool>/src/index.js"
//   const tool = await mount(element, options)
//
// meta (exported by each tool's index.js, before anything is mounted):
//   { id, name, interface: 1, reads: [formats], writes: [formats], options: [names], cannotShow: [codes] }
//   reads    the formats load accepts         writes  the formats save gives
//   options  the mount options the tool honours (common ones below, and its own)
//   cannotShow  the codes its load may return when it cannot show what it was given
//
// options: storage (key prefix, or null for none), embedded (inside a composite: no page chrome), theme, readonly,
// initial ({ format, text }, loaded once mounted), features and links (W5), and the tool's own. The page, not the
// tool, reads the address bar and passes what it found (for the logic tools: params, a URLSearchParams).
//
// The returned object always has:
//   load(format, text) / save(format)   one of the shared formats, as text (circuit, scenario, trace, function, wavedrom)
//                                        load returns { shown: true } or { shown: false, code, message, detail }
//   on(event, fn) / off(event, fn)       events: change, status, frame, levels, nodes, selection
//                                        change carries { format, text, origin }: origin is the tool's meta.id
//   command(name, args) / commands()     toolbar actions a host may forward, and the list of them
//   panes()                              the side panes the tool contributes: [{ id, title, element }]
//   destroy()                            remove the tool from its element, with every listener and timer it added
// A format or event a tool does not support throws (load, save) or never fires (on); it is never silently ignored.
// Text a tool cannot read at all (not JSON, not a function file) also throws, with the reason.
// A load never echoes: loading a format does not emit a change of that format (a tool may emit a change of a
// format it derives, as the analyzer emits the function of a circuit it was given).
//
// The `function` format, as text: one function/0.1 object, or a JSON array of them (one per output, same inputs).

export const INTERFACE = 1;
export const EVENTS = ["change", "status", "frame", "levels", "nodes", "selection"];
export const FORMATS = ["circuit", "scenario", "trace", "function", "fsm", "wavedrom", "block-diagram"];
/** Mount options any tool may be given (each tool lists the ones it honours in meta.options). */
export const COMMON_OPTIONS = ["embedded", "storage", "theme", "readonly", "initial", "features", "links"];
/** Why a tool cannot show a design. More come with later tools (too-many-states for the FSM tool, board-unavailable). */
export const CANNOT_SHOW = ["sequential", "not-combinational", "not-a-state-machine", "too-many-inputs", "source-errors", "dont-care-rows"];

/** Whether a mount shows `module.name`: `features` lists the ones to show; without it, all of them. */
export const shows = (features, module) => (name) => !features || features.includes(`${module}.${name}`);

/** A small event bus: on, off, emit. Unknown events are refused so a typo fails loudly. `origin` stamps every change event. */
export function emitter({ origin } = {}) {
  const handlers = new Map(EVENTS.map((e) => [e, new Set()]));
  const known = (event) => { if (!handlers.has(event)) throw new Error(`unknown event "${event}" (events: ${EVENTS.join(", ")})`); return handlers.get(event); };
  return {
    on: (event, fn) => { known(event).add(fn); return () => known(event).delete(fn); },
    off: (event, fn) => { known(event).delete(fn); },
    emit: (event, payload) => {
      if (event === "change" && origin && payload && payload.origin === undefined) payload.origin = origin;
      for (const fn of known(event)) { try { fn(payload); } catch (e) { console.error(e); } }
    },
    /** Whether anything listens, so a tool can skip work no one will read. */
    listening: (event) => known(event).size > 0,
  };
}

/** A change event. `text` may be a function: it is then called the first time a listener reads it, and only once. */
export function changeEvent(format, text, origin) {
  const p = { format };
  if (typeof text === "function") {
    let done = false, value;
    Object.defineProperty(p, "text", { enumerable: true, get: () => (done ? value : ((done = true), (value = text()))) });
  } else p.text = text;
  if (origin !== undefined) p.origin = origin;
  return p;
}

/**
 * The change events of one tool: none of a format while that format is being loaded (no echo), and none when the
 * content has not changed. A tool reports its content after each redraw; `key` is any cheap string that differs when
 * the content does (leave it out when there is none: every report outside a load is then a change). `text` may be a
 * function, called only if a listener reads it.
 */
export function changes(bus, origin) {
  const loading = new Map(), last = new Map();
  return {
    /** Run `fn` as a load of `format`: what it reports of that format is remembered, not emitted. */
    loading(format, fn) {
      loading.set(format, (loading.get(format) ?? 0) + 1);
      try { return fn(); } finally { loading.set(format, loading.get(format) - 1); }
    },
    report(format, key, text) {
      const same = key !== undefined && last.get(format) === key;
      last.set(format, key);
      if (loading.get(format) || same || !bus.listening("change")) return false;
      bus.emit("change", changeEvent(format, text, origin));
      return true;
    },
  };
}

/** What load returns when the tool shows what it was given. */
export const shown = () => ({ shown: true });

/** What load returns when the tool cannot show it: one of CANNOT_SHOW, with a message for people and optional detail. */
export function cannotShow(code, message, detail) {
  if (!CANNOT_SHOW.includes(code)) throw new Error(`unknown cannot-show code "${code}" (codes: ${CANNOT_SHOW.join(", ")})`);
  if (typeof message !== "string" || !message.trim()) throw new Error(`cannot-show "${code}" needs a message`);
  return detail === undefined ? { shown: false, code, message } : { shown: false, code, message, detail };
}

/** Refuse a format the tool does not handle, with the ones it does. */
export function unsupported(tool, format, supported) {
  throw new Error(`${tool} does not ${supported.verb} "${format}" (it ${supported.verb}s: ${supported.list.join(", ")})`);
}

/** Refuse a format that meta.reads (load) or meta.writes (save) does not list, in the same words as unsupported(). */
export function requireFormat(meta, verb, format) {
  const list = verb === "load" ? meta.reads : meta.writes;
  if (!list.includes(format)) unsupported(`the ${meta.name}`, format, { verb, list: list.length ? list : ["nothing"] });
}

/** What is wrong with a tool's meta, as a list of sentences (empty when it is complete). */
export function metaProblems(meta) {
  const out = [];
  if (!meta || typeof meta !== "object") return ["meta is missing"];
  if (typeof meta.id !== "string" || !/^[a-z][a-z0-9-]*$/.test(meta.id)) out.push(`id "${meta.id}" is not a lower-case name`);
  if (typeof meta.name !== "string" || !meta.name.trim()) out.push("name is missing");
  if (meta.interface !== INTERFACE) out.push(`interface is ${meta.interface}, not ${INTERFACE}`);
  for (const key of ["reads", "writes", "options", "cannotShow"]) {
    if (!Array.isArray(meta[key])) { out.push(`${key} is not a list`); continue; }
    if (new Set(meta[key]).size !== meta[key].length) out.push(`${key} lists something twice`);
  }
  for (const key of ["reads", "writes"]) for (const f of meta[key] ?? []) if (!FORMATS.includes(f)) out.push(`${key}: "${f}" is not a shared format`);
  for (const c of meta.cannotShow ?? []) if (!CANNOT_SHOW.includes(c)) out.push(`cannotShow: "${c}" is not a known code`);
  for (const o of meta.options ?? []) if (typeof o !== "string" || !o) out.push("options: every entry is a name");
  return out;
}
