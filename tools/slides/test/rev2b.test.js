// REV2b-S1: exported and rendered slide HTML carries nothing active.
import { sanitizeHtml, exportHtml } from "../src/deck.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const BAD = [
  "<script>alert(1)</script>", "<SCRIPT src=x></SCRIPT>", "<img src=x onerror=alert(1)>", "<img src=x onerror='alert(1)'>",
  "<svg onload=alert(1)></svg>", "<a href=javascript:alert(1)>x</a>", "<a href=\"javascript:alert(1)\">x</a>",
  "<a href=\"  JaVa\tScRiPt:alert(1)\">x</a>", "<a href=\"&#106;avascript:alert(1)\">x</a>", "<a href=\"jav&#x61;script:alert(1)\">x</a>",
  "<a href=\"&#x6A;&#x61;vascript&colon;alert(1)\">x</a>", "<iframe srcdoc=\"<script>1</script>\"></iframe>",
  "<a xlink:href=\"javascript:1\">x</a>", "<form action=javascript:1><button formaction=javascript:1>", "<a href=\"data:text/html,<script>1</script>\">x</a>",
  "<scr<script>ipt>alert(1)</scr</script>ipt>", "<img src=x onerror\n=alert(1)>", "<div style=\"width:expression(alert(1))\">",
];
Deno.test("sanitizeHtml strips every payload", () => {
  for (const p of BAD) {
    const out = sanitizeHtml(`<p>ok</p>${p}`);
    assert(!/<script|<iframe|\son\w+\s*=|javascript\s*:|expression\s*\(|srcdoc|formaction|<form|data:text\/html/i.test(out.replace(/&#?\w+;/g, (e) => e)), `left in: ${p} -> ${out}`);
    assert(out.includes("<p>ok</p>"), "keeps safe html");
  }
});
Deno.test("sanitizeHtml leaves plain markup", () => {
  const h = "<p class=\"a\" style=\"color:red\"><b>x</b> <a href=\"https://e.org/?a=1&amp;b=2\">l</a><img src=\"data:image/png;base64,AA\"></p>";
  assert(sanitizeHtml(h) === h, sanitizeHtml(h));
});
Deno.test("exportHtml sanitises what it is given and escapes the title", () => {
  const out = exportHtml({ title: "<script>t</script>", html: "<section><img src=x onerror=alert(1)><script>evil()</script><a href=javascript:1>x</a></section>", css: "p{}</style><script>evil2()</script>" });
  assert(!/evil\(|onerror|javascript:|<script>t/.test(out), out);
  assert((out.match(/<script>/g) ?? []).length === 1, "only the nav script");
});
