// BUG1: the theme watcher waits for the swap to settle and calls once.
import { watchTheme } from "../src/themewatch.js";
const eq = (a, b) => { if (a !== b) throw new Error(`expected ${b}, got ${a}`); };

Deno.test("watchTheme: a burst of changes calls once, after the wait; stopping cancels", async () => {
  const made = [];
  globalThis.MutationObserver = class { constructor(f) { this.f = f; made.push(this); } observe() {} disconnect() { this.gone = true; } };
  let calls = 0;
  const stop = watchTheme({ head: {}, body: {}, documentElement: {} }, () => calls++, { wait: 10, scopes: [{}] });
  eq(made.length, 4, "head, body, root and one scope");
  made[0].f(); made[1].f(); made[3].f();
  eq(calls, 0);
  await new Promise((r) => setTimeout(r, 40));
  eq(calls, 1);
  made[0].f(); stop();
  await new Promise((r) => setTimeout(r, 40));
  eq(calls, 1);
  eq(made.every((o) => o.gone), true);
});
