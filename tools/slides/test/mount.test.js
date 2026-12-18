// SL1.2: mount() and destroy() run against a minimal DOM stub (dom-stub.js). Catches an undefined name at mount (the old themeWatch
// bug) and a listener, observer or timer left behind by destroy(). Run: quarto run tools/slides/test/run.js

import { installDom } from "./dom-stub.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };

async function withMount(fn) {
  const dom = installDom();
  try {
    const { mount } = await import("../src/index.js");
    await fn(dom, mount);
  } finally { dom.restore(); }
}
const doc = (dom) => dom.document;

Deno.test("mount() runs without throwing and wires listeners and the theme watch", () => withMount(async (dom, mount) => {
  const tool = await mount(dom.element(), {});
  assert(typeof tool.destroy === "function" && tool.commands().includes("print"), "tool shape");
  assert(dom.log.listeners.size > 0, "no listeners wired");
  assert(dom.log.observers.size === 4, `theme watch and pane observers: ${dom.log.observers.size}`);
  tool.destroy();
}));

Deno.test("destroy() removes every observer and timer, and clears the element", () => withMount(async (dom, mount) => {
  const el = dom.element();
  const tool = await mount(el, {});
  tool.app.source.value = "# changed";
  for (const fn of tool.app.source._ls.get("input")) fn();   // arms the 250 ms draft timer
  assert(dom.log.timers.size > 0, "input did not arm a timer");
  tool.destroy();
  assert(dom.log.observers.size === 0, `observers left: ${dom.log.observers.size}`);
  assert(dom.log.timers.size === 0, `timers left: ${dom.log.timers.size}`);
  assert(el.children.length === 0 && el.innerHTML === "", "element not cleared");
}));

Deno.test("destroy() leaves no listener on the page or its window (element listeners go with the element)", () => withMount(async (dom, mount) => {
  const tool = await mount(dom.element(), {});
  const page = new Set([doc(dom), doc(dom).defaultView, doc(dom).body, doc(dom).head, doc(dom).documentElement]);
  tool.destroy();
  const left = [...dom.log.listeners].filter(([n]) => page.has(n)).map(([, t]) => t);
  assert(left.length === 0, `listeners left on the page: ${left}`);
}));

Deno.test("destroy() twice is safe", () => withMount(async (dom, mount) => {
  const tool = await mount(dom.element(), {});
  tool.destroy(); tool.destroy();
  assert(dom.log.observers.size === 0 && dom.log.timers.size === 0, "left over");
}));

Deno.test("mount after destroy works, and the two mounts do not share state", () => withMount(async (dom, mount) => {
  const a = await mount(dom.element(), {});
  a.destroy();
  const b = await mount(dom.element(), {});
  assert(dom.log.observers.size === 4, `observers: ${dom.log.observers.size}`);
  b.destroy();
  assert(dom.log.observers.size === 0 && dom.log.timers.size === 0, "left over");
}));

Deno.test("UXFIX-D: Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z reach the store from the slide list; text fields keep native undo", () => withMount(async (dom, mount) => {
  const el = dom.element();
  const tool = await mount(el, {});
  const src = tool.app.source, first = src.value;
  const fire = (target, init) => { let p = false; const e = { key: "z", target, preventDefault() { p = true; }, stopPropagation() {}, ...init }; for (const fn of el._ls.get("keydown") ?? []) fn(e); return p; };
  src.value = first + "\nx";
  for (const fn of src._ls.get("input")) fn();
  const list = dom.element();
  assert(fire(list, { ctrlKey: true }) && src.value === first, "Ctrl+Z on non-text target undoes");
  assert(fire(list, { ctrlKey: true, key: "y" }) && src.value === first + "\nx", "Ctrl+Y redoes");
  fire(list, { ctrlKey: true });
  assert(fire(list, { ctrlKey: true, key: "Z", shiftKey: true }) && src.value === first + "\nx", "Ctrl+Shift+Z redoes");
  const ta = dom.element(); ta.tagName = "TEXTAREA"; const before = src.value;
  assert(!fire(ta, { ctrlKey: true }) && src.value === before, "text field keeps native undo");
  tool.destroy();
}));
