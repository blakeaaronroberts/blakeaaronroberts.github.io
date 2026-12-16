// TM7a: whole-diagram fit, appearance defaults, per-text sizes and colours, Cycles wording.
import { fitScale, MIN_DIAGRAM_W } from "../src/fit.js";
import { drawTiming } from "../src/draw.js";
import { arrowLabelSizeOf, dataSizeOf, footSizeOf, headSizeOf, lineWidthOf, resetTimingLook, setBand, setHeadSize, setTextColour, textColourOf, tickSizeOf } from "../src/model.js";
import { framesIn } from "../src/nodes.js";
import { stepExportPlan } from "../src/stepexport.js";
import { dockSettings, pageSpec } from "../src/shell.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const V = () => ({ signal: [{ name: "A", wave: "01.0" }], head: { text: "Top", tick: 0 }, foot: { text: "Bot" } });

Deno.test("fit: a diagram bigger than the room scales down as a whole, never below 240 px wide", () => {
  assert(fitScale({ w: 800, h: 400 }, { w: 1000, h: 500 }) === 1, "fits: no change");
  assert(Math.abs(fitScale({ w: 800, h: 400 }, { w: 400, h: 500 }) - 0.5) < 1e-9, "width limits");
  assert(Math.abs(fitScale({ w: 800, h: 400 }, { w: 900, h: 200 }) - 0.5) < 1e-9, "height limits");
  assert(MIN_DIAGRAM_W === 240 && Math.abs(fitScale({ w: 800, h: 400 }, { w: 50, h: 50 }) - 0.3) < 1e-9, "floor at 240 px");
  assert(fitScale({ w: 800, h: 400 }, { w: 0, h: 0 }) === 1, "unknown room: natural");
});

Deno.test("defaults: title 48/18, arrow label 24, tick 18, data 24, line 3", () => {
  const v = V();
  assert(headSizeOf(v) === 48 && footSizeOf(v) === 18 && arrowLabelSizeOf(v) === 24 && tickSizeOf(v) === 18 && dataSizeOf(v) === 24 && lineWidthOf(v) === 3);
});

Deno.test("title size and per-text colours are saved, drawn, and cleared by Reset look", () => {
  const v = setTextColour(setHeadSize(V(), 30), "head", "#ff0000");
  assert(headSizeOf(v) === 30 && textColourOf(v, "head") === "#ff0000" && textColourOf(v, "foot") === null);
  const svg = drawTiming(v, { fitText: true }).svg;
  assert(/font-size="30"[^>]*fill="#ff0000"[^>]*>Top</.test(svg), "head text drawn at its size and colour");
  assert(/font-size="18"[^>]*>Bot</.test(svg), "foot at its default 18");
  assert(setTextColour(v, "head", "") .config?.textColours === undefined, "clearing a colour leaves no key");
  assert(resetTimingLook(v).config === undefined, "reset");
});

Deno.test("step-edge numbering starts at 0 by default; a start of 0 is kept", () => {
  assert(setBand(V(), "head", { tick: "0" }).head.tick === 0, "0 stays 0");
  assert(setBand(V(), "head", { tick: "" }).head.tick === undefined, "blank is off");
  assert(pageSpec("b").panes.some((p) => p.html.includes('placeholder="0"')), "field shows 0");
});

Deno.test("Look and Size are one Appearance section, size controls first", () => {
  const titles = pageSpec("b").panes.map((p) => p.title);
  assert(titles.includes("Appearance") && !titles.includes("Look and size"), titles.join());
  const html = pageSpec("b").panes.find((p) => p.title === "Appearance").html;
  assert(html.indexOf('data-size="w"') >= 0 && html.indexOf('data-size="w"') < html.indexOf('data-look="fontSize"'), "size first");
  for (const k of ["headSize", "footSize", "arrowLabelSize", "tickSize", "dataSize"]) assert(html.includes(`data-look="${k}"`) && html.includes(`data-colour-of="${k}"`), k);
  assert(!dockSettings("b").includes("Look and size") && dockSettings("b").includes("Appearance"));
});

Deno.test("Frames is Cycles in the UI; old files' frame names still read", () => {
  const spec = JSON.stringify(pageSpec("b"));
  assert(spec.includes("Cycles") && !/Frames?\b/.test(spec.replace(/td-barframes|td-frames|frames-export/g, "")), "UI strings");
  assert(framesIn(JSON.stringify({ groups: { frames: [{ name: "R" }, {}] } })).join() === "R,Cycle 2", "old key, new default name");
  assert(stepExportPlan({ steps: 1, frames: ["x"] })[0].frame === "x");
});
