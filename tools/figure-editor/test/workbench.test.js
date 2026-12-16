// BUG13: the Circuits / Systems switch on the tab bar (workbench.js), over the fake DOM.
import { workbenchSwitch, visibleTabs } from "../src/workbench.js";
import { SECTIONS } from "../src/tabs.js";
import { workbenchOf } from "../src/domains.js";
import { fakeEnv } from "../../shared/test/shell-dom.js";

const assert = (c, m = "assertion failed") => { if (!c) throw new Error(m); };
const eq = (a, b, m) => assert(JSON.stringify(a) === JSON.stringify(b), `${m ?? ""}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);
const REAL = SECTIONS.map(([k]) => k).filter((k) => k !== "spice" && k !== "waveforms");

function setup(selected) {
  const { doc, win } = fakeEnv();
  const host = doc.createElement("div");
  host.innerHTML = `<div class="fe"><div class="fe-tabbar"><div class="fe-tabs">`
    + REAL.map((k) => `<button type="button" data-tab="${k}" aria-selected="${k === selected}"></button>`).join("")
    + `</div></div></div>`;
  doc.body.append(host);
  const had = ["document", "window", "MutationObserver"].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]);
  let changed = () => {};
  Object.defineProperty(globalThis, "document", { value: doc, configurable: true, writable: true });
  Object.defineProperty(globalThis, "window", { value: win, configurable: true, writable: true });
  globalThis.MutationObserver = class { constructor(f) { changed = f; } };
  const commands = [];
  const tool = { command: (c) => { commands.push(c); const k = c.slice(4); for (const t of host.querySelectorAll("[data-tab]")) t.setAttribute("aria-selected", String(t.dataset.tab === k)); changed(); } };
  const api = workbenchSwitch(host, tool, { observe: () => {} });
  const restore = () => { for (const [k, d] of had) d ? Object.defineProperty(globalThis, k, d) : delete globalThis[k]; };
  return { host, api, commands, restore, changed: () => changed(), list: host.querySelector(".fe-tabs") };
}
const shown = (list) => visibleTabs(list).map((t) => t.dataset.tab);

Deno.test("BUG13: the bar opens on Circuits with the Systems tabs hidden, and a small switch of two buttons", () => {
  const s = setup("figure");
  try {
    eq(shown(s.list), REAL.filter((k) => workbenchOf(k) === "circuits"), "Circuits tabs");
    for (const k of ["requirements", "interface", "blocks", "document"]) assert(!shown(s.list).includes(k), `${k} is not on Circuits`);
    eq([...s.host.querySelectorAll("[data-wb]")].map((b) => b.dataset.wb), ["circuits", "systems"], "two buttons");
    assert(s.host.querySelector('[data-wb="circuits"]').getAttribute("aria-pressed") === "true", "Circuits pressed");
    assert(s.host.querySelector(".fe-tabbar").children[0].className === "fe-wb", "the switch is first on the tab bar");
  } finally { s.restore(); }
});

Deno.test("BUG13: Systems shows ER, Interface Definition, Block Diagram and Doc Generator only, and opens the first", () => {
  const s = setup("figure");
  try {
    s.host.querySelector('[data-wb="systems"]').fire("click");
    eq(shown(s.list), ["requirements", "interface", "blocks", "document", "slide"], "Systems tabs");
    eq(s.commands, ["viewrequirements"], "opens Engineering Requirements");
    s.host.querySelector('[data-wb="circuits"]').fire("click");
    eq(s.commands.at(-1), "viewfigure", "back to the Schematic");
  } finally { s.restore(); }
});

Deno.test("BUG13: each workbench keeps the tab last used in it", () => {
  const s = setup("figure");
  try {
    s.host.querySelector('[data-wb="systems"]').fire("click");
    for (const t of s.host.querySelectorAll("[data-tab]")) t.setAttribute("aria-selected", String(t.dataset.tab === "blocks"));
    s.changed();
    s.host.querySelector('[data-wb="circuits"]').fire("click");
    s.host.querySelector('[data-wb="systems"]').fire("click");
    eq(s.commands.at(-1), "viewblocks", "returns to Block Diagram");
  } finally { s.restore(); }
});

Deno.test("BUG13: a tab opened from elsewhere (a project, a link, Alt+PageDown) brings its workbench", () => {
  const s = setup("figure");
  try {
    s.commands.length = 0;
    for (const t of s.host.querySelectorAll("[data-tab]")) t.setAttribute("aria-selected", String(t.dataset.tab === "document"));
    s.changed();
    eq(s.api.current(), "systems", "follows the tab in view");
    eq(shown(s.list), ["requirements", "interface", "blocks", "document", "slide"], "Systems tabs");
    eq(s.commands, [], "no extra command");
  } finally { s.restore(); }
});

Deno.test("BUG13: opening on a Systems tab starts on Systems", () => {
  const s = setup("interface");
  try { eq(s.api.current(), "systems", "workbench"); eq(shown(s.list).length, 5, "five tabs"); } finally { s.restore(); }
});

Deno.test("BUG23: the selector reads Circuits | Systems, labelled, one pressed button, never hidden", () => {
  const s = setup("figure");
  try {
    const btns = [...s.host.querySelectorAll("[data-wb]")];
    eq(btns.map((b) => b.textContent), ["Circuits", "Systems"], "button text");
    eq(btns.map((b) => b.getAttribute("aria-pressed")), ["true", "false"], "one pressed");
    const group = s.host.querySelector(".fe-wb");
    assert(group.getAttribute("role") === "group" && group.getAttribute("aria-label") === "Workbench", "labelled group");
    assert(!group.hidden && !btns.some((b) => b.hidden), "never hidden");
    s.host.querySelector('[data-wb="systems"]').fire("click");
    eq(btns.map((b) => b.getAttribute("aria-pressed")), ["false", "true"], "Systems pressed after click");
    eq(s.host.querySelector(".fe").dataset.workbench ?? s.host.dataset.workbench, "systems", "workbench marked");
  } finally { s.restore(); }
});
