// STAB1-secsl: exported HTML allows no inline script except its own hashed nav script.
import { exportHtml, sha256b64 } from "../src/deck.js";
import { assert, assertEquals } from "../../schematic-editor/test/helpers.js";

Deno.test("sha256 matches crypto", async () => {
  for (const s of ["", "abc", "x".repeat(200)]) {
    const d = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
    assertEquals(sha256b64(s), btoa(String.fromCharCode(...d)));
  }
});

Deno.test("export CSP has no script unsafe-inline; hash matches the only script", () => {
  const evil = '<section><script>alert(1)</script><img src="data:image/png;base64,AA" onerror="alert(2)"><a href="javascript:alert(3)">x</a><svg onload=alert(4)></svg></section>';
  const out = exportHtml({ html: evil, css: "" });
  const csp = out.match(/Content-Security-Policy" content="([^"]*)"/)[1];
  assert(!/script-src[^;]*unsafe-inline/.test(csp), csp);
  assert(!/alert\(/.test(out), "deck script gone");
  assert(!/onerror|onload|javascript:/i.test(out), "handlers and js urls gone");
  const scripts = [...out.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assertEquals(scripts.length, 1);
  assert(csp.includes(`'sha256-${sha256b64(scripts[0][1])}'`), "hash covers nav script");
});
