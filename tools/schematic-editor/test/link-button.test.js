// UXFIX-E (Blake's decision): the top rail has no "Link switches" button. The link logic stays (doc.js linkSwitches).

import { assert } from "./helpers.js";

const app = await Deno.readTextFile(new URL("../src/app.js", import.meta.url));

Deno.test("the top rail has no Link switches button", () => {
  assert(!app.includes('btn("link", "Link switches"'), "button still in the rail");
  assert(app.includes("D.linkSwitches("), "the link command still calls doc.js");
});
