// BUG5: the Function Lab page: one function input, and the views of that function. Each view is mounted the first time
// it is shown, and reloaded when it is shown after the function changed. The function is held as function-file text, so
// don't cares and names pass between views unchanged.

import { mountLogicShell } from "../../../shared/src/logic/chrome.js";
import { functionsFromExpressions } from "../../../shared/src/logic/table.js";
import { functionsOf, functionText } from "../../../shared/src/logic/functions.js";
import { expressionOfFunction } from "../../../shared/src/logic/handoff.js";
import { shows } from "../../../shared/src/tool.js";
import { el } from "../../../shared/src/logic/ui.js";
import { toolButton } from "../../../shared/src/shell.js";
import { mountView, VIEW_NAMES } from "./views.js";
import { S, fill } from "./strings.js";

const LABELS = { "truth-table": S.viewTable, kmap: S.viewMap, circuit: S.viewCircuit, steps: S.viewSteps };

/** The expressions a list of functions is written as, one per line. */
export const expressionsOf = (list) => list.map((fn) => `${fn.output ?? fn.id} = ${expressionOfFunction(fn) ?? "0"}`).join("\n");

/** `fromCircuit(text)` reads a circuit file's function (index.js gives the analyzer's). */
export function mount(root, { schemaUrl, params, features, views = VIEW_NAMES, chrome = false, embedded, links, storage, onState, fromCircuit, drawing } = {}) {
  const can = shows(features, "function-lab");
  const names = VIEW_NAMES.filter((n) => views.includes(n) && can(n));
  /** The function file, then what the view on show can export (its own function file is the same one, so it is left out). */
  const exportItems = () => [
    { id: "function", label: S.exportFunction, files: () => (state ? [{ name: "function.json", text: state }] : []) },
    ...(mounted.get(active)?.tool.app.exports?.() ?? []).filter((i) => i.id !== "function").map((i) => ({ ...i, id: `${active}-${i.id}`, label: `${LABELS[active]}: ${i.label}` })),
  ];
  const shell = mountLogicShell(root, { current: "function-lab", title: S.name, chrome, options: { embedded, links, storage }, exports: exportItems });
  const input = el("textarea", { className: "an-editor", spellcheck: false, rows: 3, ariaLabel: S.expression });
  input.setAttribute("autocapitalize", "off");
  const file = el("input", { type: "file", accept: ".json,application/json", hidden: true });
  const message = el("p", { className: "an-error", role: "alert" });
  const note = el("p", { className: "an-hint", textContent: S.dontCares, hidden: true });
  const side = el("div", { className: "an-side" }, el("p", { className: "an-hint", textContent: S.hint }), input, message, note);
  const output = el("select", { ariaLabel: S.output });
  const outputRow = el("label", { className: "fl-output", hidden: true }, el("span", { className: "fe-grouplabel label-mono", textContent: S.output }), output);
  const panels = new Map(names.map((n) => [n, el("section", { className: "fl-view", hidden: true, ariaLabel: LABELS[n] })]));
  const notices = new Map(names.map((n) => [n, el("p", { className: "an-error", role: "alert" })]));
  for (const [n, panel] of panels) panel.append(notices.get(n));
  // In the chrome each view's copy and export controls go to the Results pane, and follow the view on show.
  const slots = new Map(shell.outputs ? names.map((n) => [n, el("div", { className: "fl-export", hidden: n !== names[0] })]) : []);
  shell.outputs?.append(...slots.values());
  // LOGICLAB1: in the chrome each view's own controls go to the Inputs pane under the function, and follow the view on show.
  const controls = new Map(shell.inputs ? names.map((n) => [n, el("div", { className: "fl-controls", hidden: n !== names[0] })]) : []);

  let schema = null, state = null, active = names[0], seen = 0;
  const mounted = new Map(), loaded = new Map();

  const tabs = shell.tabs(S.views, names.map((n) => [LABELS[n], () => show(n)]), LABELS[active]);
  shell.group(S.inputGroup, toolButton(S.open, () => file.click(), S.openTitle), file);
  shell.group(S.views, tabs.el);
  const work = el("div", { className: "fl-work" }, ...(shell.inputs ? [] : [outputRow]), ...panels.values());
  if (shell.inputs) { shell.inputs.append(side, outputRow, ...controls.values()); shell.main.append(work); } else shell.main.append(side, work);

  /** Take a new function (function-file text). `from` is the view that made it, which already shows it. */
  function setState(text, { from = null, write = true } = {}) {
    const list = functionsOf(text);
    state = text; seen++;
    if (from) loaded.set(from, seen);
    message.textContent = "";
    if (write) input.value = expressionsOf(list);
    note.hidden = !list.some((f) => f.table?.includes("-"));
    const ids = list.map((f) => f.output ?? f.id);
    const chosen = ids.includes(output.value) ? output.value : ids[0];
    output.replaceChildren(...ids.map((id) => el("option", { value: id, textContent: id })));
    output.value = chosen;
    outputRow.hidden = !(active === "steps" && ids.length > 1);
    onState?.(state);
  }

  /** The typed expressions; anything unreadable says why and keeps the views as they were. */
  function typed() {
    const r = functionsFromExpressions(input.value, schema);
    if (r.empty) return;
    if (r.error) { message.textContent = r.error; return; }
    setState(functionText(r.functions), { write: false });
    return refresh();
  }

  let queue = Promise.resolve();
  /** Mount the view on show if needed, and give it the current function if it has not seen it. */
  function refresh() {
    queue = queue.then(async () => {
      const name = active;
      if (!name || !state) return;
      if (!mounted.has(name)) {
        const holder = el("div", {});
        panels.get(name).append(holder);
        mounted.set(name, await mountView(name, holder, { schemaUrl, embedded, storage, params, drawing, exportSlot: slots.get(name), controlSlot: controls.get(name), onEdit: (text) => edited(name, text) }));
      }
      if (loaded.get(name) === seen) return;
      loaded.set(name, seen);
      let text = state;
      // The steps are of one output at a time.
      if (name === "steps") text = functionText(functionsOf(state).filter((f) => (f.output ?? f.id) === output.value));
      const r = mounted.get(name).load(text);
      notices.get(name).textContent = r.shown ? "" : r.message;
    }).catch((e) => { console.error(e); message.textContent = e.message; });
    return queue;
  }

  /** A view changed the function itself (a cell was clicked). */
  function edited(name, text) {
    if (name === "steps" || loaded.get(name) !== seen) return;
    setState(text, { from: name });
  }

  function show(name) {
    active = name;
    for (const [n, panel] of panels) panel.hidden = n !== name;
    for (const [n, slot] of slots) slot.hidden = n !== name;
    for (const [n, box] of controls) box.hidden = n !== name;
    tabs.select(LABELS[name]);
    outputRow.hidden = !(name === "steps" && output.options?.length > 1);
    return refresh();
  }

  function open(text) {
    try {
      let circuit = false;
      try { circuit = /^circuit\//.test(JSON.parse(text).schema); } catch { /* the function reader says what is wrong */ }
      setState(circuit ? fromCircuit(text) : text);
      return refresh();
    } catch (e) { message.textContent = fill(S.notCircuit, { why: e.message }); }
  }
  file.addEventListener("change", async () => { const f = file.files?.[0]; if (f) await open(await f.text()); file.value = ""; });
  input.addEventListener("input", typed);
  output.addEventListener("change", () => { loaded.delete("steps"); refresh(); });

  const ready = fetch(schemaUrl ?? new URL("../../../shared/src/logic/model/schema/function.schema.json", import.meta.url))
    .then((r) => r.json()).then(async (s) => {
      schema = s;
      input.value = params?.get("expr") ?? S.startWith;
      typed();
      if (names.length) await show(names.includes(params?.get("view")) ? params.get("view") : active);
    });

  return {
    ready,
    input,
    show,
    open,
    state: () => state,
    schema: () => schema,
    view: (name) => mounted.get(name),
    exports: exportItems,
    settled: () => queue,
    setFunction(text) { setState(text); return refresh(); },
    destroy() { for (const v of mounted.values()) v.destroy(); mounted.clear(); shell.destroy(); },
  };
}
