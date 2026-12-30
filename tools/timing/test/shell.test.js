// The same controls appear in every layout: page, embedded page and Workbench dock.
import { dockSettings, dockShell, mountPage, pageShell, viewTabs } from "../src/shell.js";
import { element, fakeEnv } from "../../shared/test/shell-dom.js";

const assert = (condition, message) => { if (!condition) throw new Error(message); };
const count = (html, s) => html.split(s).length - 1;
// TM4: one editor. Every layout is the drawn Diagram view; the Edit tab, the truth-table tab and the Edit-only panels are gone.
// Layouts: the page, the dock (tabs inside), the dock with external controls and tabs in the host's bar (the Workbench).
const layouts = () => ({ page: pageShell("test-button"), dock: dockShell("test-button"), workbench: dockShell("test-button", true, true) });

Deno.test("TM4: Source and fit controls, size lock, arrow dotting and look reset are in every layout", () => {
  for (const [name, html] of Object.entries(layouts())) {
    assert(html.includes('data-do="fit">Fit</button>') || name === "workbench", name + ": Fit is available in the viewer");
    assert(html.includes('data-do="src-apply"') && html.includes('data-do="src-copy"') && html.includes('data-do="src-save"') && html.includes('data-do="src-upload"'), name + ": the Source view keeps its buttons");
    assert(!html.includes("Any WaveDrom diagram: paste one in and press Use this source."), name + ": the old source hint is gone");
  }
  const dock = dockShell("test-button");
  assert(dock.includes('data-size="lockAspect"') && dock.includes('data-look="edgeDotted"') && dock.includes('data-look="edgeColour"'), "size lock, dotted arrows and arrow colours");
  assert(dock.includes('data-do="reset-look">Reset look to defaults</button>'), "the complete look can be reset");
});

Deno.test("TM4: no Edit tab, no truth-table tab, in any layout", () => {
  for (const [name, html] of Object.entries(layouts())) {
    assert(!html.includes('data-view="edit"') && !html.includes("td-edit") && !html.includes("td-subtabs") && !html.includes("td-chips") && !html.includes("data-sub="), name + ": no Edit tab, grid or sub tabs");
    assert(!html.includes('data-view="truth"') && !html.includes("td-truth") && !html.includes("data-truth"), name + ": the truth table lives in Function now");
    assert(!html.includes("data-logic-calculation") && !html.includes("calculate-timing"), name + ": the calculation is in the host's Logic pane");
  }
});

Deno.test("TM4: Diagram and Source are one tab list with icons, in the page's toolbar and the dock; the Workbench puts them in its own bar", () => {
  const tabs = viewTabs("test-button");
  assert(count(tabs, 'role="tab"') === 2 && tabs.includes('data-view="diagram"') && tabs.includes('data-view="source"'), "two tabs: Diagram and Source");
  assert(count(tabs, "<svg") === 2 && tabs.includes('aria-hidden="true"'), "each tab has an icon that is hidden from readers");
  assert(!tabs.includes(">Diagram<") && !tabs.includes(">Source<"), "RAIL2: no tab text, icons only");
  assert(tabs.includes('aria-label="Timing Diagram"') && tabs.includes('aria-label="Source"') && count(tabs, "data-tip=") === 2, "RAIL2: aria-label and tooltip on each tab");
  assert(!/#[\da-f]{3,6}\b|style="[^"]*colou?r/i.test(tabs), "no colours in the markup: the icons use currentColor");
  const { page, dock, workbench } = layouts();
  const bar = page.slice(page.indexOf('class="fe-toolbar"'), page.indexOf('class="fe-left"'));
  assert(bar.includes('data-view="diagram"') && bar.includes('data-view="source"'), "on the page the tabs are in the toolbar with New and Export");
  assert(!page.slice(page.indexOf('class="fe-stack"')).includes('role="tablist"'), "and no longer above the drawing");
  assert(dock.includes('data-view="diagram"') && dock.includes('data-view="source"'), "a dock without a host bar keeps its own tabs");
  assert(!workbench.includes('data-view="diagram"') && !workbench.includes('role="tablist"'), "the Workbench's tabs are not inside the pane");
});

Deno.test("E3.2: the Diagram view is the editor (Undo, Redo, the grid)", () => {
  for (const html of [dockShell("test-button"), dockShell("test-button", true), pageShell("test-button")]) {
    const view = html.slice(html.indexOf('class="td-view"'), html.indexOf('class="td-source"'));
    assert(view.includes('data-do="undo"') && view.includes('data-do="redo"'), "Undo and Redo sit above the drawing");
    assert(view.includes('aria-keyshortcuts="Control+Z"') && view.includes('aria-keyshortcuts="Control+Y Control+Shift+Z"'), "the buttons name their keys");
    assert(view.includes('role="grid"') && view.includes('aria-label="Timing diagram editor"') && view.includes('tabindex="0"'), "the drawing carries one focusable grid");
    assert(view.indexOf('class="td-drawing"') < view.indexOf('role="grid"'), "the grid is an overlay after the drawing, never inside its SVG");
    assert(view.includes("td-flag"), "the circuit warning stays with the drawing");
  }
});

Deno.test("E3.3: + Signal and the context strip sit above the drawing", () => {
  for (const html of [dockShell("test-button"), dockShell("test-button", true), pageShell("test-button")]) {
    const view = html.slice(html.indexOf('class="td-view"'), html.indexOf('class="td-source"'));
    const bar = view.slice(view.indexOf('class="td-canvas-bar"'), view.indexOf('class="td-strip"'));
    assert(bar.includes('data-signal-menu') && bar.includes('aria-haspopup="menu"') && bar.includes('aria-expanded="false"') && bar.includes(">+ Signal</button>"), "+ Signal is a menu button in the bar");
    const strip = view.slice(view.indexOf('class="td-strip"'), view.indexOf('id="WaveDrom_Display_0"'));
    assert(strip.includes('role="group"') && strip.includes('aria-label="Signal options"') && / hidden[ >]/.test(strip.slice(0, 120)), "the strip is a labelled group, hidden until a lane is chosen");
    assert(!strip.includes('<select') && strip.includes('data-ui-select') && strip.includes('data-strip="lane"'), "SEL2: the strip names its lane in a ui-select of every lane");
    for (const [act, label] of [["rename", "Rename"], ["label", "Label"], ["up", "Move up"], ["down", "Move down"], ["remove", "Remove"]]) {
      assert(strip.includes(`data-strip-do="${act}"`) && strip.includes(`>${label}</button>`), `the strip has ${label}`);
    }
    assert(strip.includes('aria-keyshortcuts="F2"') && strip.includes('aria-keyshortcuts="Alt+ArrowUp"') && strip.includes('aria-keyshortcuts="Alt+ArrowDown"'), "the strip's buttons name their keys");
    for (const key of ["clock", "period", "phase", "group", "delay", "hidden", "hideName"]) assert(strip.includes(`data-strip="${key}"`), `the strip sets ${key}`);
    assert(!/#[\da-f]{3,6}\b|style="[^"]*colou?r/i.test(strip + bar), "no colours in the markup: the CSS uses roles");
    assert(view.indexOf('class="td-strip"') < view.indexOf('role="grid"'), "the strip comes before the grid in the tab order");
  }
});

Deno.test("TM4: a lane written with WaveDrom's <...> syntax gets a Convert to plain button, hidden until such a lane is chosen", () => {
  for (const html of Object.values(layouts())) {
    const strip = html.slice(html.indexOf('class="td-strip"'), html.indexOf('id="WaveDrom_Display_0"'));
    const at = strip.indexOf('data-strip-do="plain"');
    assert(at > 0 && strip.slice(at, at + 300).includes(">Convert to plain</button>"), "the button is in the strip");
    assert(/data-strip-do="plain"[^>]*hidden/.test(strip), "hidden by default");
  }
});

Deno.test("external controls can live outside the timing drawing pane", () => {
  const dock = dockShell("test-button", true);
  const controls = dockSettings("test-button");
  assert(!dock.includes("data-look-split"), "the diagram pane has no look-controls splitter");
  assert(!dock.includes("td-view-look"), "the diagram pane has no docked Look and Size controls");
  assert(controls.includes("td-side-look") && controls.includes("Appearance") && controls.includes("data-size=\"w\""), "Appearance controls render in the external sidebar");
});

Deno.test("E3.4: the bar has Add step, Remove step and Arrow; the arrow strip lists arrows, shapes and the label", () => {
  for (const html of [dockShell("test-button"), dockShell("test-button", true), pageShell("test-button")]) {
    const view = html.slice(html.indexOf('class="td-view"'), html.indexOf('class="td-source"'));
    const bar = view.slice(view.indexOf('class="td-canvas-bar"'), view.indexOf('class="td-strip"'));
    for (const [act, label] of [["add-step", "Add step"], ["remove-step", "Remove step"]]) assert(bar.includes(`data-do="${act}"`) && bar.includes(`>${label}</button>`), `the bar has ${label}`);
    assert(bar.includes('aria-keyshortcuts="Control+Insert"') && bar.includes('aria-keyshortcuts="Control+Delete"'), "the step buttons name their keys");
    assert(/data-do="arrow"[^>]*aria-pressed="false"[^>]*aria-keyshortcuts="A"|data-do="arrow"[^>]*aria-keyshortcuts="A"[^>]*aria-pressed="false"/.test(bar) && bar.includes(">Arrow</button>"), "Arrow is a toggle that names its key");
    const strip = view.slice(view.indexOf('class="td-strip td-strip-arrow"'), view.indexOf('id="WaveDrom_Display_0"'));
    assert(strip.includes('role="group"') && strip.includes('aria-label="Arrow options"') && / hidden[ >]/.test(strip.slice(0, 140)), "the arrow strip is a labelled group, hidden until there is an arrow");
    assert(strip.includes('data-arrow="edge"') && strip.includes('data-arrow="shape"') && strip.includes('data-arrow="label"') && strip.includes('data-arrow-do="remove"'), "the arrow strip: list, shape, label, remove");
    assert(!/#[\da-f]{3,6}\b|style="[^"]*colou?r/i.test(bar + strip), "no colours in the markup");
    assert(view.indexOf('class="td-strip td-strip-arrow"') < view.indexOf('role="grid"'), "the arrow strip comes before the grid in the tab order");
  }
});

Deno.test("TM4: every control of the old Edit view has a place in the Diagram view", () => {
  // Edit > Signals: add a node, All, Other, Spacer (the + Signal menu, canvas.js), steps +/- (Add and Remove step), brushes (click, drag, right-click menu).
  // Edit > Arrows: the list of arrows, shape, label, remove (the arrow strip). Edit > Look: below. The page used to have Slide and About: kept.
  const html = layouts().page;
  assert(html.includes('data-signal-menu') && html.includes('data-do="add-step"') && html.includes('data-do="remove-step"') && html.includes('data-arrow="edge"'), "signals, steps and arrows");
  for (const key of ['data-band="head" data-key="text"', 'data-band="foot" data-key="every"', 'data-look="fontSize"', 'data-look="slant"', 'data-size="hscale"', 'data-size="w"', 'data-size="h"', 'data-do="natural"', 'data-slant="0"', 'data-look="signalNameSize"', 'data-look="imageScale"']) assert(html.includes(key), "Look has " + key);
  assert(html.includes('data-do="fit-slide"') && html.includes("td-credit"), "the page's Slide and About panes stay");
  assert(html.includes('data-do="new"') && html.includes('data-do="export"') && html.includes('data-do="export-png"') && html.includes('data-do="open"'), "the page's toolbar keeps New, the exports and Open circuit");
});

Deno.test("TM2: every title, tick and look setting appears exactly once in each layout, inside Look", () => {
  const keys = ['data-band="head" data-key="text"', 'data-band="head" data-key="tick"', 'data-band="head" data-key="tock"', 'data-band="foot" data-key="text"', 'data-band="foot" data-key="every"', 'data-look="grid"', 'data-look="tickAbove"', 'data-size="hscale"', 'data-size="w"'];
  const all = {
    page: [pageShell("b"), "td-side-look"],
    dock: [dockShell("b"), 'class="td-view-look"'],
    workbench: [dockShell("b", true, true) + dockSettings("b"), "td-side-look"],
  };
  for (const [name, [html, look]] of Object.entries(all)) {
    for (const key of keys) assert(count(html, key) === 1, name + ": " + key + " appears " + count(html, key) + " times");
    for (const key of keys.slice(0, 7)) assert(html.indexOf(key) > html.indexOf(look), name + ": " + key + " is in Look");
    assert(!html.includes('data-sub-tab="title"') && !html.includes(">Title and ticks<"), name + ": no separate Title and ticks");
  }
});

// TM5.1: the page and the Workbench dock share one app.js; this lists what the dock shell does not offer and says why.
const controlsOf = (html) => new Set([...html.matchAll(/data-(do|strip-do|arrow-do|look|size|strip|arrow|band)="([^"]*)"/g)].map((m) => `${m[1]}:${m[2]}`));
const workbenchHtml = () => dockShell("b", true, true) + dockSettings("b");
Deno.test("TM5.1: every page control is in the Workbench dock, except the listed ones", () => {
  const page = controlsOf(pageShell("b")), dock = controlsOf(workbenchHtml());
  const intentionallyAbsent = new Set(["do:export", "do:export-png", "do:steps-export"]);   // T2.3: steps-export is page-only until the host offers it; the host's Export menu owns them (timingTool.exportSvg / exportPng)
  const missing = [...page].filter((c) => !dock.has(c) && !intentionallyAbsent.has(c));
  assert(missing.length === 0, "missing from the dock: " + missing.join(", "));
  for (const c of ["do:src-apply", "do:src-upload", "do:src-copy", "do:src-save", "do:src-clear", "do:natural", "do:fit", "do:fit-slide", "do:new", "do:add-spacer", "do:open-trace"]) assert(dock.has(c), "dock lacks " + c);
  assert(!workbenchHtml().includes('data-view="edit"'), "the Edit tab stays retired");
});

Deno.test("TM5.2/5/7: Source buttons come from the shared helper; New and Open trace are in the dock's Source view only", () => {
  const dock = dockShell("b", true, true), page = pageShell("b");
  const src = (h) => h.slice(h.indexOf('class="td-source"'), h.indexOf("</div>\n      </div>", h.indexOf('class="td-source"')));
  assert(src(dock).includes('data-do="new"') && src(dock).includes('data-do="open-trace"') && src(dock).includes("Open trace…"), "dock Source view has New and Open trace");
  assert(!src(page).includes('data-do="open-trace"'), "the page's Source view is unchanged");
  assert(dock.includes("+ Spacer") && dock.includes('data-do="add-spacer"'), "the canvas bar has + Spacer");
});

// SHELL2.9: the page's chrome is the shared shell; the dock keeps its own (its host is the shell).
globalThis.MutationObserver ??= class { observe() {} disconnect() {} };
globalThis.ResizeObserver ??= class { observe() {} disconnect() {} };
globalThis.requestAnimationFrame ??= (f) => f();

Deno.test("SHELL2.9: the page is the shared shell: toolbar groups, one stack section, status bar", () => {
  const html = pageShell("b");
  for (const part of ['class="fe"', 'class="fe-toolbar" role="toolbar"', 'class="fe-left"', 'class="fe-stack"', 'data-sec="timing"', 'class="fe-statusbar"']) assert(html.includes(part), part);
  assert(!html.includes('class="fe-palette"') && !html.includes('class="fe-side"') && !html.includes("data-look-split"), "no columns or splitter of its own");
  for (const label of ["File", "View", "Cycles"]) assert(html.includes('role="group" aria-label="' + label + '"'), "group " + label);
  assert(!dockShell("b").includes('class="fe-stack"'), "the dock has no shell of its own");
});

Deno.test("SHELL2.9: mountPage puts the look controls in a rail pane and keeps the hooks app.js uses", () => {
  const env = fakeEnv(), root = element("div", env.doc), saved = [];
  const page = mountPage(root, "b", { win: env.win, doc: env.doc, save: (s) => saved.push(s) });
  assert(root.querySelector(".td-status")?.getAttribute("role") === "status", "status line");
  assert(root.querySelector(".td-frames").hidden, "frames stay hidden until there are frames");
  assert(root.querySelector(".td-side-look [data-look=slant]") && root.querySelector(".td-side-look [data-size=w]"), "look and size controls in the pane");
  const ctl = page.mountRail();
  assert(ctl.listedNow().map((p) => p.title).join() === "Appearance,Slide,About", ctl.listedNow().map((p) => p.title).join());
});
