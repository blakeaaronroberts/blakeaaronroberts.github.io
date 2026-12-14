// L2.1, HF4.1, N1.2 to N1.6: number systems page. Seven tasks (tabs), each in view/*.js with worked steps; Fixed point and Floating point are
// view/real.js. The old Integers view is retired:
// its addresses (n, base, w, sys) open Signed. Nothing is stored or sent anywhere. Text from the person typing goes in with textContent.
// Equations and symbols are TeX typeset by MathJax (loaded and run by ../../../shared/src/logic/ui.js, after every redraw).

import { el, typesetWhenDrawn } from "../../../shared/src/logic/ui.js";
import { mountLogicShell } from "../../../shared/src/logic/chrome.js";
import { realView } from "./view/real.js";
import { convertView } from "./view/convert.js";
import { signedView } from "./view/signed.js";
import { addView } from "./view/add.js";
import { bcdView } from "./view/bcd.js";
import { codesView } from "./view/codes.js";
import { readParams, TASKS } from "./params.js";
import { UI, FRAME } from "./strings.js";

const TASK_NAMES = Object.fromEntries(TASKS.map((t, i) => [t, UI.tasks[i]]));
const KIND_OF = { fixed: "fixed", float: "float" };   // the task name given to view/real.js

export function mount(root, { params, chrome = false, embedded = false, links, storage } = {}) {
  const shell = mountLogicShell(root, { current: "number-systems", chrome, options: { embedded, links, storage } });
  // In the chrome the task tabs stay in the toolbar and each task's inputs go to the Inputs pane.
  const panel = { ...shell, group: shell.inputGroup };
  const q = params ?? new URLSearchParams();   // the page passes its address; a host passes nothing
  const p = readParams(q);
  const taskTabs = shell.tabs(UI.task, TASKS.map((t) => [TASK_NAMES[t], () => setTask(t)]), TASK_NAMES[p.task]);
  taskTabs.el.classList.add("ns-tabs");   // its own look in numbers.css
  shell.group(UI.task, taskTabs.el);
  const convertPane = convertView(panel, p.convert);
  // Signed reads n, base, w and sys from the address (the old Integers addresses and task=signed); Convert uses n for another entry.
  const signedPane = signedView(panel, p.task === "signed" ? { n: q.get("n"), base: q.get("base"), w: q.get("w"), sys: q.get("sys") } : {});
  const addPane = addView(panel, p.task === "add" ? p.add : {});
  const bcdPane = bcdView(panel, p.task === "bcd" ? p.bcd : {});
  const codesPane = codesView(panel, p.task === "codes" ? p.codes : {});
  typesetWhenDrawn(shell.main);

  // Each task is a view: toolbar groups and a pane. Fixed and floating point are built the first time they are chosen;
  // each keeps its entries while another task is shown.
  const later = () => ({ groups: [], pane: el("p", { className: "an-note", textContent: FRAME.later }) });
  const views = { convert: { groups: convertPane.groups, pane: convertPane.pane }, signed: { groups: signedPane.groups, pane: signedPane.pane }, add: { groups: addPane.groups, pane: addPane.pane }, bcd: { groups: bcdPane.groups, pane: bcdPane.pane }, codes: { groups: codesPane.groups, pane: codesPane.pane } };
  function setTask(task) {
    if (!views[task]) {
      views[task] = KIND_OF[task] ? realView(KIND_OF[task], panel, p.task === task ? q : undefined) : later();
      shell.main.append(views[task].pane);
    }
    for (const [k, v] of Object.entries(views)) {
      v.pane.hidden = k !== task;
      for (const g of v.groups) g.hidden = k !== task;
    }
    taskTabs.select(TASK_NAMES[task]);
    return views[task];
  }
  shell.main.append(convertPane.pane, signedPane.pane, addPane.pane, bcdPane.pane, codesPane.pane);
  setTask(p.task);
  const { number: text, base, width, system, sample, draw } = signedPane;
  return { destroy: () => shell.destroy(), text, base, width, system, sample, draw, setTask, convert: convertPane, signed: signedPane, add: addPane, bcd: bcdPane, codes: codesPane, task: () => p.task };
}
