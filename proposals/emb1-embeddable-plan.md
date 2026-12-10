# EMB1: every tool embeddable, and the Workbench split into domains (plan only)

Batch EMB1, branch `emb1`. Plan only: no code changed. Source: `docs/UPDATES_FROM_BLAKE.md`, Feature 5. All strings below are
unapproved. File and line cites are from branch `emb1` at 1a846be.

Files named in the brief that do not exist in this tree: `docs/batches/EMB1.md` (created now, status line only),
`docs/skills/workbench/host.md` and `layout.md` and `docs/skills/shared/tool-interface.md` (they live at
`docs/cards/skills/workbench/host.md`, `.../layout.md`, `docs/cards/skills/shared/tool-interface.md`; I read those), and
`docs/vision/editor.md` (a redirect stub to `docs/cards/roles/builder-editor.md`). No EMB1 row in `docs/STEWARD_HANDOFF.md`;
I did not add one (Steward).

## 1. What exists today

Two embed mechanisms.

**Quick embed (`?embed`).** Any tool page opened with `?embed`.
- `_includes/embed.html:2` adds `html.ts-embed` before first paint when the query has `embed`. `tools/_metadata.yml:7`
  includes it on every page under `tools/`.
- `tools/shared/src/embed.js`: `isEmbed` (l.15), `leavesPage` (l.18), `leaving` (l.24), `startEmbed(tool, {always})` (l.29).
  It adds the class (l.31), strips `href` from links that leave the page, now or later (l.34-40), disables the site search
  shortcut (l.43), and when framed posts `{type:"tool-size", tool, height}` to `"*"` (l.46-56). Logic tools send their
  `[data-embed-root]` or `.ts` bottom; editors send the constant `EDITOR_HEIGHT = 640` once (l.13, l.50).
- `tools/shared/shell.css:116-117` hides `#quarto-header`, footers, `.an-link`, `[data-leaves]` and removes body top padding.
- The host page follows the height with `assets/js/embed-resize.js` (needs a script; caps at 4000 px, l.8).

**Curated embed (`embeds/<id>/embed.json`).** Built after render by `scripts/build-embeds.js` (`_quarto.yml` post-render) with
`scripts/embeds-lib.js`: a standalone folder `_site/embeds/<id>/` with only the named modules, no navbar, no links, own theme
copy, sessionStorage under `embed/<id>` (embeds-lib l.107-109), a Reset button, `startEmbed(..., {always:true})` (l.138).
Modules allowed: `truth-table`, `kmap`, `solver`, `analyze`, `schematic-editor`, `timing` (embeds-lib l.5). One example exists:
`embeds/kmap-majority`. A page of this site uses `{{< tool id >}}` (`_includes/tool.lua`). Schematic and timing embeds carry
the symbol pack (`embeds/README.md`: "about 11 MB"; `du` of `tools/schematic-editor/symbol-pack` today: 8.5 MB).

**Which tool pages call `startEmbed` today** (grep of `*.qmd`):

| Tool (tools.js id) | Page | startEmbed | Own embed storage |
|---|---|---|---|
| Workbench (`figure-editor`) | `tools/workbench/index.qmd:51` | yes | yes: `embed/figure-editor/`, `embed/timing-diagram/`, `migrate:false` (l.43-ish) |
| Schematic Editor | `tools/schematic-editor/index.qmd:24` | yes | yes: `embed/schematic-editor/` (l.16) |
| Timing Diagram | `tools/timing-diagram/index.qmd:21` | yes | yes: `embed/timing-diagram/` plus editorKey |
| Truth Table, K-map, Solver, Analyzer, Number Systems | `tools/logic/*/index.qmd` | yes | none needed: no `localStorage` in `tools/logic/*/src` |
| Block Diagram | `tools/block-diagram/index.qmd:17` | yes | yes: `embed/block-diagram/` (l.16) |
| Slides | `tools/slides/index.qmd:16` | yes | **no**: `mount(el)` with no storage option |
| Simulator | `tools/simulator/index.qmd` | **no** | **no**: `storage: "simulator/"` always (l.19) |
| Specimen | `tools/specimen/index.qmd` | no | not a student tool; skip |

Inside the Workbench, the Simulator and Block Diagram tabs derive their keys from the host prefix
(`schematic-editor/src/app.js:2866, 2873`), so they are already isolated when the Workbench is embedded.

## 2. Gaps per tool

Cross-cutting (apply to all):

1. **Cross-origin iframe.** Canvas pages come from another origin. `startEmbed` posts with target `"*"` and only a height
   (`embed.js:53`), which is safe. `embed-resize.js` matches `e.source`, not origin, which is fine, but it needs a `<script>` on
   the host page. Canvas's editor normally strips scripts (as far as I know; Blake or the Canvas admin must confirm). So the
   Canvas snippet must be a fixed-height iframe and the tool must not rely on the parent for height.
2. **Frame permission and CSP.** `grep` finds no `Content-Security-Policy`, `frame-ancestors` or `X-Frame-Options` anywhere
   in the repo, `_quarto.yml`, `.github/workflows` or `_includes`. GitHub Pages sets none that I can control from here.
   Whether Canvas allows our domain in `frame-src` is a Canvas admin setting, not code. Not verified: needs a real test.
3. **Storage across origins.** `localStorage` in a third-party iframe is partitioned or blocked in some browsers (Safari, and
   Chrome with third-party storage limits). Every `try {...} catch` in the code already degrades to "nothing kept"
   (e.g. `shell.js:68-83`), but nothing tells the student that edits are lost on reload. Need a visible one-line note
   (new string) when storage throws in embed mode.
4. **Shared global keys.** `project-name` (`shell.js:67`) and `fe-copy-format` (`output-actions.js:15`) are un-prefixed and
   shared with the full site. An embed on the same origin as the full site would read and write them. Prefix with `embed/` when
   `isEmbed`.
5. **Height.** Editors send a fixed 640 (`embed.js:13`); the Workbench has tabs, split view and a flyout and wants more.
   Snippet must set a height; recommend 800 for Workbench domains (decision D4).
6. **Theme.** The quick embed uses the site's full Quarto theme and `prefers-color-scheme` via `respect-user-color-scheme`
   (`_quarto.yml`). There is no `?theme=` override, so a Canvas page in light mode with a student on dark OS gets dark. Add
   `?theme=light|dark` read by `_includes/embed.html`.
7. **Site chrome that survives.** `shell.css:116` hides navbar and footer, but the Quarto title block and the page's own intro
   paragraphs (e.g. `.ts-intro` in `kmap/index.qmd`) still show. Check each page; hide `.quarto-title-block` in embed.
8. **Third-party and CDN assets (offline and network).** MathJax loads from `cdn.jsdelivr.net` (`shared/src/mathjax.js:15,18`;
   `_quarto.yml:115`; `_includes/mathjax-config.html:5`). Slides loads Google Fonts (`slides/src/app.js:119`). Fonts for the
   theme come from `fonts.googleapis.com` (`embeds-lib.js` `themeOf`). A school network that blocks these shows no maths or
   wrong fonts. DigitalJS (unpkg) and WaveDrom (cdnjs) are on explorations pages only (`_includes/digitaljs.html`,
   `wavedrom.html`), not tools; not a gap. The synthesis engine (about 20 MB in `tools/shared/src/sv`, `du`) is not in curated
   embeds by design (`embeds-lib.js:57`); in a `?embed` Workbench it still loads on demand, so SystemVerilog tab stays a
   heavy first use. Decision D5.
9. **Links that leave.** `leaving()` marks controls (`data-leaves`). The Workbench "Open in Workbench" and `Open in the Workbench`
   (`simulator/src/pane.js:27`) buttons must carry `leaving`; the Simulator page has no `startEmbed` so they would show.
10. **`?open=`** is same-site only (`openurl.js`). For Canvas, a starting circuit needs a curated embed (`start` file) or a
    same-site URL; arbitrary URLs are refused, which is correct.

Per tool:

| Tool | Gap | Fix | Size |
|---|---|---|---|
| Simulator | no `startEmbed`; storage `simulator/` shared with full site (l.19); Workbench link visible | add `startEmbed("simulator")`; `embed ? "embed/simulator/" : "simulator/"`; `leaving` on the Workbench link | S |
| Slides | no embed storage; no `leaving` audit; Google Fonts loaded at l.119 | embed storage key; audit | S |
| Workbench | embed storage exists; 8 tabs always; `?view=` exists; no domain | domain config (section 3) | M |
| Schematic, Timing Diagram | symbol pack about 8.5 MB (du) fetched on open; fixed 640 | accept; document load time; height option | S |
| Truth Table, K-map, Solver, Analyzer, Number Systems | none beyond cross-cutting 4, 6, 7 | | XS |
| Block Diagram | fine | | XS |
| Curated embed builder | module list lacks `simulator`, `block-diagram`, `slides`, `number-systems`, and any domain | add after domain config exists (optional) | M |

## 3. Domain workbenches

**Mechanism that already exists.** The host passes `parts`; `schematic-editor/src/app.js:569` builds `workspaceViews` from
which parts exist (`PARTS.sim`, `PARTS.func`, `PARTS.machine`, `PARTS.sv`, `PARTS.blocks`), always adding `figure`, `timing`,
`slide`. The shell draws tabs from the static `SECTIONS` array (`figure-editor/src/tabs.js:16`, used at `index.js:61, 72`).
`TOOLBAR_VIEWS` (tabs.js:38) already hides toolbar groups per tab. So a domain is: a filtered `SECTIONS`, a filtered `parts`,
and a default view. No logic is copied into the host (card rule).

**New file `tools/figure-editor/src/domains.js`** (pure, no DOM, Deno-testable):

```js
export const DOMAINS = {
  digital: { name: "Digital Workbench",  tabs: ["figure","timing","sim","function","machine","sv","slide"], modes: ["combinational","sequential"], view: "figure" },
  analog:  { name: "Analog Workbench",   tabs: [],                 modes: [], stub: true },   // later, with SPICE
  system:  { name: "System Workbench",   tabs: ["blocks","slide"],  modes: [], view: "blocks" }, // ER, Doc added as their tools land
};
```

`tabsFor(domain, mode)` returns the keys. `mount(el, { domain, mode })` filters `SECTIONS`, drops the unused `parts`
(so `workspaceViews` follows with no change to `app.js`), and sets `view`. No `domain`: today's behaviour, all 8 tabs (the full
Workbench stays as the main tool). Route: `workbench/?domain=digital&mode=comb&embed` (also `?view=` still works).

**Digital: mode selector.** One control in the tab bar end (`.fe-tabs-end`, index.js:62). Two modes now:
- **Combinational** (single module): tabs Schematic, Function (truth table, K-map, solver, algebra), SystemVerilog, Timing,
  Simulator, Slide. Hides State machine. The Simulator pane hides its state/force controls (`pane.js:30`, `noStateElements`).
- **Sequential** (single module): all Digital tabs; State machine is first after the Schematic. Function tab shows the
  next-state and output functions only (what `function.js:46` already builds from the machine).
- Mode is a view filter, not a gate: if a loaded circuit disagrees with the mode (the analysis says stateful,
  `sweep.js:42`), the selector offers "Switch to Sequential" (one line) instead of an error. Auto-pick on load is a
  decision (D3).
- **Multi-module** is not built. The selector shows it disabled with "Later" (unapproved string); decision D6.

**Sub-tools show only what applies.** Today an inapplicable part says what it lacks:

| Where | Message today | Domain behaviour |
|---|---|---|
| `figure-editor/src/function.js:33` | "The circuit has no function." | In Combinational with a sequential circuit: offer mode switch; with an empty circuit: show the Function tab's own "start" state, no sentence about absence |
| `function.js:46` | "The state machine has no next-state or output functions." | hide the State machine tab content until a stateful element exists, show "Add a flip-flop to start" prompt |
| `figures.js:95` | "This design has no ${part}." | filter the export menu by mode so a part that cannot exist is not listed |
| `simulator/src/pane.js:25,30` | "No circuit loaded." / "The circuit has no flip-flop or latch with stored state." | in Combinational, never render the start-state block |
| `schematic-editor/src/sweep.js:42` | "...so it has no truth table." | Combinational mode never reaches it; Sequential hides the truth-table row |
| `logic/analyze/src/analyze.js:24` | "This circuit stores state ..., so it has no truth table." | mode-aware wording: in Sequential, the sentence becomes a heading "State and outputs" |

Rule: a message that says what is absent is replaced by (a) hiding the control, or (b) one prompt that says what to do next.
Genuine errors (bad file) stay. This touches `function.js`, `figures.js` (owned: figure-editor), `sweep.js` (schematic-editor,
owned), `pane.js` (simulator, **not owned**: Steward), `analyze.js` (logic, **not owned**: Steward). So the plan has an
owned-only first pass (tab filter and mode selector) and a second pass needing Steward hand-off for simulator and logic.

**Analog.** Stub only: `DOMAINS.analog.stub = true`; `?domain=analog` shows a one-line "Coming with the SPICE simulator"
page (new string). No tabs, no storage. Nothing else until a SPICE engine batch exists.

**System.** Tabs: Block Diagram now (`blocks` section exists, BD2). ER tool, Block/Interface Definition and Documentation
Generator are Features 2 to 4 of the same file and are not built; `DOMAINS.system.tabs` gains a key per tool as each ships. The
workbench's project ZIP already has a `diagram` part (`project.js` STORAGE_KEYS), so System needs no new format yet.

**Storage per domain.** Prefix `figure-editor/` is shared today by the full Workbench. A domain must not share one circuit
with another domain on the same origin by accident: embed keys `embed/figure-editor/<domain>/`. Full-site domain pages
(not embed) keep `figure-editor/` so one student's saved work is the same circuit in Full and Digital (migration: none, same
keys; decision D2).

**Research for the multi-module ceiling (later batch, do not start).** Questions, each needing a measured answer:
1. Size limit of one circuit file: how many components before the editor's render (SVG), the netlist sweep, and
   `sim` lag? Measure with generated circuits at 10, 100, 1000, 10000 elements. (No such measurement exists in the repo.)
2. Hierarchy: does the `circuit` format (`circuit/0.4`) represent a module instance? If not, which format version and which
   pinned `circuit-model` release (builder-model, not the editor) change it?
3. Analyzer and truth-table limits: `CAP` in `logic/analyze/src/analyze.js:4` bounds enumeration; what is the true input
   limit for a combinational table, and for state-space of a sequential design?
4. Synthesis: the in-browser Yosys engine (`tools/shared/src/sv`, about 20 MB, `yowasp-fetch.js`) memory and time on
   multi-file projects; whether a multi-file SystemVerilog input (`svinput.js`) is needed.
5. Browser limits: `localStorage` quota (about 5 MB per origin, as far as I know) against project ZIP size; whether IndexedDB
   is needed.
6. Where a student would reach for something heavier (Verilator-class, FPGA flow) and the tool should stop and say so.
Output: a memo in `proposals/`, with numbers from a script, owner builder-model plus builder-editor.

## 4. Embed URL and Canvas snippet

One address per domain or tool; the page already ignores unknown parameters.

```
https://blakeaaronroberts.github.io/tools/workbench/?domain=digital&mode=comb&embed
https://blakeaaronroberts.github.io/tools/workbench/?domain=system&embed
https://blakeaaronroberts.github.io/tools/logic/kmap/?embed
https://blakeaaronroberts.github.io/tools/logic/kmap/?embed&theme=light
```

Parameters (new ones marked): `embed` (exists), `domain` (new: `digital`, `analog`, `system`), `mode` (new: `comb`,
`seq`), `view` (exists: the first tab), `theme` (new: `light`, `dark`), `open` (exists: a same-site file).

Canvas snippet, no script, fixed height (Canvas's embed box may want a different form; Blake to confirm):

```html
<iframe src="https://blakeaaronroberts.github.io/tools/workbench/?domain=digital&mode=comb&embed"
        title="Digital Workbench, combinational" width="100%" height="800"
        style="border:1px solid #888" loading="lazy" allowfullscreen></iframe>
```

A "Get embed code" button in the full pages (leaving-marked, hidden in embeds) shows this text for the page's current tool and
settings. Decision D7. Starting circuits for a problem set: curated embeds (`embeds/<id>/embed.json`) are the way, since the
build copies the file and no outside URL is fetched.

## 5. Steps

Owner roles are the card names. Risk is L/M/H. Each step has a test that runs without a browser unless noted.

| Step | What | Owner | Risk | Test |
|---|---|---|---|---|
| EMB1.1 | `startEmbed` for Simulator; `embed/simulator/` storage; `leaving` on the Workbench link; Slides embed storage | builder-editor needs Steward OK for `tools/simulator/` and `tools/slides/` (not owned) | L | `quarto run tools/shared/test/run.js` plus a test that every page in `TOOLS` calls `startEmbed` and passes an `embed/` storage when embedded |
| EMB1.2 | Embed hygiene: prefix `project-name` and `fe-copy-format` with `embed/`; hide `.quarto-title-block`; `?theme=` in `_includes/embed.html`; visible "edits are not kept" note when storage throws | builder-editor (`embed.js`, `shell.js`, `shell.css`); `_includes/embed.html` and `shell.css` need Steward OK | M | embed.test.js additions with the fake window; shell test |
| EMB1.3 | `domains.js` (pure): `DOMAINS`, `tabsFor`, `modeFor(circuitVerdict)`; unit tests | builder-editor | L | new `figure-editor/test/domains.test.js` |
| EMB1.4 | `mount({domain, mode})`: filter `SECTIONS`/`parts`; `?domain=&mode=` on `workbench/index.qmd`; embed storage `embed/figure-editor/<domain>/` | builder-editor | M | tabs test (count of tabs per domain/mode); browser scenario `wbdomain` (Blake approves any look check) |
| EMB1.5 | Mode selector in `.fe-tabs-end`; "Switch to Sequential" offer from the analysis verdict; Multi-module shown disabled | builder-editor, then UX designer for the look | M | domains test plus scenario; new strings listed |
| EMB1.6 | Replace "has no..." messages with hide or next-step prompts, owned files first (`function.js`, `figures.js`, `sweep.js`) | builder-editor | M | existing function and figures tests updated; new tests that no listed sentence appears in a mode where it cannot apply |
| EMB1.7 | Same for `simulator/src/pane.js` and `logic/analyze/src/analyze.js`, mode-aware | builder-sim and builder-logic (Steward dispatches) | M | simulator and analyze tests |
| EMB1.8 | System domain: tabs `blocks`, `slide`; Analog stub page | builder-editor | L | domains test; scenario |
| EMB1.9 | "Get embed code" button and docs snippet (`docs/HOW_TO_embed_in_canvas.md` by Scribe) | builder-editor, Scribe | L | test that the snippet's URL parses and carries `embed` |
| EMB1.10 | Curated embeds: add `simulator`, `block-diagram`, `number-systems` to `MODULES`; optional domain embed | builder-site (`scripts/` not owned by editor) | M | `scripts/test` embeds tests |
| EMB1.11 | Real check on a Canvas test course: iframe allowed, storage, height, fonts and MathJax from CDN | Blake | H (outside our control) | manual |
| EMB1.12 | Research memo: multi-module ceiling (list in section 3) | builder-model plus builder-editor | M | numbers from a script |

Order: EMB1.11 first in parallel (answers whether the whole approach works), then 1.1, 1.2, 1.3, 1.4, 1.5, 1.6; 1.7 and 1.10 as
slots free; 1.8, 1.9, 1.12 last. Out of scope here: ER tool, Block/Interface tool, Documentation Generator (Features 2 to 4).

## 6. Decisions for Blake

| # | Question | Recommendation |
|---|---|---|
| D1 | Domains as `?domain=` on the existing Workbench page, or separate pages (`tools/workbench/digital/`) | One page, `?domain=`. One code path, no copied tabs. Add thin bookmarkable pages later if Canvas needs plain URLs |
| D2 | Domain and full Workbench share saved work on the site? | Yes on the full site (same keys, so nothing to migrate); separate keys for embeds |
| D3 | Mode picked by the student only, or auto-set from the loaded circuit? | Student picks; a circuit that disagrees gets a one-line "Switch to Sequential" offer, never an error |
| D4 | Embed height for the Workbench: 640 (constant `embed.js:13`) or 800 | 800 in the snippet; keep 640 default for single editors |
| D5 | Block the synthesis engine (about 20 MB) in `?embed` Workbenches? | Keep on demand, show a size note before the first SystemVerilog use; revisit after the Canvas test |
| D6 | Show "Multi-module" disabled in the selector, or hide it until built | Hide it. A disabled option invites questions; add it when the research memo exists |
| D7 | "Get embed code" button on full pages? | Yes, small, in the Export/share menu; removes hand-built URLs |
| D8 | Run the Canvas test (EMB1.11) before any code | Yes: if Canvas blocks the iframe, steps 1.4 onward change shape (a downloadable HTML page instead) |
| D9 | Lift the owned-paths limit for EMB1.1, 1.2, 1.7: allow touching `tools/simulator/`, `tools/slides/`, `tools/logic/analyze/`, `_includes/` | Steward dispatches each with the right role; the editor builder does not cross paths |
