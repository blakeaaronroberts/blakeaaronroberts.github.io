// RAIL1: the top rail's order, the same on every tool and the Workbench.
//   left:   the frame selector, then the figure title and save state
//   centre: the tool's commands, icons only
//   right:  Undo, Redo, Open project, Open, New, Save (icons, one group), then Export, the one text button
//
//   TOP_RIGHT                    the data-cmd (or data-top, for a tool with its own handler names) ids of the right group, in order
//   TOP_TEXT                     the classes whose own text the rail may show (title, save state, frame selector, Export, phone ⋯)
//   TOP_ICONS                    16-unit icons for commands the shared icon set lacks (data-cmd -> paths)
//   arrangeTopRail(root)         moves the rail control (Undo, Redo, Open) into the toolbar's right group with the others, and the frame
//                                selector before the title. Every button keeps its data-cmd, so the tool's handlers run unchanged.
//   centreTools(bar)             puts the tool groups at the middle of the bar: a margin before the first one, or a narrower title
//   textItems(toolbar)           the elements in the toolbar that show text of their own
import { SHELLUI } from "../../strings.js";
export const TOP_RIGHT = ["undo", "redo", "openproject", "open", "new", "save", "saveProject", "saveJson", "exportpng", "exportsteps", "export", "exportWindow"];
export const TOP_TEXT = ["fe-name-title", "fe-save-text", "fe-stepword", "fe-stepno", "fe-export", "fe-more"];
export const TOP_ICONS = {
  gridhalf: '<path d="M2 2h12v12H2zM8 2v12M2 8h12"/>',
  gridfull: '<path d="M2 2h12v12H2z"/><path d="M5 5h.01M11 5h.01M5 11h.01M11 11h.01"/>',
  openproject: '<path d="M2 4h4l1.5 2H14v7H2z"/><path d="M5 9h6"/>',
  frameprev: '<path d="M10 3L5 8l5 5"/>',
  framenext: '<path d="M6 3l5 5-5 5"/>',
  sample: '<path d="M2 3h12v10H2zM2 6.5h12M6 6.5V13"/>',
  goal: '<circle cx="8" cy="8" r="6"/><circle cx="8" cy="8" r="2.5"/>',
  mode: '<path d="M2 5h12M2 11h12M6 3v4M10 9v4"/>',
  views: '<path d="M2 3h12v10H2zM8 3v10"/>',
  task: '<path d="M6 4h8M6 8h8M6 12h8M2.5 4h.01M2.5 8h.01M2.5 12h.01"/>',
  group: '<path d="M2 2h12v12H2z"/><path d="M5 6h6v4H5z"/>',
  output: '<path d="M2 8h11M10 5l3 3-3 3"/>',
  machine: '<circle cx="4" cy="10" r="2.5"/><circle cx="12" cy="10" r="2.5"/><path d="M4.5 6C6 3 10 3 11.5 6"/>',
  arc: '<path d="M2 12C4 4 10 3 13 8M13 4v4H9"/>',
  resetstate: '<circle cx="11" cy="8" r="3.5"/><path d="M1 8h6M4.5 5.5L7 8l-2.5 2.5"/>',
  encoding: '<path d="M3 5v6M6.5 5h3v6h-3zM13 5v6"/>',
  labelmode: '<path d="M3 4h10M8 4v9"/>',
};

export function arrangeTopRail(root) {
  const bar = root.querySelector(".fe-toolbar"), ctl = root.querySelector(".fe-rail-ctl");
  if (!bar || !ctl || bar.contains(ctl)) return;
  const tail = [...root.querySelectorAll(".fe-toolbar > input"), ...root.querySelectorAll(".fe-toolbar > .fe-more")];
  ctl.remove();
  ctl.className = "fe-rail-ctl fe-group fe-group-end";
  ctl.setAttribute("aria-label", SHELLUI.openSaveAndExport);
  bar.append(ctl);
  for (const id of TOP_RIGHT) { const b = bar.querySelector(`[data-cmd="${id}"]`) ?? bar.querySelector(`[data-top="${id}"]`); if (b) { b.remove(); ctl.append(b); } }   // in order
  const frames = bar.querySelector('[aria-label="Cycles"]');
  if (frames) { frames.remove(); frames.className = (frames.className ?? "").replace(/\bfe-group-end\b/, "").trim(); bar.prepend(frames); }
  for (const g of bar.querySelectorAll(".fe-group")) if (g !== ctl && !g.children.length && !g.classList?.contains?.("fe-rail-menus") && !(g.className ?? "").includes("fe-rail-menus")) g.remove();
  // STAB2: Keys and the rest stay with the tools; only the right group is pushed to the edge.
  for (const g of bar.querySelectorAll(".fe-group-end")) if (g !== ctl) g.className = g.className.replace(/\bfe-group-end\b/, "").trim();
  for (const t of tail) { t.remove(); bar.append(t); }
}

/** The groups that hold a tool's own commands; the bar centres on these. */
const CORE = ["Tool", "Edit", "Clipboard", "View", "Views", "Map", "Input", "Working", "Task", "Function", "Machine menus"];
const NAME_MIN = 80;
export function centreTools(bar) {
  const name = bar.querySelector(".fe-name"), end = bar.querySelector(".fe-rail-ctl");
  if (!bar.getBoundingClientRect || !bar.clientWidth || !end?.getBoundingClientRect) return;
  const kids = [...bar.children], from = Math.max(kids.indexOf(name), kids.findIndex((k) => k.getAttribute("aria-label") === SHELLUI.cycles));
  const mids = kids.slice(from + 1, kids.indexOf(end)).filter((g) => g.classList.contains("fe-group"));
  for (const g of mids) g.style.marginLeft = "";
  if (name) name.style.width = "";
  const box = (e) => e.getBoundingClientRect(), shown = mids.filter((g) => box(g).width > 0);
  if (!shown.length || box(bar).width < 600 || box(end).top >= box(shown[0]).bottom) return;   // a phone, or a bar on two rows
  const core = shown.filter((g) => CORE.includes(g.getAttribute("aria-label"))), set = core.length ? core : shown;
  const gap = () => { const b = box(bar); return (b.left + b.right) / 2 - (box(set[0]).left + box(set.at(-1)).right) / 2; };
  if (gap() < 0 && name) name.style.width = `${Math.max(NAME_MIN, box(name).width + gap())}px`;
  const free = box(end).left - box(shown.at(-1)).right, move = Math.min(gap(), free);
  if (move > 0) shown[0].style.marginLeft = `${move}px`;
}

export function textItems(bar) {
  const len = (n) => String(n.textContent ?? "").trim().length;
  const all = []; const walk = (n) => { for (const c of n.children) { all.push(c); walk(c); } }; walk(bar);
  return all.filter((el) => {
    const own = len(el) - [...el.children].reduce((n, c) => n + len(c), 0);
    return own > 0 && !["svg", "path", "script", "style"].includes(el.tagName?.toLowerCase());
  });
}
