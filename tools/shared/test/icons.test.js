// The shared icon set (E2.2): every icon the editor had is still there, the new ones are present, and each is valid SVG.
import { ICONS, iconSvg } from "../src/icons.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };

const EDITOR = ["select", "wire", "solder", "port", "label", "rotate", "mirror", "mirrorv", "delete", "undo", "redo", "copy", "paste", "zoomout", "zoomin", "fit", "new", "open", "importsv", "save", "export", "projectzip", "png", "navframes", "help"];
const SHARED = ["play", "pause", "step", "back", "reset", "more", "info", "close", "lock", "unlock", "dockright", "dockleft", "collapse", "chevron", "warning", "check", "plus", "minus", "book"];
const NEED = { path: ["d"], circle: ["cx", "cy", "r"], rect: ["x", "y", "width", "height"] };

Deno.test("every editor icon and every new shared icon is present, and nothing else", () => {
  assert(JSON.stringify(Object.keys(ICONS).sort()) === JSON.stringify([...EDITOR, ...SHARED].sort()), `ids: ${Object.keys(ICONS).join(" ")}`);
});

Deno.test("each icon is well-formed SVG: only path, circle and rect, required attributes, drawing data in the 16-unit box, no literal colour", () => {
  for (const [id, markup] of Object.entries(ICONS)) {
    const tags = [...markup.matchAll(/<(\w+)((?:\s+[\w-]+="[^"]*")*)\s*\/>/g)];
    assert(tags.length > 0 && tags.map((t) => t[0]).join("") === markup, `${id}: markup is a run of self-closed elements`);
    for (const [, name, attrs] of tags) {
      assert(NEED[name], `${id}: <${name}> is not allowed`);
      const a = Object.fromEntries([...attrs.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
      for (const k of NEED[name]) assert(k in a, `${id}: <${name}> lacks ${k}`);
      if (name === "path") {
        assert(/^[MmLlHhVvCcSsQqTtAaZz0-9\s,.\-]+$/.test(a.d) && /^[Mm]/.test(a.d), `${id}: path data`);
        for (const n of a.d.match(/-?\d*\.?\d+/g)) assert(Math.abs(+n) <= 16, `${id}: coordinate ${n} outside the 16-unit box`);
      }
      for (const v of Object.values(a)) assert(!/#[0-9a-f]{3,8}\b|rgb\(|hsl\(/i.test(v), `${id}: literal colour`);
      if (a.fill) assert(a.fill === "currentColor", `${id}: fill is only currentColor`);
    }
  }
});

Deno.test("iconSvg wraps an icon, decorative, and refuses an unknown id", () => {
  const s = iconSvg("play");
  assert(s.startsWith('<svg class="ui-icon" viewBox="0 0 16 16" aria-hidden="true"') && s.endsWith("</svg>") && s.includes(ICONS.play), s);
  assert(iconSvg("fit", "fe-icon").includes('class="fe-icon"'), "class");
  let threw = false; try { iconSvg("toString"); } catch { threw = true; }
  assert(threw, "unknown id throws");
});
