// W3 figures: the truth table and K-map colours come from the figure roles (--fig-*), never from literals in this file.
// Without a page there are no tokens: the figures draw in currentColor and a transparent plate. With a page, the roles are
// read from the computed style (figureRole in tools/shared/src/roles.js), so an export carries resolved colours.
// Run: quarto run tools/shared/test/run.js
import { kmapSvg, truthTableSvg } from "../../src/logic/figures.js";
import { kmap } from "../../src/logic/model/logic/kmap.mjs";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(a === b, `${m} expected ${b}, got ${a}`);
const LITERAL = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(/i;

const tt = (roles) => truthTableSvg({ inputs: [{ tex: "A" }, { tex: "B" }], outputs: [{ tex: "Y" }], rows: [["0", "0", "0"], ["0", "1", "1"], ["1", "0", "1"], ["1", "1", "0"]], highlight: 1, roles });
const km = (roles) => kmapSvg({ map: kmap(["A", "B"], "0001"), varTex: (x) => x, nameTex: "Y", highlight: 3, roles });

// A page's computed style: the universal figure roles, as custom.scss publishes them.
function withPage(tokens, fn) {
  const saved = { document: globalThis.document, getComputedStyle: globalThis.getComputedStyle };
  globalThis.document = { documentElement: {} };
  globalThis.getComputedStyle = () => ({ getPropertyValue: (name) => tokens[name] ?? "" });
  try { return fn(); } finally {
    for (const k of Object.keys(saved)) { if (saved[k] === undefined) delete globalThis[k]; else globalThis[k] = saved[k]; }
  }
}

const PAGE = { "--fig-ink": "#111111", "--fig-accent": "#222222", "--fig-background": "#333333" };

Deno.test("no page, no roles: the figures carry no colour literal", () => {
  for (const svg of [tt({}), km({})]) {
    assert(!LITERAL.test(svg), `a literal colour in ${svg.slice(0, 80)}`);
    assert(svg.includes('fill="currentColor"') || svg.includes('stroke="currentColor"'), "ink falls back to currentColor");
  }
});

Deno.test("no page: the background is transparent, the highlight still shows", () => {
  const svg = tt({});
  eq(svg.match(/<rect width="[^"]+" height="[^"]+" fill="none"\/>/g)?.length, 1, "plate");
  assert(svg.includes('fill-opacity="0.18"'), "highlight mark");
});

Deno.test("explicit roles are used as given", () => {
  const roles = { ink: "#0A0A0A", accent: "#0B0B0B", background: "#0C0C0C" };
  for (const svg of [tt(roles), km(roles)]) {
    assert(svg.includes('fill="#0C0C0C"'), "background role");
    assert(svg.includes('stroke="#0A0A0A"') || svg.includes('fill="#0A0A0A"'), "ink role");
    assert(svg.includes('fill="#0B0B0B"'), "accent role");
  }
});

Deno.test("on a page: roles come from the --fig-* tokens, resolved", () => {
  withPage(PAGE, () => {
    for (const svg of [tt({}), km({})]) {
      assert(svg.includes('fill="#333333"'), "background from --fig-background");
      assert(svg.includes('fill="#222222"'), "accent from --fig-accent");
      assert(svg.includes('stroke="#111111"') || svg.includes('fill="#111111"'), "ink from --fig-ink");
      assert(!svg.includes("var("), "no unresolved var()");
      assert(!LITERAL.test(svg.replace(/#111111|#222222|#333333/g, "")), "no other literal");
    }
  });
});

Deno.test("on a page, explicit roles still win over the tokens", () => {
  withPage(PAGE, () => {
    const svg = tt({ ink: "#444444" });
    assert(svg.includes('stroke="#444444"'), "explicit ink");
    assert(svg.includes('fill="#333333"'), "token background");
  });
});
