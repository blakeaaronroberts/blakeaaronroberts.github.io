// Static check (no render): the file input must not force the page wider than a 375px phone.
// The native input has an intrinsic width, so it needs max-width:100% and its flex parent needs min-width:0.
const css = await Deno.readTextFile(new URL("../src/md-to-latex.css", import.meta.url));

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };

// Return the declaration block of every rule whose selector list contains `selector` exactly.
const blocks = (selector) => {
  const out = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css))) {
    const sels = m[1].replace(/\/\*[\s\S]*?\*\//g, "").split(",").map((s) => s.trim());
    if (sels.includes(selector)) out.push(m[2]);
  }
  return out;
};

const declares = (selector, prop, value) => {
  const decl = new RegExp(`(^|;|\\s)${prop}\\s*:\\s*${value}\\s*(;|$)`, "m");
  return blocks(selector).some((b) => decl.test(b));
};

Deno.test("#mdl-file has max-width:100%", () => {
  assert(declares("#mdl-file", "max-width", "100%"), "#mdl-file missing max-width:100%");
});

Deno.test("#mdl-file has min-width:0", () => {
  assert(declares("#mdl-file", "min-width", "0"), "#mdl-file missing min-width:0");
});

Deno.test(".mdl-row (flex parent of the file input) has min-width:0", () => {
  assert(declares(".mdl-row", "min-width", "0"), ".mdl-row missing min-width:0");
});

Deno.test("the label-and-input row is a flex container that can shrink", () => {
  assert(declares(".mdl-row", "display", "flex"), ".mdl-row is not flex");
  assert(declares(".mdl-row", "flex-wrap", "wrap"), ".mdl-row does not wrap");
});

Deno.test("no new colours or fonts in the layout stylesheet", () => {
  const bad = /(#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|font-family\s*:|font-weight\s*:|\bcolor\s*:|background(-color)?\s*:)/;
  // .mdl-src keeps its existing monospace font-family; only the new rules are checked.
  const lines = css.split("\n").filter((l) => /#mdl-file|min-width|max-width/.test(l));
  for (const l of lines) assert(!bad.test(l), `colour or font in new rule: ${l}`);
});
