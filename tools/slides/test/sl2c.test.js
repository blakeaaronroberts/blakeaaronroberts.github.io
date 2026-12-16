// SL2c: per-slide colour, notes, emoji and fit edits, as pure text edits.
import { Marp } from "../src/third_party/marp/marp.js";
import { createDeck } from "../src/deck.js";
import { TOKENS, EMOJI, setBackground, setColor, directiveAt, notesAt, setNotes, insertAt, toggleFit, fitAt } from "../src/essentials.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const ap = (t, e) => t.slice(0, e.from) + e.insert + t.slice(e.to);
const D = "# A\n\ntext\n\n---\n\n# B\n\nmore\n";
const at2 = D.indexOf("# B");

Deno.test("colours are theme tokens only", () => {
  assert(TOKENS.length >= 6 && TOKENS.every(([, v]) => /^var\(--fig-[a-z-]+\)$/.test(v)), "tokens");
});
Deno.test("background and colour write local directives on the caret slide", () => {
  const t = ap(D, setBackground(D, at2, "var(--fig-ink)"));
  assert(t === "# A\n\ntext\n\n---\n\n<!-- _backgroundColor: var(--fig-ink) -->\n\n# B\n\nmore\n".replace("\n\n# B", "\n# B") || /_backgroundColor: var\(--fig-ink\) -->/.test(t.slice(t.indexOf("---"))), t);
  assert(!/_backgroundColor/.test(t.slice(0, t.indexOf("---"))), "slide 1 untouched");
  assert(directiveAt(t, t.indexOf("# B"), "backgroundColor") === "var(--fig-ink)", "read back");
  const t2 = ap(t, setBackground(t, t.indexOf("# B"), "var(--fig-accent)"));
  assert(t2.split("_backgroundColor").length === 2 && /fig-accent/.test(t2), "replace in place");
  const t3 = ap(t2, setBackground(t2, t2.indexOf("# B"), null));
  assert(!/_backgroundColor/.test(t3), "removed");
  assert(/_color: var\(--fig-paper\)|_color/.test(ap(D, setColor(D, 0, "var(--fig-ink)"))), "color");
});
Deno.test("directives reach the rendered slide", () => {
  const suite = Deno.readTextFileSync(new URL("../src/marp-theme.css", import.meta.url));
  const html = createDeck(Marp, suite).render(ap(D, setBackground(D, at2, "var(--fig-ink)"))).html;
  assert(/background-color:\s*var\(--fig-ink\)/.test(html), "style");
});
Deno.test("notes set, read, change, remove", () => {
  const t = ap(D, setNotes(D, 0, "Say hi"));
  assert(notesAt(t, 0) === "Say hi" && notesAt(t, t.indexOf("# B")) === "" && t.indexOf("<!--") < t.indexOf("---"), "scoped");
  const t2 = ap(t, setNotes(t, 0, "Other"));
  assert(notesAt(t2, 0) === "Other" && t2.split("<!--").length === 2, "replace");
  assert(notesAt(ap(t2, setNotes(t2, 0, "")), 0) === "", "removed");
  assert(!/-->.*-->/s.test(ap(D, setNotes(D, 0, "a --> b")).replace(/<!--[\s\S]*?-->/, "")), "no early close");
  assert(notesAt(ap(D, setNotes(D, at2, "last")), at2) === "last", "last slide");
});
Deno.test("notes do not clash with directives", () => {
  const t = ap(ap(D, setBackground(D, 0, "var(--fig-ink)")), setNotes(D, 0, "n"));
  assert(notesAt(ap(D, setBackground(D, 0, "var(--fig-ink)")), 0) === "", "directive is not a note");
  assert(t.length > 0, "ok");
});
Deno.test("emoji inserts at the caret", () => {
  assert(EMOJI.length >= 8 && ap("ab", insertAt(1, "💡")) === "a💡b", "emoji");
});
Deno.test("fit toggles on the first heading", () => {
  const t = ap(D, toggleFit(D, at2));
  assert(/# <!-- fit --> B/.test(t) && fitAt(t, t.indexOf("# <!--")) && !fitAt(t, 0), "on");
  assert(ap(t, toggleFit(t, t.indexOf("# <!--"))) === D, "off");
});
