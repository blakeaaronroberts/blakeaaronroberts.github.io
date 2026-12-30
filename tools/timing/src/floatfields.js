// UX2T2: SYS1b floating labels on the timing text fields. Every <input data-float="Label"> in `area` is wrapped by the shared
// floatField (a visible <label for=id> around the control). Labels reuse the text the fields already had; behaviour is unchanged.
import { floatField } from "../../shared/src/editor/float-field.js";

/** Wrap every data-float input in `area`. */
export function floatTimingFields(area, doc = area.ownerDocument ?? document) {
  const h = (tag, a = {}, ...kids) => {
    const e = doc.createElement(tag);
    for (const [k, v] of Object.entries(a)) { if (k === "text") e.textContent = v; else if (k === "class") e.className = v; else e.setAttribute(k, v); }
    e.append(...kids);
    return e;
  };
  for (const input of [...area.querySelectorAll("input[data-float]")]) {
    if (input.__float) continue;
    const label = input.getAttribute("data-float"), hidden = input.hasAttribute("hidden");
    const holder = h("span", {});
    input.replaceWith(holder);
    const wrap = floatField(h, label, input);
    holder.replaceWith(wrap);
    if (hidden) wrap.setAttribute("hidden", "");
  }
}
// The wrapper is what shows and hides; the input stays inside.
export const setFloatHidden = (input, hidden) => { input.hidden = hidden; const w = input.__float; if (w) w.toggleAttribute("hidden", hidden); };
