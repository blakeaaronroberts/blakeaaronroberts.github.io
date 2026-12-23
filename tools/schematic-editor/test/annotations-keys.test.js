// UXFIX-E: a file's annotations can carry prototype-like keys; editorDataOf must not let them reach the object's prototype.

import { editorDataOf } from "../src/annotations.js";
import { assert, assertEquals } from "./helpers.js";

Deno.test("editor data skips __proto__, constructor and prototype keys", () => {
  const raw = JSON.parse('{"annotations":{"schematic-editor":{"__proto__":{"polluted":true},"constructor":"x","prototype":"y","grid":2}}}');
  const d = editorDataOf(raw);
  assertEquals(Object.getPrototypeOf(d), Object.prototype);
  assertEquals({}.polluted, undefined);
  assert(!Object.hasOwn(d, "__proto__"));
  assert(!Object.hasOwn(d, "constructor"));
  assert(!Object.hasOwn(d, "prototype"));
  assertEquals(d.grid, 2);
});
