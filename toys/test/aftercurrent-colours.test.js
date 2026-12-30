// Colours that come from page tokens keep their order on the way to the worker.
import { ink } from "../../assets/js/aftercurrent-art.js";
const ok = (a) => {
  if (!a) throw Error("assertion failed");
};
Deno.test("ink passes resolved token strings through in palette order", () => {
  const css = ["a", "b", "c", "d", "e", "f", "g", "h"];
  ok(ink(css, 0) === "a");
  ok(ink(css, 5) === "f");
  ok(ink(css, 7) === "h");
});
