// The Workbench's SystemVerilog section: the circuit as a module and its testbench, and the shared input panel
// (tools/shared/src/svinput-panel.js) to load edited, pasted or opened source back. The source shown follows the circuit
// until it is edited here; text that was just loaded stays as typed until the circuit changes.
//
//   const section = await mount(element, { module, testbench, load }); section.refresh()
//
// module() and testbench() give { name, text } or { problems }; load(circuit) replaces the figure (one Undo).

import { mountSvInput } from "../../shared/src/svinput-panel.js";
import { loadModule } from "../../shared/src/svinput.js";
import { MAX_INPUT_BYTES } from "../../shared/src/svjob.js";
import { codeView } from "./codeview.js";
import { marksFor } from "./svmarks.js";
import { W } from "./strings.js";

const NOTE = `The import runs in this browser; nothing is uploaded. Code with always_comb or always_ff loads a synthesis engine (18 MB, once) when you load it. The limit is ${MAX_INPUT_BYTES / 1024} KB in all.`;

/** Why a file could not be written: its first problem, and how many more there are. */
export function notExported(problems) {
  const [first, ...rest] = problems;
  return `Not exported: ${first.where}: ${first.message}${rest.length ? ` (and ${rest.length} more)` : ""}.`;
}

export async function mount(element, host) {
  const make = (tag, props = {}) => Object.assign(document.createElement(tag), props);
  const button = (text, onclick) => make("button", { type: "button", className: "btn btn-sm fe-btn", textContent: text, onclick });
  const state = make("p", { className: "fe-fn-state" });
  state.setAttribute("role", "status");
  const tabs = make("span", { className: "fe-seg ts-tabs" });
  tabs.setAttribute("role", "tablist"); tabs.setAttribute("aria-label", W.svFiles);
  const source = make("div", { className: "fe-fn-view" });
  const bench = make("textarea", { className: "code-entry svin-text", readOnly: true, spellcheck: false, rows: 20, ariaLabel: W.svTestbench });
  bench.setAttribute("wrap", "off");
  const benchView = make("div", { className: "fe-fn-view" });
  benchView.append(bench);
  const follow = button("Follow the circuit", () => { edited = false; kept = null; refresh(); });
  const bar = make("div", { className: "fe-fn-bar" });
  bar.append(tabs, state, follow);
  const body = make("div", { className: "fe-fn-body" });
  body.append(source, benchView);
  element.replaceChildren(bar, body);

  let edited = false, kept = null, shown = null, loaded = false;
  // The import's problems, each with its file and line (SV3): marks in the code view. The file shown is the panel's chosen one.
  let last = null, runs = 0, views = [];
  const applyMarks = () => {
    const view = views[0];
    if (!view) return;
    const files = last ? Object.entries(last.files) : [];
    const [name, snapshot] = files[panel.el.querySelector("select").selectedIndex] ?? [];
    view.setMarks(name === undefined ? [] : marksFor(last.problems, name, snapshot).marks, snapshot ?? "");
  };
  const loadMarked = async (items, options, run) => {
    const mine = ++runs;
    last = null; applyMarks();
    const r = await loadModule(items, options, run);
    if (mine === runs) { last = { files: r.files ?? {}, problems: r.problems ?? [] }; applyMarks(); }
    return r;
  };
  const panel = mountSvInput(source, {
    load: loadMarked, note: NOTE,
    onCircuit: (r) => {
      host.load(r.imported);
      const m = host.module();
      edited = false; kept = m.text ?? null; loaded = true;
      refresh();
    },
  });
  const text = panel.el.querySelector("textarea");
  views = [codeView(text), codeView(bench)];
  panel.el.querySelector("select").addEventListener("change", applyMarks);   // another file of an opened set
  const typed = () => { edited = true; refresh(); };
  text.addEventListener("input", typed);
  panel.el.querySelector('input[type="file"]').addEventListener("change", () => { edited = true; });

  const TABS = [["Module", source], ["Testbench", benchView]];
  const buttons = TABS.map(([label, view]) => {
    const b = button(label, () => select(label));
    b.setAttribute("role", "tab");
    tabs.append(b);
    return [label, view, b];
  });
  const select = (name) => { for (const [label, view, b] of buttons) { view.hidden = label !== name; b.setAttribute("aria-selected", String(label === name)); } };
  select("Module");

  function refresh() {
    const m = host.module(), tb = host.testbench();
    bench.value = tb.text ?? notExported(tb.problems);
    if (loaded && m.text !== kept) { loaded = false; kept = null; }   // the circuit has moved on from what was loaded
    if (!edited && !loaded && m.text !== undefined && m.text !== shown) { last = null; panel.set(m.text, m.name); shown = m.text; }
    if (loaded) shown = null;
    state.textContent = edited ? "Edited here; not loaded into the circuit" : loaded ? "The circuit was loaded from this source"
      : m.text === undefined ? notExported(m.problems) : "SystemVerilog follows the circuit";
    follow.disabled = !edited && !loaded;
  }
  return { refresh, destroy() { for (const v of views) v.destroy(); panel.destroy(); element.replaceChildren(); } };
}
