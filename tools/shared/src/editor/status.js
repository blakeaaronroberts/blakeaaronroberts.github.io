// The shared status line (SCH2). An error is announced at once (`alert`) and stays until the next message.
//
//   const s = createStatus(el, { title, alert, onSay })
//     title   also set the element's tooltip to the message (a long line is cut off with an ellipsis)
//     alert   role is "alert" for an error, "status" otherwise; the `data-error` attribute is toggled
//     onSay   ({ text, error }) called on every message
//   s.say(text, error)   s.revision   counts messages: an async rewrite of the line checks it still owns the line
export function createStatus(el, { title = false, alert = false, onSay } = {}) {
  let revision = 0;
  return {
    say(text, error = false) {
      onSay?.({ text, error });
      revision++;
      el.textContent = text;
      if (title) el.setAttribute("data-tip", text);
      el.toggleAttribute("data-error", error);
      if (alert) el.setAttribute("role", error ? "alert" : "status");
    },
    get revision() { return revision; },
  };
}
