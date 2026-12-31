# SHELL2: the shared shell on every tool (plan first)

Status: Plan written (builder-editor, branch `shell2-plan`, 2026-12-11), waiting for Blake's decisions D1 to D9. No code changed. Plan: `proposals/shell2-plan.md`.

## Request (Blake, 2026-12-11)
The shared shell on every tool (including truth table, K-map, solver, timing, requirements, simulator pane, slides where it makes sense), dockable in a workbench, embeddable with interfaces disconnected. Includes R3: the schematic's own pointer, selection and clipboard code unified with the core, with parity tests.

## Plan summary
- Audit: Schematic, Block, Interface, FSM are on the shell. Timing (own TM4 shell), truth table, K-map, solver, analyzer, number systems, ER, Doc Generator, Simulator pane and Slides are not.
- Three tiers: A drawing editors (core), B form tools (shell chrome only, new `viewport: "custom"`), C panes (dock into a host).
- 14 steps. 2.1 to 2.5 R3 (parity table first, then selection, clipboard, pointer and hit, camera and keys). 2.6 to 2.7 embed helper and test. 2.8 Tier B kit. 2.9 Timing, 2.10 ER, 2.11 logic tools, 2.12 Slides and Doc Generator, 2.13 Simulator pane, 2.14 Workbench takes the panes.
- Steps 2.11 to 2.13 are in other builders' paths; Steward dispatches them.

## Decisions for Blake (recommended default first)
- D1 "Interfaces disconnected" = tool-to-tool links and hand-offs off in an embed (not the Interface Definition tool). Default yes.
- D2 Scope by tier (A core, B chrome, C panes). Default yes.
- D3 Run the unrun SHELL1 scenarios before 2.4. Default yes.
- D4 ux-designer pass on Tier B before 2.10. Default yes.
- D5 Do the `.fe-*` CSS split inside 2.5. Default yes.
- D6 Schematic gets Ctrl+X cut if missing. Default yes.
- D7 Timing on `createShell`, chrome only. Default yes.
- D8 Release split: 2.1 to 2.8, then per-tool steps; may stop after 2.5. Default yes.
- D9 R3 steps merge only when all suites and scenarios pass. Default yes.

## Results
- 2.9 (shell2-9, 2026-12-13): Timing page on `createShell`; Frames in toolbar; Look and size, Slide, About as rail panes; look splitter gone on the page. Dock unchanged. `app.js`: mount lines only. timing 187, figure-editor 155, shared 390, schematic 564 pass. Not browser-checked.
- 2.10 (shell2-10 ab461f6, 2026-12-13): requirements page on `createShell`/`formSpec`; Open in toolbar, Data-only export (MD, TeX, JSON); Inputs and Results panes; page now autosaves (`requirements/`). requirements 64, shared 392, strings pass. Not browser-checked.
- 2.11 (shell2-11 c3a41e6, 2026-12-13): five logic pages on Tier B chrome (`shared/src/logic/chrome.js`, opt-in `chrome: true`; hosted mounts unchanged); Export window except number systems; no Undo/Redo (no history). truth-table 28, kmap 22, solver 28, analyze 60, number-systems 117, shared 392, figure-editor 155, requirements 64 pass. Not browser-checked.
- 2.12 Slides (shell2-12s 8c87b15, 2026-12-13): shared shell toolbar, Export window (HTML, Markdown, deck ZIP; replaces Download HTML) and status line; no side panes; an embed stores under `embed/`. Preview and editing unchanged. slides 97, all publish.yml test steps and privacy scan pass. Not browser-checked (`test/browser/check.js` not run).
- 2.12 Doc Generator (shell2-12d, 2026-12-13): shell chrome (toolbar, Export window: .tex, figures ZIP, project ZIP; status line), no rail panes; embed cuts "Read from other tools" and keeps embed/ keys. All CI test steps pass (doc-generator 79, shared 392, schematic 564), privacy scan clean. Not browser-checked.
- Browser check 2.6 to 2.10 (shchk aa7bf17c, 2026-12-31): no bugs; checks 91, 92 added; 8, 11-16, 21, 46-50 pass. Not browser-checked: schematic ?embed.
