// SHELL5 step 7: the Timing Diagram and the right-docked pane. It has no properties pane of its own; it re-measures on the window's
// resize, so a right push must send that event once, with no loop when the re-measure calls the rail again.
import { mountPage, pageSpec } from "../src/shell.js";
import { createShell } from "../../shared/src/editor/shell/index.js";
import { normalizeRail } from "../../shared/src/editor/shell/rail.js";
import { element, fakeEnv } from "../../shared/test/shell-dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
globalThis.MutationObserver ??= class { constructor(f) { this.f = f; } observe() {} disconnect() {} };
globalThis.ResizeObserver ??= class { constructor(f) { this.f = f; } observe() {} disconnect() {} };
globalThis.requestAnimationFrame ??= (f) => f();
const setup = () => { const env = fakeEnv(), root = element("div", env.doc); return { env, root }; };

Deno.test("SHELL5: the Timing page has no properties pane", () => {
  const { env, root } = setup();
  const page = mountPage(root, "b", { win: env.win, doc: env.doc });
  assert(!root.querySelector(".fe-right") && !page.shell.right, "no .fe-right");
});

Deno.test("SHELL5: Timing onRefit with a right push runs once, with no resize loop", () => {
  const { env, root } = setup();
  const props = { title: "Selection", cls: "fe-pane", views: ["timing"], html: "<p></p>" };
  const shell = createShell(root, { ...pageSpec("b"), props }, { win: env.win, doc: env.doc });
  shell.el.style.setProperty = (k, v) => { shell.el.style[k] = v; };
  let ctl = null, resizes = 0;
  const refits = [];
  env.win.dispatchEvent = () => { if (++resizes > 10) throw new Error("resize loop"); ctl?.railSync(); return true; };   // the re-measure reaches the rail again
  ctl = shell.mountPanes({ rail: normalizeRail(undefined, { slide: true }), getView: () => "timing", sheet: false, save: () => {}, onRefit: (was, push) => refits.push([was, push]) });
  ctl.railShow();
  resizes = 0; refits.length = 0;
  ctl.props.toggle(true);
  assert(shell.el.dataset.propsPush === "yes", "right push at 1280 px");
  assert(resizes === 1, `one resize, got ${resizes}`);
  assert(JSON.stringify(refits) === "[[false,true]]", JSON.stringify(refits));
});
