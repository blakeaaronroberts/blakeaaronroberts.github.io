// Format a selection in the Markdown source (the bar's bold, italic, code when the caret is in the source box).
const MARK = { bold: "**", italic: "*", code: "`" };

/** Wrap text[a,b) in the marker for kind; wrapped already: unwrap. Returns { text, from, to }. */
export function wrapSelection(text, a, b, kind) {
  const m = MARK[kind];
  if (!m) return { text, from: a, to: b };
  if (a >= m.length && text.slice(a - m.length, a) === m && text.slice(b, b + m.length) === m && !(m === "*" && (text[a - 2] === "*" || text[b + 1] === "*")))
    return { text: text.slice(0, a - m.length) + text.slice(a, b) + text.slice(b + m.length), from: a - m.length, to: b - m.length };
  return { text: text.slice(0, a) + m + text.slice(a, b) + m + text.slice(b), from: a + m.length, to: b + m.length };
}
