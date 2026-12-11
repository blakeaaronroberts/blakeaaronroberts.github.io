# EMB1: Embeddable tools and domain workbenches (plan)

Status: dispatched 2026-12-10, plan only, builder-editor, sonnet/medium.

## Blake's request (UPDATES_FROM_BLAKE.md, Feature 5)
All tools embeddable in an outside page (Canvas for students). Split the Workbench into domains: Digital (single module, combinational or sequential; sub-tools show only applicable parts), Analog (later, with SPICE), System (ER, Block, Doc). Multi-module digital projects: later; research its ceiling in a later batch.

## Override (Blake, 2026-12-10)
Blake is driving: no waiting for approvals; up to four builders; Steward decides within the hard limits.

## Plan delivered 2026-12-10
`proposals/emb1-embeddable-plan.md` on `emb1` (bbde63d). Steps EMB1.1 to EMB1.12.
Defaults taken under Blake's override (plan recommendations): one Workbench page with `?domain=&mode=`; student picks mode; Multi-module hidden until researched. EMB1.11 (Canvas iframe test) is Blake's and still owed; code that depends on it waits. EMB1.1, 1.2, 1.7 touch unowned paths and need Steward hand-offs to builder-sim, builder-logic, builder-site.
- EMB1.7 sim done (emb1-sim aa582ed). Wiring in tools/figure-editor/src/index.js (pass mode to sim, call pane.refresh in setMode) goes to builder-editor after logic part lands; approved by default under Blake's override 2026-12-10.
- Unapproved (Blake decides): sweep.js Sequential line 'The circuit can store a level (a flip-flop, a latch or feedback).' Default: kept.
- EMB1.1 sim done (emb1-simembed 307abbf). Default: simulator not added to shared TOOLS (changes Tools menu; Blake decides later). Slides embed storage dispatched on emb1-slides.
- EMB1.1 slides done (emb1-slides 815a4d7). Default: embed draft persists across reloads. Integration owed: merge emb1-site, emb1-simembed, emb1-slides into emb1 once emb1-site reports.
- EMB1 integrated on emb1 at 9d60df7 (2026-12-10): shared 246, figure-editor 129, simulator 79, slides 84, analyze 57 pass. Open: ?theme= uses Quarto toggleColorMode (check on first render); curated embed pages ignore ?theme=; EMB1.11 Canvas test is Blake's; EMB1.12 research memo later.
---
title: "Batch EMB1"
doc-type: batch
repo: blakeaaronroberts.github.io
---

### EMB1: Embeddable tools and domain Workbenches (plan only)

Status: Plan written, in review (branch `emb1`, not pushed). Plan: `proposals/emb1-embeddable-plan.md`. No code changed; steps EMB1.1 to EMB1.12 wait for Blake's decisions D1 to D9. Unapproved strings: none added yet (the plan lists a few for later).

#### EMB1.3 and EMB1.4 (builder-editor)

Pure core `tools/figure-editor/src/domains.js`, `mount({domain, mode})`, `?domain=&mode=` on the Workbench page. No new on-screen string. Unapproved strings: none. The Domain names in `DOMAINS` ("Digital Workbench", "System Workbench", "Analog Workbench") are data only, not drawn yet; they become unapproved strings when EMB1.5 or EMB1.8 draws them.

#### EMB1.5 and EMB1.6 (builder-editor)

Status: Code on branch `emb1`, not pushed. Scenario `wbdomain` unrun (no quarto). No screenshot.

Done: mode selector in `.fe-tabs-end` (Combinational, Sequential, Multi-module disabled "later"), live tab filter, mode kept under `embed/figure-editor/<domain>/mode`, "Switch to Sequential" offer from the analysis verdict, bare `?domain=digital` is Combinational, `?view=` clamped to the mode's tabs (also fixes the editor reading `?view=` from the URL itself, and a saved layout holding a hidden tab). "Has no" messages replaced in `function.js` and `figures.js` when a mode is set; the full Workbench (no domain) keeps the old text.

Not done, by scope: `tools/schematic-editor/src/sweep.js` (its "so it has no truth table" is mapped in `figures.js` and `function.js` instead; edit there if wanted), `editor.css` (the selector is unstyled: `.fe-modes`, `.fe-mode`, `.fe-mode-offer`; UX designer), the Export menu's list of parts (in schematic-editor `app.js`; it reads `cannot` and `hidden` from `figures.js`).

For EMB1.7 (Steward hands off; not edited here):
- `tools/simulator/src/pane.js:25` "The circuit has no input ports."
- `tools/simulator/src/pane.js:30` "The circuit has no flip-flop or latch with stored state." (never render in Combinational)
- `tools/logic/analyze/src/analyze.js:24` "..., so it has no truth table." (`function.js` strips or replaces it for now)
- `tools/logic/analyze/src/analyze.js:33` "This circuit stores no state, so it is not a state machine. The Function tab shows its truth table."

Unapproved strings (append only):
- Mode (selector's accessible name)
- Combinational, Sequential, Multi-module (later) (selector options)
- Switch to Sequential (offer button)
- Add an input and an output in the Schematic, or write a function here.
- This circuit stores state. Switch to Sequential to see its state and outputs.
- This circuit stores state. See State machine for its next-state and output functions. (reserved; Sequential shows the functions)
- Add a flip-flop in the Schematic to start a state machine.
- This circuit stores state. Switch to Sequential to draw its state table.
- This part is drawn in Combinational mode only.
- Add a component in the Schematic to draw the circuit.
- Add an input and an output in the Schematic to draw the truth table.
- Choose one of the design's outputs to draw its K-map.
- Sequential, stateful circuit, Function tab: the analyzer's sentence with ", so it has no truth table" dropped (text comes from `analyze.js`).
- (EMB1.7 simulator, domain mode only) Add an input port in the Schematic to drive the circuit.
- (EMB1.7 simulator, Sequential only) Add a flip-flop or latch in the Schematic to give the circuit stored state.
- EMB1.7 analyze.js, Sequential mode, stateful circuit: "This circuit stores state (ff is a D flip-flop)." (same sentence, clause dropped)
- EMB1.7 analyze.js, mode set, not-combinational reason: the reason alone, without the "Not combinational: " prefix.
- EMB1.7 reuses already listed: "Switch to Sequential to see its state and outputs." and "Add a flip-flop in the Schematic to start a state machine." (from analyze.js now, not only function.js).
- EMB1.8 sweep.js, mode set: Combinational: "This circuit stores state. Switch to Sequential to draw its state table." (same as figures.js); Sequential: "The circuit can store a level (a flip-flop, a latch or feedback)." (clause dropped). No mode: unchanged.
- EMB1.8: no other new string. Copies of next-step sentences in `analyze.js` and `sweep.js` are checked against `domains.js` by `tools/figure-editor/test/strings-sync.test.js`.

EMB1.8 status: mode wired to the Simulator, State machine and Function parts (`setMode` refreshes all three); selector styled in `tools/schematic-editor/editor.css` (the file lives there, not in figure-editor). Scenario `wbdomain` unrun (no quarto). No screenshot.

#### EMB1.8s and EMB1.9 (builder-editor)

Status: Code on branch `emb1`, not pushed. System tabs Blocks and Slide (tests added); Analog (`?domain=analog`) shows a stub page instead of the Workbench; "Get embed code" button in the tab bar end (hidden in embeds). Scenario `wbdomain` unrun (no quarto). No screenshot. Stub and button are unstyled (`.fe-stub`, `.fe-embedcode*`; UX designer, CSS lives in schematic-editor).

Unapproved strings (append only):
- Coming with SPICE simulation. (Analog stub page)
- Get embed code (button)
- Embed code (text box's accessible name)
- Copied. / Copy the text above. (status after the button)
- Snippet text: title "Digital Workbench, combinational" etc. (the domain's name and mode), as in plan section 4.
#### EMB1.2 and EMB1.10 (builder-site)

Status: Code on branch `emb1-site`, not pushed. No quarto: render and sri unrun. No screenshot. `?theme=` calls Quarto's `toggleColorMode` (unverified until a render). Touched `output-actions.js` too (the `fe-copy-format` key lives there). Curated `block-diagram` brings `tools/schematic-editor/` code (its page lists that editor's css), like `timing`.

Unapproved strings (append only):
- Your edits are not kept. (note shown in an embed when the browser blocks storage)
#### EMB1.1 (builder-sim)

Simulator embed: `storageFor(search)` in `tools/simulator/src/index.js` gives `embed/simulator/` under `?embed`, else `simulator/`; page calls `startEmbed("simulator")`; the Workbench link is `leaving(...)`. Slides embed storage not done (builder-slides). Simulator is not in `tools.js` TOOLS, so the shared per-page embed test does not cover it. No new on-screen string.
#### EMB1.1 (builder-slides)

Slides embed: `storageFor(search)` in `tools/slides/src/index.js` gives `{draft, edit}`; `?embed` uses `embed/slides/draft-v1` and `embed/slides/edit/{figure-editor,timing-diagram}/`, else the old `slides-draft-v1` and `slides/edit/...`. Page passes it as `options.storage`; `startEmbed("slides")` was already there. Slides has no link out (no `<a href>` to another page), so no `leaving()` mark needed. No new on-screen string.

#### EMB1.11 (builder-site, branch `emb111`)

Status: Test kit written: `docs/embed-test/CANVAS_TEST.md` (17 iframe snippets, checklist, unverified list). Blake runs it in Canvas and reports. No code changed. Unapproved strings: none.

## Decisions (Blake, 2026-12-11)
- Digital workbench ships single circuit first: mode selector Combinational or Sequential; each tab hides inapplicable content instead of "circuit has no..." messages. Multi-circuit projects (modules instantiating modules) later, after research on the ceiling.
- System workbench modules: Requirements (ER), Block Diagram and Interface, Doc Generator, Slides.
- FSM lives in both the Digital workbench and a standalone embeddable page.
- EMB1.11 Canvas embed test: Blake does it after SHELL1 lands, so it is done once.
- Analog workbench waits for SPICE simulation work.
