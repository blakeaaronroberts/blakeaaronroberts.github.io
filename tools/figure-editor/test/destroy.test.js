// FE-DESTROY: everything the Figure Editor's shell registers on window and document is given back by its lifetime.
import { lifetime } from "../../shared/src/editor/lifetime.js";
import { tabKeys } from "../src/index.js";
import { layoutPresets, sectionMenus } from "../src/menus.js";

const assert = (c, m = "assertion failed") => { if (!c) throw new Error(m); };

/** A node that answers anything: methods do nothing, children are more nodes. Its listeners are not counted. */
const node = () => new Proxy({ dataset: {}, style: {}, textContent: "", children: [], isConnected: true, getBoundingClientRect: () => ({}) }, {
  get: (t, k) => (k in t ? t[k] : k === "querySelectorAll" ? () => [] : k === "classList" ? { toggle() {}, contains: () => false } : (() => node())),
  set: (t, k, v) => { t[k] = v; return true; },
});


Deno.test("tabKeys, sectionMenus and layoutPresets leave nothing on window, document or an observer after dispose", () => {
  let added = 0, removed = 0, observing = 0, disconnected = 0;
  const target = () => ({ addEventListener() { added++; }, removeEventListener() { removed++; } });
  const saved = { window: globalThis.window, document: globalThis.document, MutationObserver: globalThis.MutationObserver };
  globalThis.window = Object.assign(target(), { innerWidth: 800 });
  globalThis.document = Object.assign(target(), { createElement: () => node(), activeElement: null });
  globalThis.MutationObserver = class { observe() { observing++; } disconnect() { disconnected++; } };
  try {
    const element = node(), tool = { command() {} };
    const life = lifetime();
    tabKeys(element, tool, life);
    sectionMenus(element, tool, life);
    layoutPresets(element, tool, life);
    assert(added >= 4 && observing >= 2, `the shell registers on window, document and observers (${added}, ${observing})`);
    life.dispose();
    assert(removed === added, `every global listener is removed (${removed} of ${added})`);
    assert(disconnected === observing, `every observer is disconnected (${disconnected} of ${observing})`);
    life.dispose();
    assert(removed === added, "a second dispose does nothing");
  } finally { Object.assign(globalThis, saved); }
});

Deno.test("lifetime undoes newest first and survives a failing entry", () => {
  const order = [], life = lifetime();
  life.add(() => order.push(1)); life.add(() => { throw new Error("x"); }); life.add(() => order.push(3));
  life.dispose();
  assert(order.join() === "3,1", order.join());
});
