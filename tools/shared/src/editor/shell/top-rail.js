// RAIL1: the top rail's order, the same on every tool and the Workbench.
//   left:   the frame selector, then the figure title and save state
//   centre: the tool's commands, icons only
//   right:  Undo, Redo, Open project, Open, New, Save (icons, one group), then Export, the one text button
//
//   TOP_RIGHT                    the data-cmd ids of the right group, in order
//   TOP_TEXT                     the classes whose own text the rail may show (title, save state, frame selector, Export, phone ⋯)
//   TOP_ICONS                    16-unit icons for commands the shared icon set lacks (data-cmd -> paths)
//   arrangeTopRail(root)         moves the rail control (Undo, Redo, Open) into the toolbar's right group with the others, and the frame
//                                selector before the title. Every button keeps its data-cmd, so the tool's handlers run unchanged.
//   textItems(toolbar)           the elements in the toolbar that show text of their own
export const TOP_RIGHT = ["undo", "redo", "openproject", "open", "new", "save", "export", "exportWindow"];
export const TOP_TEXT = ["fe-name-title", "fe-save-text", "fe-stepword", "fe-stepno", "fe-export", "fe-more"];
export const TOP_ICONS = {
  gridhalf: '<path d="M2 2h12v12H2zM8 2v12M2 8h12"/>',
  gridfull: '<path d="M2 2h12v12H2z"/><path d="M5 5h.01M11 5h.01M5 11h.01M11 11h.01"/>',
  openproject: '<path d="M2 4h4l1.5 2H14v7H2z"/><path d="M5 9h6"/>',
  frameprev: '<path d="M10 3L5 8l5 5"/>',
  framenext: '<path d="M6 3l5 5-5 5"/>',
};

export function arrangeTopRail(root) {
  const bar = root.querySelector(".fe-toolbar"), ctl = root.querySelector(".fe-rail-ctl");
  if (!bar || !ctl || bar.contains(ctl)) return;
  const tail = [...root.querySelectorAll(".fe-toolbar > input"), ...root.querySelectorAll(".fe-toolbar > .fe-more")];
  ctl.remove();
  ctl.className = "fe-rail-ctl fe-group fe-group-end";
  ctl.setAttribute("aria-label", "Open, save and export");
  bar.append(ctl);
  for (const id of TOP_RIGHT) { const b = bar.querySelector(`[data-cmd="${id}"]`); if (b) { b.remove(); ctl.append(b); } }   // in order
  const frames = bar.querySelector('[aria-label="Frames"]');
  if (frames) { frames.remove(); frames.className = (frames.className ?? "").replace(/\bfe-group-end\b/, "").trim(); bar.prepend(frames); }
  for (const g of bar.querySelectorAll(".fe-group")) if (g !== ctl && !g.children.length && !g.classList?.contains?.("fe-rail-menus") && !(g.className ?? "").includes("fe-rail-menus")) g.remove();
  for (const t of tail) { t.remove(); bar.append(t); }
}

export function textItems(bar) {
  const len = (n) => String(n.textContent ?? "").trim().length;
  const all = []; const walk = (n) => { for (const c of n.children) { all.push(c); walk(c); } }; walk(bar);
  return all.filter((el) => {
    const own = len(el) - [...el.children].reduce((n, c) => n + len(c), 0);
    return own > 0 && !["svg", "path", "script", "style"].includes(el.tagName?.toLowerCase());
  });
}
