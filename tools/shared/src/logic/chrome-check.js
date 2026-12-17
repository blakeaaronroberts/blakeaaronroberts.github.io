// SHELL2.11: the assertions every logic page's chrome test makes. Test helper: no DOM of its own.
export function checkChrome(root, assert, { exportable = true } = {}) {
  const has = (s) => !!root.querySelector(s);
  assert(has(".fe") && has(".fe-status") && has('[data-cmd="help"]'), "shell, status line and Keys");
  assert(has(".fe-inputs-pane") && has(".fe-results-pane"), "Inputs and Results panes");
  const off = (id) => root.querySelector(`[data-cmd="${id}"]`)?.disabled === true;   // SHELL3: the rail's control is always there; a tool without it has it disabled
  assert(off("undo") && off("redo") && off("open"), "no history and no Open: the rail's Undo, Redo and Open are disabled");
  assert(has('[data-cmd="exportWindow"]') === exportable, "Export button");
}

/** A tool mounted `embedded` in a host's box: no link leaves it, the shell is marked and storage keys are its own. */
export function checkEmbed(root, assert, keys) {
  for (const a of root.querySelectorAll("a[href]")) assert(a.getAttribute("href").startsWith("#"), "no link leaves the embed");
  assert(!root.querySelector("[data-leaves]"), "nothing that leaves");
  assert(root.querySelector(".fe")?.hasAttribute("data-embed"), "marked as an embed");
  const own = keys.filter((k) => k !== "fe-copy-format");   // the copy buttons' own preference (output-actions.js), not the chrome's
  assert(own.length > 0 && own.every((k) => k.startsWith("embed/")), `embed storage keys: ${keys.join(", ")}`);
}
