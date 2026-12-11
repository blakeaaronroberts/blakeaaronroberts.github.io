// BUG1: coming back to a module opens exactly the panes the rail will say are open.
import { openFor } from "../../shared/src/editor/shell/rail.js";
const eq = (a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };
const panes = [{ key: "a" }, { key: "doc1", group: true }, { key: "doc2", group: true }];

Deno.test("openFor: unknown and repeated keys are dropped", () => eq(openFor(["a", "a", "gone"], panes), ["a"]));
Deno.test("openFor: document panes open one at a time, the last saved wins", () => eq(openFor(["doc1", "a", "doc2"], panes), ["a", "doc2"]));
Deno.test("openFor: nothing saved opens nothing", () => { eq(openFor(undefined, panes), []); eq(openFor([], panes), []); });
