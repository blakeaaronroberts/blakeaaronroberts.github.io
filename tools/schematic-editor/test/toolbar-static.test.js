// PERF2 step 2: the toolbar's button groups come from a small static module (toolbar.js), so the Figure Editor
// paints its shell without loading app.js (255 KB). app.js reuses the same definitions.

import { assert } from "./helpers.js";

const dir = decodeURIComponent(new URL("../src/", import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, "$1");
const read = (name) => Deno.readTextFileSync(dir + name);
const figure = decodeURIComponent(new URL("../../figure-editor/src/index.js", import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, "$1");

Deno.test("toolbar.js exists and exports the button groups without importing app.js", () => {
  const src = read("toolbar.js");
  assert(/export function toolbarGroups\(/.test(src), "exports toolbarGroups");
  assert(!/^import .*app\.js"/m.test(src), "does not import app.js");
});

Deno.test("app.js takes the buttons from toolbar.js and no longer defines them", () => {
  const src = read("app.js");
  assert(/from "\.\/toolbar\.js"/.test(src), "imports from toolbar.js");
  assert(!/^export function toolbarGroups\(/m.test(src), "no local toolbarGroups");
});

Deno.test("the Figure Editor shell does not await the editor module for its toolbar", () => {
  const src = Deno.readTextFileSync(figure);
  assert(!/await schematic\.toolbarGroups\(\)/.test(src), "no await on toolbarGroups before the shell paints");
});

Deno.test("schematic index re-exports the static toolbar, not a dynamic import of app.js", () => {
  const src = read("index.js");
  assert(/export \{ toolbarGroups \} from "\.\/toolbar\.js"/.test(src), "re-exports from toolbar.js");
  assert(!/toolbarGroups\(\) \{ return \(await import/.test(src), "no dynamic app.js import");
});
