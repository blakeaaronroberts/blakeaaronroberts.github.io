// The LaTeX export keeps encoded figure names decoded in the emitted \includegraphics argument.
import { toDocument } from "../src/convert.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };

Deno.test("export: %20 in an image path becomes a spaced filename in \\includegraphics", () => {
  const r = toDocument("---\ntitle: T\n---\n\n![Cap](Photos/IMG%201234.jpg)\n", { cls: "ieee" });
  assert(r.tex.includes("\\includegraphics[width=\\linewidth]{Photos/IMG 1234.jpg}"), "decoded filename emitted");
  assert(!r.tex.includes("\\fbox{figure}"), "no placeholder");
});

Deno.test("export: a rejected figure name stays a placeholder with a warning", () => {
  const r = toDocument("---\ntitle: T\n---\n\n![Cap](../secret.png)\n", { cls: "ieee" });
  assert(r.tex.includes("\\fbox{figure}"), "placeholder");
  assert(r.warnings.some((w) => w.code === "unsafe-figure"), "warning");
});
