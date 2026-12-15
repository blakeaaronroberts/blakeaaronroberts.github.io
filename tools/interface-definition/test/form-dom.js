// The shared shell's DOM stand-in plus the form properties the view sets. No browser. Not shipped.
import { fakeEnv, element } from "../../shared/test/shell-dom.js";

export function installDom(width = 1280) {
  const { doc, win } = fakeEnv();
  const create = doc.createElement;
  doc.createElement = (tag) => Object.assign(create(tag), { value: "", type: "", id: "", checked: false });
  win.innerWidth = width;
  globalThis.document = doc;
  globalThis.MutationObserver ??= class { observe() {} disconnect() {} };
  globalThis.ResizeObserver ??= class { observe() {} disconnect() {} };
  globalThis.requestAnimationFrame ??= (f) => f();
  const root = element("div", doc);
  root.clientWidth = width;
  return { doc, win, root };
}
