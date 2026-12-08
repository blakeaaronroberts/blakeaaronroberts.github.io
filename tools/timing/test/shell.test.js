import { dockSettings, dockShell, pageShell } from "../src/shell.js";

const assert = (condition, message) => { if (!condition) throw new Error(message); };

Deno.test("beta source and fit controls do not change the standalone timing tool", () => {
  const page = pageShell("test-button");
  const dock = dockShell("test-button");
  for (const html of [page, dock]) {
    assert(html.includes(">WaveDrom source</button>"), "the standalone source tab keeps its label");
    assert(html.includes("Any WaveDrom diagram: paste one in and press Use this source."), "the standalone source hint remains");
    assert(!html.includes('data-do="fit">Fit</button>'), "Fit is not added outside the beta editor");
  }
});

Deno.test("the beta dock uses the concise source tab and adds viewer Fit", () => {
  const html = dockShell("test-button", true);
  assert(html.includes(">Source</button>"), "the beta source tab has its concise label");
  assert(!html.includes("Any WaveDrom diagram: paste one in and press Use this source."), "the beta source hint is removed");
  assert(html.includes('data-do="fit">Fit</button>'), "Fit is available in the beta viewer");
  assert(html.includes('data-size="lockAspect"'), "the beta size controls can lock the aspect ratio");
  assert(html.includes('data-look="edgeDotted"'), "arrow types can use dotted lines");
  assert(html.includes('data-look="edgeColour"'), "each arrow type has a colour picker");
  assert(html.includes('data-do="reset-look">Reset look to defaults</button>'), "the complete look can be reset");
});

Deno.test("the beta dock includes a truth-table panel without changing the standalone page", () => {
  const beta = dockShell("test-button", true);
  const page = pageShell("test-button");
  assert(beta.includes('data-view="truth"'), "the beta timing pane has a truth-table view");
  assert(beta.includes('data-truth-action="generate"'), "all input cases can be generated");
  assert(beta.includes('data-truth-action="check"'), "a pasted table can be checked");
  assert(beta.includes('data-truth-action="save-copy"'), "a table and its LaTeX can be saved with the project");
  assert(beta.includes('data-truth-action="export-copy"'), "the generated LaTeX can be exported");
  assert(beta.includes('data-truth-table'), "the table can be edited in the pane");
  assert(beta.includes('data-truth-latex'), "the converted LaTeX is shown in the pane");
  assert(!page.includes('data-view="truth"'), "the standalone timing page is unchanged");
});

Deno.test("E3.2: the beta Diagram view is the editor (Undo, Redo, the grid); the Edit tab is retired; the standalone page is unchanged", () => {
  for (const html of [dockShell("test-button", true), dockShell("test-button", true, true)]) {
    const view = html.slice(html.indexOf('class="td-view"'), html.indexOf('class="td-source"'));
    assert(view.includes('data-do="undo"') && view.includes('data-do="redo"'), "Undo and Redo sit above the drawing");
    assert(view.includes('aria-keyshortcuts="Control+Z"') && view.includes('aria-keyshortcuts="Control+Y Control+Shift+Z"'), "the buttons name their keys");
    assert(view.includes('role="grid"') && view.includes('aria-label="Timing diagram editor"') && view.includes('tabindex="0"'), "the drawing carries one focusable grid");
    assert(view.indexOf('class="td-drawing"') < view.indexOf('role="grid"'), "the grid is an overlay after the drawing, never inside its SVG");
    assert(!html.includes('data-view="edit"') && !html.includes("td-edit") && !html.includes("td-chips"), "E3.5: no Edit tab, grid panel or chips in the beta");
    assert(view.includes("td-flag"), "the circuit warning stays with the drawing");
    assert(!html.includes("data-logic-calculation") && !html.includes("calculate-timing") && !html.includes("td-titles"), "TM2: the calculation is in the host's Logic pane; titles and ticks are in Look");
  }
  for (const html of [pageShell("test-button"), dockShell("test-button")]) {
    assert(!html.includes('role="grid"') && !html.includes('data-do="undo"'), "without betaFeatures there is no canvas");
  }
});

Deno.test("E3.3: + Signal and the context strip sit above the drawing in the beta Diagram view only", () => {
  for (const html of [dockShell("test-button", true), dockShell("test-button", true, true)]) {
    const view = html.slice(html.indexOf('class="td-view"'), html.indexOf('class="td-source"'));
    const bar = view.slice(view.indexOf('class="td-canvas-bar"'), view.indexOf('class="td-strip"'));
    assert(bar.includes('data-signal-menu') && bar.includes('aria-haspopup="menu"') && bar.includes('aria-expanded="false"') && bar.includes(">+ Signal</button>"), "+ Signal is a menu button in the bar");
    const strip = view.slice(view.indexOf('class="td-strip"'), view.indexOf('id="WaveDrom_Display_0"'));
    assert(strip.includes('role="group"') && strip.includes('aria-label="Signal options"') && / hidden[ >]/.test(strip.slice(0, 120)), "the strip is a labelled group, hidden until a lane is chosen");
    assert(strip.includes('<select') && strip.includes('data-strip="lane"'), "the strip names its lane in a list of every lane");
    for (const [act, label] of [["rename", "Rename"], ["label", "Label"], ["up", "Move up"], ["down", "Move down"], ["remove", "Remove"]]) {
      assert(strip.includes(`data-strip-do="${act}"`) && strip.includes(`>${label}</button>`), `the strip has ${label}`);
    }
    assert(strip.includes('aria-keyshortcuts="F2"') && strip.includes('aria-keyshortcuts="Alt+ArrowUp"') && strip.includes('aria-keyshortcuts="Alt+ArrowDown"'), "the strip's buttons name their keys");
    for (const key of ["clock", "period", "phase", "group", "delay", "hidden", "hideName"]) assert(strip.includes(`data-strip="${key}"`), `the strip sets ${key}`);
    assert(!/#[\da-f]{3,6}\b|style="[^"]*colou?r/i.test(strip + bar), "no colours in the markup: the CSS uses roles");
    assert(view.indexOf('class="td-strip"') < view.indexOf('role="grid"'), "the strip comes before the grid in the tab order");
  }
  for (const html of [pageShell("test-button"), dockShell("test-button")]) {
    assert(!html.includes("td-strip") && !html.includes("data-signal-menu"), "without betaFeatures there is no strip and no + Signal");
  }
});

Deno.test("external beta controls can live outside the timing drawing pane", () => {
  const dock = dockShell("test-button", true, true);
  const controls = dockSettings("test-button");
  assert(!dock.includes("data-look-split"), "the diagram pane has no look-controls splitter");
  assert(!dock.includes("td-view-look"), "the diagram pane has no docked Look and Size controls");
  assert(controls.includes("td-side-look") && controls.includes("td-side-size"), "Look and Size controls render in the external sidebar");
});

Deno.test("E3.4: the bar has Add step, Remove step and Arrow; the arrow strip lists arrows, shapes and the label", () => {
  for (const html of [dockShell("test-button", true), dockShell("test-button", true, true)]) {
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
  for (const html of [pageShell("test-button"), dockShell("test-button")]) assert(!html.includes("td-strip-arrow") && !html.includes('data-do="add-step"'), "without betaFeatures neither exists");
});

Deno.test("E3.5: without betaFeatures the Edit tab and its panel stay", () => {
  for (const html of [pageShell("test-button"), dockShell("test-button")]) {
    assert(html.includes('data-view="edit"') && html.includes("td-edit"), "the standalone and non-beta shells keep the step grid");
  }
});

Deno.test("TM2: every title, tick and look setting appears exactly once in each layout, inside Look", () => {
  const count = (html, s) => html.split(s).length - 1;
  const keys = ['data-band="head" data-key="text"', 'data-band="head" data-key="tick"', 'data-band="head" data-key="tock"', 'data-band="foot" data-key="text"', 'data-band="foot" data-key="every"', 'data-look="grid"', 'data-look="tickAbove"', 'data-size="hscale"', 'data-size="w"'];
  const layouts = {
    page: [pageShell("b"), 'data-sub="look"'],
    dock: [dockShell("b"), 'data-sub="look"'],
    beta: [dockShell("b", true), 'class="td-view-look"'],
    workbench: [dockShell("b", true, true) + dockSettings("b"), "td-side-look"],
  };
  for (const [name, [html, look]] of Object.entries(layouts)) {
    for (const key of keys) assert(count(html, key) === 1, name + ": " + key + " appears " + count(html, key) + " times");
    for (const key of keys.slice(0, 7)) assert(html.indexOf(key) > html.indexOf(look), name + ": " + key + " is in Look");
    assert(!html.includes('data-sub-tab="title"') && !html.includes(">Title and ticks<"), name + ": no separate Title and ticks");
  }
});
