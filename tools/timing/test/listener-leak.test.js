// UXFIX-C: listeners on hosts that outlive the tool (root, controlsRoot, viewTabsRoot) go through life.on so destroy() removes them.
import { lifetime } from "../../shared/src/editor/lifetime.js";
const assert = (c, m) => { if (!c) throw new Error(m); };
const read = (f) => Deno.readTextFileSync(new URL("../src/" + f, import.meta.url));

Deno.test("UXFIX-C: app.js adds no listener straight to a host that survives destroy()", () => {
  const bad = read("app.js").split("\n").map((l, i) => [i + 1, l.replace(/\/\/.*$/, "")])
    .filter(([, l]) => /\b(root|controlRoot|controlsRoot|viewTabsRoot|host)\.addEventListener\(/.test(l)).map(([n]) => n);
  assert(bad.length === 0, "host.addEventListener on lines " + bad.join(", "));
});

Deno.test("UXFIX-C: mount, destroy, remount into one host fires a handler once", () => {
  const host = new EventTarget(); let fired = 0;
  for (let i = 0; i < 2; i++) { const life = lifetime(); life.on(host, "click", () => fired++); if (i === 0) life.dispose(); }
  host.dispatchEvent(new Event("click"));
  assert(fired === 1, "fired " + fired);
});
