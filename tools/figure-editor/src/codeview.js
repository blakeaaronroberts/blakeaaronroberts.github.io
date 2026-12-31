// An IDE-style look for a plain <textarea> of SystemVerilog (SV2): syntax colour, a line-number gutter, alternating
// line shading and the current line marked. The textarea stays the editor: its text is real, selectable, copyable
// and undoable, and its own scrollbars scroll. Behind it a layer of coloured lines is drawn in the same font and
// line height, and both the layer and the gutter follow the textarea's scroll. No dependency; colours are CSS
// classes (.svc-keyword ...) that editor.css fills from theme roles.
//
//   const view = codeView(textarea)   // wraps the textarea where it is; setting textarea.value redraws too
//   view.setMarks(marks, text)        // SV3: lines with a problem (svmarks.js), true of `text`; edits move or clear them
//   view.destroy()
//
// SV4: with the caret next to a bracket or a begin/end, case/endcase, module/endmodule word, both partners are boxed
// (.svc-pair); one with no partner is underlined and tinted as a problem (.svc-unmatched). A hidden status line says it
// in words. Only while the textarea has focus.
//
// SV5: typing ( [ { or " inserts the partner with the caret between, a closer typed before the same closer steps over it,
// Backspace between an empty pair deletes both, and an opener over a selection wraps it (svedit.js; not in comments or strings).
//
// A marked line has a button in the gutter (a square with "!", its message as the tooltip and the accessible name), a
// tint and a dotted underline in the code, so colour is not the only sign. Focusing or clicking the button puts the caret
// at the start of that line. Text assigned from code (a file opened, the circuit changed) drops the marks; the owner
// sets them again if they still apply.

import { MARKS, fill } from "./strings.js";
import { tokenizeLines } from "./svtokens.js";
import { describe, lineOffset, remapMarks, summary } from "./svmarks.js";
import { matchAt } from "./svmatch.js";
import { backspaced, typed } from "./svedit.js";

let counter = 0;

/** Wrap a textarea with colours, a line gutter and problem marks. The textarea stays the real input. */
export function codeView(textarea) {
  const make = (tag, className) => Object.assign(document.createElement(tag), { className });
  const wrap = make("div", "svc");
  const gutter = make("div", "svc-gutter"), numbers = make("div", "svc-numbers");
  const stack = make("div", "svc-stack"), layer = make("div", "svc-layer"), lines = make("div", "svc-lines");
  const said = make("p", "visually-hidden"), paired = make("p", "visually-hidden");
  paired.setAttribute("role", "status");
  said.id = `svc-said-${++counter}`;
  layer.setAttribute("aria-hidden", "true");
  gutter.append(numbers); layer.append(lines);
  textarea.before(wrap);
  stack.append(layer, textarea);
  wrap.append(gutter, stack, said, paired);
  textarea.classList.add("svc-text");

  const described = textarea.getAttribute("aria-describedby");
  let current = -1, frame = 0, marks = [], snapshot = "", focused = document.activeElement === textarea, matchKey = "";

  /** The bracket or block match at the caret, if the textarea has focus. */
  const matchNow = () => (focused ? matchAt(textarea.value, textarea.selectionStart, textarea.selectionEnd) : null);
  const keyOf = (m) => (m ? `${m.matched}:${m.ranges.map((r) => r.start).join(",")}` : "");
  const lineAt = (text, i) => text.slice(0, i).split("\n").length;
  function say(m) {
    if (!m) { paired.textContent = ""; return; }
    const text = textarea.value, word = text.slice(m.ranges[0].start, m.ranges[0].end);
    paired.textContent = m.matched
      ? fill(MARKS.pairs, { word, partner: text.slice(m.partner.start, m.partner.end), line: lineAt(text, m.partner.start) })
      : fill(MARKS.noMatch, { word });
  }

  /** The caret to the start of a marked line, and that line scrolled into the box. */
  function goTo(line, focus) {
    const at = lineOffset(textarea.value, line);
    textarea.setSelectionRange(at, at);
    const style = getComputedStyle(textarea);
    const lh = parseFloat(style.lineHeight) || 20, top = (parseFloat(style.paddingTop) || 0) + (line - 1) * lh;
    if (top < textarea.scrollTop || top + lh > textarea.scrollTop + textarea.clientHeight) textarea.scrollTop = Math.max(0, top - textarea.clientHeight / 3);
    if (focus) textarea.focus();
    mark();
    follow();
  }
  function markButton(m) {
    const b = make("button", "svc-mark");
    b.type = "button"; b.textContent = "!"; b.setAttribute("data-tip", m.messages.join("\n"));
    b.setAttribute("aria-label", describe(m));
    b.addEventListener("focus", () => goTo(m.line, false));
    b.addEventListener("click", () => goTo(m.line, true));
    return b;
  }

  function draw() {
    frame = 0;
    const rows = tokenizeLines(textarea.value);
    const digits = String(rows.length).length;
    wrap.style.setProperty("--svc-digits", String(Math.max(2, digits)));
    const shown = remapMarks(marks, snapshot, textarea.value), at = new Map(shown.map((m) => [m.line, m]));
    const body = document.createDocumentFragment(), nums = document.createDocumentFragment();
    const found = matchNow(), hits = new Map((found?.ranges ?? []).map((r) => [r.start, found.matched ? "svc-pair" : "svc-unmatched"]));
    matchKey = keyOf(found); say(found);
    let offset = 0;
    rows.forEach((tokens, i) => {
      const lineStart = offset; offset += tokens.reduce((n, t) => n + t.text.length, 0) + 1;
      let col = 0;
      const bad = at.get(i + 1);
      const row = make("div", bad ? "svc-line svc-problem" : "svc-line");
      for (const t of tokens) {
        const hit = hits.get(lineStart + col); col += t.text.length;
        const plain = t.type === "space" || t.type === "ident" || t.type === "punct";
        if (plain && !hit) { row.append(t.text); continue; }
        const s = make("span", [hit, plain ? "" : `svc-${t.type}`].filter(Boolean).join(" ")); s.textContent = t.text; row.append(s);
      }
      body.append(row);
      const n = make("div", bad ? "svc-n svc-problem" : "svc-n"), num = make("span", "svc-digits");
      num.textContent = String(i + 1); num.setAttribute("aria-hidden", "true");
      if (bad) n.append(markButton(bad));
      n.append(num);
      nums.append(n);
    });
    lines.replaceChildren(body);
    numbers.replaceChildren(nums);
    said.textContent = summary(shown);
    const ids = shown.length ? [described, said.id].filter(Boolean).join(" ") : described;
    if (ids) textarea.setAttribute("aria-describedby", ids); else textarea.removeAttribute("aria-describedby");
    current = -1;
    mark();
    follow();
  }
  const later = () => { if (!frame) frame = requestAnimationFrame(draw); };

  /** The line the caret is on, shaded in both the layer and the gutter. */
  function mark() {
    if (keyOf(matchNow()) !== matchKey) { draw(); return; }   // draw calls mark again, with the key now equal
    const at = textarea.value.slice(0, textarea.selectionStart).split("\n").length - 1;
    if (at === current) return;
    lines.children[current]?.classList.remove("svc-current");
    numbers.children[current]?.classList.remove("svc-current");
    current = at;
    lines.children[at]?.classList.add("svc-current");
    numbers.children[at]?.classList.add("svc-current");
  }
  function follow() {
    lines.style.transform = `translate(${-textarea.scrollLeft}px, ${-textarea.scrollTop}px)`;
    numbers.style.transform = `translateY(${-textarea.scrollTop}px)`;
  }
  const onSelection = () => { if (document.activeElement === textarea) mark(); };

  // Text set from code (a file opened, the circuit changed) does not fire "input": redraw on assignment too.
  const own = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value");
  Object.defineProperty(textarea, "value", { configurable: true, get() { return own.get.call(this); }, set(v) { own.set.call(this, v); marks = []; draw(); } });

  // SV5: auto-close brackets and quotes. The logic is svedit.js; here each edit goes through the textarea's own edit path
  // (execCommand, falling back to setRangeText plus an input event) so one Ctrl+Z undoes one typed opener with its partner.
  let applying = false;
  function apply(e) {
    textarea.setSelectionRange(e.from, e.to);
    if (e.insert || e.from !== e.to) {
      applying = true;
      try {
        const done = document.execCommand(e.insert ? "insertText" : "delete", false, e.insert || undefined);
        if (!done) {
          textarea.setRangeText(e.insert, e.from, e.to, "end");
          textarea.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: e.insert ? "insertText" : "deleteContentBackward" }));
        }
      } finally { applying = false; }
    }
    textarea.setSelectionRange(e.selStart, e.selEnd);
  }
  textarea.addEventListener("beforeinput", (ev) => {
    if (applying || ev.isComposing || textarea.readOnly || textarea.disabled) return;
    const { value: text, selectionStart: a, selectionEnd: b } = textarea;
    const e = ev.inputType === "insertText" && ev.data ? typed(text, a, b, ev.data) : ev.inputType === "deleteContentBackward" ? backspaced(text, a, b) : null;
    if (!e) return;
    ev.preventDefault();
    apply(e);
    mark();
  });
  gutter.addEventListener("scroll", () => { gutter.scrollTop = 0; gutter.scrollLeft = 0; });   // focus on a mark must not scroll the gutter by itself
  textarea.addEventListener("input", later);
  textarea.addEventListener("scroll", follow);
  textarea.addEventListener("keyup", mark);
  textarea.addEventListener("pointerup", mark);
  textarea.addEventListener("focus", () => { focused = true; mark(); });
  textarea.addEventListener("blur", () => { focused = false; mark(); });
  document.addEventListener("selectionchange", onSelection);
  draw();

  return {
    wrap,
    setMarks(list, text) { marks = list ?? []; snapshot = text ?? ""; draw(); },
    destroy() { cancelAnimationFrame(frame); document.removeEventListener("selectionchange", onSelection); delete textarea.value; wrap.replaceWith(textarea); textarea.classList.remove("svc-text"); },
  };
}
