// An IDE-style look for a plain <textarea> of SystemVerilog (SV2): syntax colour, a line-number gutter, alternating
// line shading and the current line marked. The textarea stays the editor: its text is real, selectable, copyable
// and undoable, and its own scrollbars scroll. Behind it a layer of coloured lines is drawn in the same font and
// line height, and both the layer and the gutter follow the textarea's scroll. No dependency; colours are CSS
// classes (.svc-keyword ...) that editor.css fills from theme roles.
//
//   const view = codeView(textarea)   // wraps the textarea where it is; setting textarea.value redraws too
//   view.destroy()

import { tokenizeLines } from "./svtokens.js";

export function codeView(textarea) {
  const make = (tag, className) => Object.assign(document.createElement(tag), { className });
  const wrap = make("div", "svc");
  const gutter = make("div", "svc-gutter"), numbers = make("div", "svc-numbers");
  const stack = make("div", "svc-stack"), layer = make("div", "svc-layer"), lines = make("div", "svc-lines");
  gutter.setAttribute("aria-hidden", "true"); layer.setAttribute("aria-hidden", "true");
  gutter.append(numbers); layer.append(lines);
  textarea.before(wrap);
  stack.append(layer, textarea);
  wrap.append(gutter, stack);
  textarea.classList.add("svc-text");

  let current = -1, frame = 0;

  function draw() {
    frame = 0;
    const rows = tokenizeLines(textarea.value);
    const digits = String(rows.length).length;
    wrap.style.setProperty("--svc-digits", String(Math.max(2, digits)));
    const body = document.createDocumentFragment(), nums = document.createDocumentFragment();
    rows.forEach((tokens, i) => {
      const row = make("div", "svc-line");
      for (const t of tokens) {
        if (t.type === "space" || t.type === "ident" || t.type === "punct") { row.append(t.text); continue; }
        const s = make("span", `svc-${t.type}`); s.textContent = t.text; row.append(s);
      }
      body.append(row);
      nums.append(Object.assign(make("div", "svc-n"), { textContent: String(i + 1) }));
    });
    lines.replaceChildren(body);
    numbers.replaceChildren(nums);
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
  Object.defineProperty(textarea, "value", { configurable: true, get() { return own.get.call(this); }, set(v) { own.set.call(this, v); draw(); } });

  textarea.addEventListener("input", later);
  textarea.addEventListener("scroll", follow);
  textarea.addEventListener("keyup", mark);
  textarea.addEventListener("pointerup", mark);
  textarea.addEventListener("focus", mark);
  document.addEventListener("selectionchange", onSelection);
  draw();

  return {
    wrap,
    destroy() { cancelAnimationFrame(frame); document.removeEventListener("selectionchange", onSelection); delete textarea.value; wrap.replaceWith(textarea); textarea.classList.remove("svc-text"); },
  };
}
