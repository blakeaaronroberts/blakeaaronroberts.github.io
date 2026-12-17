// Tests for assets/js/beta-reporter.js.  quarto run scripts/test/beta-reporter.test.js
import { cssSelector, visibleText, buildMarkdown, buildIssueUrl, makeDebugState, uaFamily, MAX_URL } from "../../assets/js/beta-reporter.js";
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error("FAIL: " + m); } else console.log("ok: " + m); };
// minimal DOM stub
const mk = (tag, o = {}) => { const n = { nodeType: 1, tagName: tag.toUpperCase(), id: o.id || "", children: [], parentElement: null, textContent: o.text || "", cloneNode() { return { textContent: this.textContent, querySelectorAll: () => ({ forEach() {} }) }; } }; (o.kids || []).forEach((k) => { k.parentElement = n; n.children.push(k); }); return n; };
const a = mk("p"), b = mk("p"), main = mk("main", { id: "m", kids: [a, b] }), root = mk("html", { kids: [main] });
const doc = { documentElement: root }; a.ownerDocument = b.ownerDocument = main.ownerDocument = doc;
ok(cssSelector(b, doc) === "#m > p:nth-of-type(2)", "selector uses id anchor and nth-of-type");
ok(visibleText(mk("input", { text: "secret" })) === "", "input value redacted");
ok(visibleText(mk("textarea", { text: "x" })) === "", "textarea redacted");
ok(visibleText(mk("p", { text: "a ".repeat(100) })).length <= 80, "text truncated to 80");
ok(uaFamily("Mozilla Chrome/120 Safari/537") === "Chrome" && uaFamily("Edg/1 Chrome/1") === "Edge" && uaFamily("Firefox/9") === "Firefox", "ua family");
const inp = { url: "https://x/y", selector: "#m", tag: "p", text: "hi", width: 1, height: 2, theme: "dark", browser: "Chrome", version: "v1", errors: ["e1", "e2", "e3", "e4", "e5", "e6"], note: "broken" };
const md = buildMarkdown(inp);
ok(md.includes("**Page:** https://x/y") && md.includes("`#m`") && md.includes("dark") && md.includes("broken"), "markdown fields");
ok(!md.includes("e1") && md.includes("e6"), "last 5 errors only");
const u = buildIssueUrl({ repo: "o/r", page: "/p", input: inp });
ok(u.startsWith("https://github.com/o/r/issues/new?title=Beta%20bug%3A%20%2Fp&labels=beta-bug&body="), "url shape");
const big = buildIssueUrl({ repo: "o/r", page: "/p", input: { ...inp, errors: Array(5).fill("E".repeat(200)) } });
ok(big.length <= MAX_URL, "url under limit with errors dropped");
const huge = buildIssueUrl({ repo: "o/r", page: "/p", input: { ...inp, note: "n".repeat(9000) } });
ok(huge.length <= MAX_URL, "url under limit with huge note");
const log = []; const s = makeDebugState((v) => log.push(v));
s.toggle(); ok(s.on, "toggle on"); s.toggle(); ok(!s.on, "toggle off"); s.toggle(); s.exit(); ok(!s.on && log.join() === "true,false,true,false", "escape exits, changes reported once");
if (fails) Deno.exit(1);
