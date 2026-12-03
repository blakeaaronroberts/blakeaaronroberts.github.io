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
// A marked line has a button in the gutter (a square with "!", its message as the tooltip and the accessible name), a
// tint and a dotted underline in the code, so colour is not the only sign. Focusing or clicking the button puts the caret
// at the start of that line. Text assigned from code (a file opened, the circuit changed) drops the marks; the owner
// sets them again if they still apply.

import { tokenizeLines } from "./svtokens.js";
import { describe, lineOffset, remapMarks, summary } from "./svmarks.js";

let counter = 0;

export function codeView(textarea) {
  const make = (tag, className) => Object.assign(document.createElement(tag), { className });
  const wrap = make("div", "svc");
  const gutter = make("div", "svc-gutter"), numbers = make("div", "svc-numbers");
  const stack = make("div", "svc-stack"), layer = make("div", "svc-layer"), lines = make("div", "svc-lines");
  const said = make("p", "visually-hidden");
  said.id = `svc-said-${++counter}`;
  layer.setAttribute("aria-hidden", "true");
  gutter.append(numbers); layer.append(lines);
  textarea.before(wrap);
  stack.append(layer, textarea);
  wrap.append(gutter, stack, said);
  textarea.classList.add("svc-text");

  const described = textarea.getAttribute("aria-describedby");
  let current = -1, frame = 0, marks = [], snapshot = "";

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
    b.type = "button"; b.textContent = "!"; b.title = m.messages.join("\n");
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
    rows.forEach((tokens, i) => {
      const bad = at.get(i + 1);
      const row = make("div", bad ? "svc-line svc-problem" : "svc-line");
      for (const t of tokens) {
        if (t.type === "space" || t.type === "ident" || t.type === "punct") { row.append(t.text); continue; }
        const s = make("span", `svc-${t.type}`); s.textContent = t.text; row.append(s);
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

  gutter.addEventListener("scroll", () => { gutter.scrollTop = 0; gutter.scrollLeft = 0; });   // focus on a mark must not scroll the gutter by itself
  textarea.addEventListener("input", later);
  textarea.addEventListener("scroll", follow);
  textarea.addEventListener("keyup", mark);
  textarea.addEventListener("pointerup", mark);
  textarea.addEventListener("focus", mark);
  document.addEventListener("selectionchange", onSelection);
  draw();

  return {
    wrap,
    setMarks(list, text) { marks = list ?? []; snapshot = text ?? ""; draw(); },
    destroy() { cancelAnimationFrame(frame); document.removeEventListener("selectionchange", onSelection); delete textarea.value; wrap.replaceWith(textarea); textarea.classList.remove("svc-text"); },
  };
}
