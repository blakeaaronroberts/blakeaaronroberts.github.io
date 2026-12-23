// SCHLAYOUT step 1: an annotation may use Greek, maths, arrows, units and common technical symbols, and each one
// typesets to outlined paths. A glyph MathJax cannot draw comes back as <text> and the export refuses the label with
// "a glyph is not in the STIX2 font". The MathJax output is real (fixtures/mathjax.json, captured in headless Edge
// with the pinned MathJax 4.1.3 STIX2 bundle; see fixtures/capture-mathjax.html).
import { assert, typeset } from "./helpers.js";
import { parseTypeset, texOf, fontTex } from "../src/labels.js";

const GREEK_UPPER = ["Gamma", "Delta", "Theta", "Lambda", "Xi", "Pi", "Sigma", "Upsilon", "Phi", "Psi", "Omega"];
const GREEK_LOWER = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "nu", "xi", "pi", "rho", "sigma", "tau", "upsilon", "phi", "chi", "psi", "omega"];
const MATHS = ["\\pm", "\\times", "\\div", "\\le", "\\ge", "\\approx", "\\ne", "\\infty", "\\sqrt{2}", "\\sum", "\\int", "\\partial", "\\nabla", "\\perp", "\\parallel", "\\angle", "\\varnothing"];
const ARROWS = ["\\rightarrow", "\\leftarrow", "\\uparrow", "\\downarrow", "\\Rightarrow", "\\Leftrightarrow"];
const RAW = ["Ω", "µ", "°", "±", "×", "÷", "≤", "≥", "≈", "≠", "∞", "√", "∑", "∫", "∂", "∇", "→", "←", "↑", "↓", "⇒", "⇔", "∠", "⊥", "∥", "⌀"];

// Labels as a user types them (the "$...$" form the schema stores, plain words, and bare symbols).
const LABELS = [
  "140 $\\Omega$", "$\\Omega$", "100 $\\mu$F", "$\\pm$", "$\\times$", "$\\le$", "$\\rightarrow$", "$\\varnothing$",
  ...GREEK_UPPER.map((g) => `$\\${g}$`), ...GREEK_LOWER.map((g) => `$\\${g}$`),
  ...MATHS.map((m) => `$${m}$`), ...ARROWS.map((a) => `$${a}$`),
  ...RAW,
];

Deno.test("every symbol an annotation may use typesets to paths, with no font fallback", () => {
  for (const label of LABELS) {
    const tex = texOf(label);
    const ts = typeset.get(tex);
    assert(ts, `${JSON.stringify(label)} (TeX ${JSON.stringify(tex)}) is not in fixtures/mathjax.json`);
    assert(ts.ok, `${JSON.stringify(label)}: ${ts.error}`);
  }
});

Deno.test("a bare symbol typed without $ reads as maths and still draws", () => {
  for (const s of ["Ω", "µ", "°", "±", "≤", "∞", "→", "⌀"]) {
    const tex = texOf(s);
    assert(typeset.get(tex)?.ok, `${JSON.stringify(s)} (TeX ${JSON.stringify(tex)}) did not typeset`);
  }
});

Deno.test("a label in text or mono font with a symbol keeps its symbol: the text is escaped, the symbol is not", () => {
  const tex = fontTex("Ω", "text");
  assert(typeset.get(tex)?.ok, `text-font Ω (TeX ${JSON.stringify(tex)}) did not typeset`);
});

Deno.test("the parser refuses a <text> fallback, so the export names the glyph (the message this batch must stop producing)", () => {
  const fallback = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -657 100 657"><text x="0" y="0">Ω</text></svg>';
  const r = parseTypeset(fallback);
  assert(!r.ok && /not in the STIX2 font/.test(r.error), "a <text> glyph must be refused with the STIX2 message");
});
