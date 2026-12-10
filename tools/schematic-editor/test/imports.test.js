// Guard: every live name in src/ is defined or imported (SCH1.4 dropped two live imports and the page failed to load).
// Runs `deno lint --rules-include=no-undef`; browser globals and the two comma-list exports the linter misreads are allowed.

import { assertEquals } from "./helpers.js";

const BROWSER = new Set(["document", "window", "innerWidth", "innerHeight", "getComputedStyle", "matchMedia", "CSS", "HTMLElement", "HTMLInputElement", "HTMLTextAreaElement", "requestAnimationFrame", "MutationObserver", "ResizeObserver", "Image", "SINGLE_BELOW", "RADIUS"]);

Deno.test("no undefined names in src (dropped-import guard)", async () => {
  const src = decodeURIComponent(new URL("../src/", import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, "$1");
  const r = await new Deno.Command(Deno.execPath(), {
    args: ["lint", "--no-config", "--rules-include=no-undef", "--json", src], stdout: "piped", stderr: "piped",
  }).output();
  const found = JSON.parse(new TextDecoder().decode(r.stdout)).diagnostics
    .filter((d) => d.code === "no-undef")
    .map((d) => `${d.filename.split(/[\\/]/).pop()}: ${d.message.replace(/ is not defined.*/, "")}`)
    .filter((s) => !BROWSER.has(s.split(": ")[1]));
  assertEquals([...new Set(found)], []);
});
