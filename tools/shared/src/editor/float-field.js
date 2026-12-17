// Accessible floating-label field, shared by Engineering Requirements and Interface Definition.
// The label is a real visible <label for=id> that wraps the control. It rests inside the empty field and floats above it
// when the field is focused or filled; it never disappears and is never a placeholder. Style: float-field.css.
let uid = 0;

// Mark the wrapper filled or empty. Selects and other non-text controls always float.
export function syncFloat(wrap) {
  const c = wrap.__ctl;
  const always = !c || !/^(input|textarea)$/i.test(c.tagName ?? "") || c.type === "file";
  const filled = always || String(c.value ?? "") !== "";
  wrap.setAttribute("data-filled", filled ? "1" : "0");
}

// floatField(h, label, control, { id?, hint? }) -> <label class="ui-label ui-float" for=id><span>label</span>control</label>
export function floatField(h, label, control, opts = {}) {
  const id = opts.id || control.id || `ff-${++uid}`;
  control.id = id;
  const wrap = h("label", { class: "ui-label ui-float", for: id }, h("span", { class: "ui-float-text", text: label }), control);
  wrap.__ctl = control; control.__float = wrap;
  const sync = () => syncFloat(wrap);
  for (const ev of ["input", "change", "blur"]) control.addEventListener?.(ev, sync);
  // Programmatic `.value = ...` fires no event: refresh on assignment where the browser exposes the accessor.
  const proto = Object.getPrototypeOf(control), d = proto && Object.getOwnPropertyDescriptor(proto, "value");
  if (d?.set && d.get) Object.defineProperty(control, "value", { configurable: true, get() { return d.get.call(this); }, set(v) { d.set.call(this, v); sync(); } });
  sync();
  return wrap;
}

// Show or clear an error under a field; linked by aria-describedby, announced politely. Returns the message element.
export function setFieldError(h, control, message) {
  const wrap = control.__float ?? control.parentNode, errId = `${control.id}-err`;
  let el = wrap?.querySelector?.(`.ui-float-error[id="${errId}"]`) ?? null;
  if (!message) { el?.remove?.(); control.setAttribute("aria-invalid", "false"); control.setAttribute("aria-describedby", ""); return null; }
  if (!el) { el = h("span", { class: "ui-float-error", id: errId, role: "alert" }); wrap?.append(el); }
  el.textContent = message;
  control.setAttribute("aria-invalid", "true");
  control.setAttribute("aria-describedby", errId);
  return el;
}
