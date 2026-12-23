// Floating-label helper: label association, no placeholder labels, reduced motion, forced colours, no colour literals, error linking.
import { floatField, setFieldError } from "../src/editor/float-field.js";
import { installDom } from "../../requirements/test/dom.js";
import { createSession } from "../../requirements/src/state.js";
import { createView as rqView } from "../../requirements/src/view.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const read = (u) => Deno.readTextFileSync(new URL(u, import.meta.url));
const css = read("../src/editor/float-field.css");

Deno.test("float-field: label is a visible <label for=id> around the control, no placeholder", () => {
  const { doc } = installDom();
  const h = (tag, a = {}, ...k) => { const e = doc.createElement(tag); for (const [x, v] of Object.entries(a)) { if (x === "text") e.textContent = v; else if (x === "class") e.className = v; else e.setAttribute(x, v); } e.append(...k); return e; };
  const sa = (e, n) => e.getAttribute(n);
  const input = h("input", { type: "text" });
  const w = floatField(h, "Name", input);
  assert(w.tagName.toLowerCase() === "label", "wrapper is a label");
  assert(w.getAttribute("for") === input.id && input.id, "for/id tie");
  assert(w.querySelector("span").textContent === "Name", "label text");
  assert(!input.getAttribute("placeholder"), "no placeholder");
  assert(w.getAttribute("data-filled") === "0", "empty rests");
  input.value = "x"; input.fire("input", { target: input });
  assert(w.getAttribute("data-filled") === "1", "filled floats");
  const e = setFieldError(h, input, "Bad");
  assert(input.getAttribute("aria-invalid") === "true" && input.getAttribute("aria-describedby") === e.getAttribute("id"), "error linked");
  setFieldError(h, input, "");
  assert(!input.getAttribute("aria-describedby"), "error cleared");
});

Deno.test("float-field: css rules (reduced motion, forced colours, focus, no literals)", () => {
  assert(/prefers-reduced-motion:\s*reduce[^}]*transition:\s*none/.test(css), "reduced motion");
  assert(/forced-colors:\s*active/.test(css) && /Highlight/.test(css), "forced colours");
  assert(/:focus-visible\s*\{[^}]*outline:\s*3px/.test(css), "focus ring");
  assert(/max-width:\s*25rem/.test(css), "narrow rule");
  assert(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(css), "no colour literals");
  assert(!/::placeholder/.test(css), "no placeholder styling as label");
  assert(/color:\s*var\(--role-ink\)/.test(css), "label uses ink role");
});

Deno.test("both tools: every text field wrapped in a tied visible label, none placeholder-only", async () => {
  const { root, doc, win } = installDom();
  const session = createSession();
  rqView(root, session, { actions: () => {}, win, doc, railStore: { read: () => null, write: () => {} }, exportWindow: () => {} });
  const labels = root.querySelectorAll("label.ui-float");
  assert(labels.length >= 5, `requirements floating labels: ${labels.length}`);
  for (const l of labels) {
    const c = l.querySelector("input, select, textarea") ?? l.querySelector("[id]");
    assert(l.getAttribute("for") && l.textContent.trim().length > 0, "label has text and for");
    assert(!c?.getAttribute?.("placeholder"), "no placeholder");
  }
  for (const f of ["../../requirements/src/view.js", "../../interface-definition/src/view.js"]) {
    const s = read(f);
    assert(/floatField\(/.test(s), `${f} uses shared helper`);
    assert(!/placeholder/.test(s), `${f} no placeholder`);
  }
  for (const f of ["../../requirements/index.qmd", "../../interface-definition/index.qmd", "../../workbench/index.qmd"]) assert(/float-field\.css/.test(read(f)), `${f} loads css`);
});

Deno.test("DOCSTYLE: a floating textarea keeps its rows, not the 52px input height", () => {
  assert(/\.ui-float textarea \{[^}]*height: auto/.test(css), "textarea height auto");
  assert(!/:is\(\.ui-input, textarea\) \{[^}]*height: 52px/.test(css), "textarea pinned to 52px");
});
