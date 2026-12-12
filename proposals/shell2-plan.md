# SHELL2: the shared shell on every tool (plan)

Author: builder-editor, 2026-12-11. Plan only, no code. Branch `shell2-plan`. Batch file: `docs/batches/SHELL2.md`.
Request (Blake, 2026-12-11): the shared shell on every tool, dockable in a workbench, embeddable with interfaces disconnected. Includes R3 from `proposals/shell1-plan.md` (the schematic keeps its own pointer, selection and clipboard code beside the core's).

## 1. Audit: who mounts the shell today

"Shell" here = `tools/shared/src/editor/shell/` (`createShell`: toolbar, rail and flyout panes, status line, Keys panel). Mounted through `createEditor` (core) or directly (schematic).

| Tool | Entry file | On shell? | Notes |
|---|---|---|---|
| Schematic | `tools/schematic-editor/src/index.js` (app.js) | Yes, direct | Chrome via `createShell`; pointer, selection, clipboard, camera still its own (R3). |
| Block Diagram | `tools/block-diagram/src/index.js` | Yes, via `createEditor` | SHELL1.3 |
| Interface Definition | `tools/interface-definition/src/index.js` | Yes, via `createEditor` | SHELL1.3 |
| FSM Editor | `tools/fsm-editor/src/index.js` | Yes, via `createEditor` | SHELL1.3, 1.10 |
| Timing Diagram | `tools/timing/src/index.js` (app.js, shell.js) | No | Own `pageShell` and `dockShell` (TM4); own toolbar and Diagram/Source tabs; own canvas, hit, commands. |
| Figure Editor / Workbench host | `tools/figure-editor/src/index.js`, `tools/workbench/index.qmd` | Host chrome only | Tab bar, split view, rail (WB2). Mounts modules; not itself a core editor. |
| Truth table | `tools/logic/truth-table/src/index.js` | No | Form and table page; own CSS. |
| K-map | `tools/logic/kmap/src/index.js` | No | Own grid view. |
| Solver | `tools/logic/solver/src/index.js` | No | Text in, steps out. |
| Analyzer ("State machine" tab) | `tools/logic/analyze/src/index.js` | No | Text and tables. |
| Number systems | `tools/logic/number-systems/src/index.js` | No | Calculator form. |
| Requirements (ER) | `tools/requirements/src/index.js` | No | Table and form editor; own export (hides SVG/PNG). |
| Doc Generator | `tools/doc-generator/src/index.js` | No | Outline editor (DG2). Not named in Blake's list; System domain member. |
| Simulator pane | `tools/simulator/src/index.js` (pane.js) | No | A pane inside Schematic/Workbench, no own page chrome. |
| Slides | `tools/slides/src/index.js` | No | Own app; Marp preview. |
| Specimen | `tools/specimen/index.qmd` | n/a | Style page, not a tool. |

Owned by builder-editor: schematic, figure-editor, timing, workbench, shared shell, block, fsm, interface, requirements. NOT ours: `tools/logic/*` (builder-logic), `tools/simulator` (builder-sim), `tools/slides` (builder-slides), `tools/doc-generator`. Steps touching those are marked **[other card]** and need the Steward to dispatch or extend the card.

## 2. What "on the shell" means per kind of tool

Not every tool is a drawing. Forcing the drawing-editor core (camera, selection, gesture) on a truth table is wrong. Three tiers:

- **Tier A, drawing editors** (schematic, Block, Interface, FSM, Timing, Slides canvas if any): core `createEditor` or `createShell`, full parity.
- **Tier B, form/table tools** (truth table, K-map, solver, analyzer, number systems, ER, doc generator): the shell chrome only: toolbar (Undo, Redo, Export, Keys), one or two rail panes (inputs, results/warnings), status line, Keys panel. The work area is the tool's own DOM, not an SVG viewport. New `createShell` option `viewport: "custom"` (no camera, zoom cell hidden).
- **Tier C, panes with no page** (Simulator): no chrome of their own. They dock into a host's flyout or a workbench tab, and use shell pane CSS. No standalone shell.

Slides "where it makes sense": toolbar, Export window and status only (Tier B). Slide canvas keeps Marp.

## 3. Dockable in a workbench

Contract already exists (interface 1, `mount(element, options)`, `options.embedded`). Add one more rule: a mounted tool exposes `panes` (core already does) and the host may take them: `shell.dock = "own" | "host"`. In `own`, the tool draws its rail. In `host`, the Workbench rail lists the active module's panes (WB2 rail). Today only the schematic and the three core tools do this; Tier B tools need it so the Workbench rail, not a second inner rail, carries Inputs/Results. Also: one Export menu and one Keys panel per host, fed by the active module (`shell.keys.rows`, `exportProvider`).

New workbench modules (steps 2.9 to 2.12): Truth table, K-map (Digital Combinational), Analyzer (Digital Sequential, already a tab), Solver, Number systems (Digital), ER and Doc Generator (System; ER is already in the System domain plan). Timing is already a tab; the Simulator is already a tab.

## 4. Embed mode with interfaces disconnected

Read as: an embed (`?embed`, `options.embedded`, iframe in Canvas) shows the tool and the shell, and **every link to another tool or the rest of the site is cut**. "Interfaces" is ambiguous (Blake to confirm, D1): the plan takes it as tool-to-tool interfaces (hand-offs, "Open in Workbench", Send to Timing, shared project state, outbound links), not the Interface Definition tool.

Common rules (shell, once):
- `shell` option `embed: true` removes: any `<a href>` leaving the page (or marks it `leaving()` as now), Tools menu, "Get embed code", "Open in Workbench", handoff reads and writes (`handoff.js`), `?open=` from other origins (already refused).
- Storage under `embed/<tool>/...` (already the rule), no cross-tool keys.
- No keys that need the page (Ctrl+S saves a file; fine). Export stays (it is a download, not a link).
- A single `isDisconnected(options)` helper in `shared/src/embed.js` so each tool asks once. **embed.js is on our card.**

Per tool, what is disconnected:

| Tool | Disconnected in embed |
|---|---|
| Schematic | Send to Timing, Send to Simulator, "Open in Workbench", project ZIP import of other tools' files, tour links. Keeps: own Export, own simulator pane only if embedded together. |
| Block / Interface | Shared project document with the other (they are one document in the Workbench; in an embed each is its own document), link to Workbench. |
| FSM | "Send to schematic" (generated circuit), SV export link to Analyzer. Keeps its own tables and Export. |
| Timing | Receive trace from Simulator (`sendToTiming`), Frame hand-off to Slides. Keeps WaveDrom source and Export. |
| Truth table | Open in K-map, Open in Solver (cross-tool links). |
| K-map | Open in Truth table / Solver. |
| Solver | Open in K-map; shared circuit input. |
| Analyzer | Open in Schematic; machine view link to FSM. |
| Number systems | Nothing cross-tool except the site link. |
| ER | Doc Generator link, project ZIP of other roles. |
| Simulator | Waveform to Timing; loading a schematic from the Workbench (takes its own inline netlist or example). |
| Slides | Insert-from-tool pickers that read other tools' localStorage (uses embed storage; picker shows empty). |

Check by test: a shared test mounts every tool with `embedded: true` on the DOM stand-in and asserts: no `a[href]` outside the page, no `handoff` read or write, no storage key outside `embed/`. The EMB1.11 Canvas test is Blake's and covers the real iframe.

## 5. Steps SHELL2.1 to SHELL2.14

Each step small, own branch `shell2-N`, own tests, all existing suites green. R3 first, because it is the risky one and everything else leans on a shared core. Steps 2.1 to 2.5 are R3.

R3 reality (audit): the schematic's `app.js` is 3598 lines. It already imports `defineSelection` and `WHEEL_FACTOR` from the core, and has `createGesture`/`createDrags` use for some drags, but still holds: its own `svg` pointerdown/move/up (lines ~3214, 3351, 3384), its own `clipboard`/`pasteCount` with `D.pasteFragment` and offset `[4n,-4n]` (line ~1466), its own hit code in `hit.js` and its own camera-wheel handler. The core (`editor.js`) has pointer routing, selection, clipboard offset `{offset,n}`, grid cycle, cut. Two implementations can differ on: click vs shift-click toggling, box-add, paste offset, cut, hover hit rank, space-pan, cursors (`data-pan`, `data-hit`).

- **2.1 Parity table first (no code change).** Extend `tools/shared/test/shell-parity.test.js` with a schematic column: a table of 20 interaction rows (click, shift-click, box, shift-box, drag-move undo steps, copy, cut, paste offset sequence, paste in place after cut, Escape, select all, arrow nudge, space-pan, wheel zoom anchor, zoom keys, fit, hover cursor attributes, undo of a gesture, grid cycle, delete). Run each against core test tool and against the schematic; record current diffs as `todo`. Test: the table runs; diffs are listed in the batch file. This is the measuring stick.
- **2.2 Selection unification.** Schematic `selection` already is `defineSelection`; remove the remaining hand-written selection mutations in app.js (toggle, union, prune) in favour of the core operations. Test: parity rows click, shift-click, box, shift-box, prune after Undo; schematic 561+ pass.
- **2.3 Clipboard unification.** Move `clipboard`/`pasteCount` to the core's `{offset, n}` path with the schematic's `D.copyFragment/pasteFragment` as `config.copy/paste`. Cut (Ctrl+X) arrives in the schematic as a side effect (it exists in Block, not schematic: check whether the schematic has cut; if not it is a new key, string unapproved). Test: parity rows copy, cut, paste offset sequence, one Undo step.
- **2.4 Pointer and hit unification.** The `svg` pointerdown/move/up goes through `createDrags` handlers (move, wire end, run, resize registered as tool kinds; pan and box built in); `hit.js` becomes a `hit` provider for the core's ranked `hit`. Largest step: split in two commits (read-only hover and click first, then drags). Test: parity rows drag-move, hover cursors, hit rank, Escape, undo count; all schematic tests and `quarto run tools/figure-editor/test/run.js`.
- **2.5 Camera and keys.** Wheel, space-pan, zoom keys, fit and the `data-pan`/`data-hit` cursors read from the core; delete schematic duplicates. Test: parity rows wheel anchor, zoom keys, fit; scenario run by Blake or the render check (shellsmoke, wbrail).
- **2.6 Embed helper.** `isDisconnected(options)` in `shared/src/embed.js`; `createShell` option `embed`; cuts Tools menu, links, handoff. Test: shared unit tests for the helper and shell; Block, Interface, FSM and schematic embed mounts pass the no-links assertion.
- **2.7 Embed test for every Tier A tool.** Add the shared "mount with embedded:true" test over schematic, Block, Interface, FSM, Timing (Timing via its own mount); fix gaps in our tools. Test: the new test.
- **2.8 Shell `viewport: "custom"` and Tier B chrome.** Shell option for no camera or zoom cell; toolbar groups Undo/Redo/Export/Keys; one results/inputs pane definition; a Tier B demo config in `tools/shared/test/`. Test: shell DOM test, parity row data-fit.
- **2.9 Timing on the shell.** Replace `shell.js` pageShell/dockShell with `createShell` (Diagram/Source tabs as toolbar group, look controls as a pane); keep `app.js` logic. Timing owns its canvas, so it stays Tier A with its own drawing (no core camera). Test: timing suite, figure-editor suite, existing scenarios (Blake or render check).
- **2.10 ER and Requirements on the shell [ours].** Tier B. Test: requirements suite; export button routes through the shared Export window; embed assertion.
- **2.11 Logic tools on the shell [other card, builder-logic]:** truth table, K-map, solver, analyzer, number systems, one sub-step each (2.11a to 2.11e). Each: Tier B chrome, `panes` exposed, embed assertion. Steward dispatches; our part is the Tier B kit (2.8) and a doc card.
- **2.12 Slides and Doc Generator [other cards, builder-slides, doc-generator owner]:** toolbar, Export window, status only. Marp preview untouched.
- **2.13 Simulator pane dock contract [other card, builder-sim]:** expose `panes`, take the host's flyout; embed assertion; no standalone shell.
- **2.14 Workbench takes the panes.** Host lists the active module's panes in its rail for every Tier B and Timing module; one Export menu and one Keys panel. New tabs for Truth table, K-map, Solver, Number systems, ER per domain (EMB1 domain table). Test: figure-editor `domains.js` tests, scenario wbdomain (Blake or render check).

Order: 2.1 to 2.5 (R3, strictly in order), then 2.6 to 2.7 (embed), 2.8 (kit), then 2.9, 2.10 (ours, parallel), then 2.11 to 2.13 (other cards, parallel), 2.14 last.

## 6. Parity tests for R3 (2.1 to 2.5)

One shared test file, one spec, two subjects: the core test tool (`tools/shared/test/editor-config.js`) and the schematic mounted headless with the DOM stand-in (`tools/shared/test/shell-dom.js` plus a stub pack). Each row is `(name, script of pointer/key events, expected selection, expected doc diff, expected undo count)`. Same script runs on both; equal results required. Known intentional differences (wires and junctions, pin hits) are listed as `differs` with a reason, not skipped silently. Lines of app.js removed is a sanity metric (goal: below 3000), not a test.

## 7. Risks

- R1 **Schematic regression** in 2.2 to 2.5. app.js is 3598 lines and the pointer code is interleaved with wire routing. Mitigation: parity table first (2.1), one commit per concern, no behaviour change allowed without a row; browser scenarios (wbrail, shellsmoke, menus, exportwin, projectZip, wbcontainer) rerun by the render check, not by us (no screenshots).
- R2 **Scenarios unrun.** Many SHELL1 scenarios are written and never run (bdroute, ifviews, fsmsymbols, bdexport, wbdomain). Stacking SHELL2 on unrun UI hides regressions. Mitigation: run them before 2.4 (D3).
- R3 **Card overlap.** Tier B steps touch `tools/logic/*`, Slides, Simulator, Doc Generator: other builders' paths. Mitigation: our diff stays in the shell and the Tier B kit; per-tool mounts go to their builders through the Steward.
- R4 **Over-forcing.** A drawing-editor shell on a form tool looks wrong. Mitigation: three tiers; Tier B takes chrome only; ux-designer pass (D4) before 2.10.
- R5 **Timing owns its canvas** (TM4, E3 WYSIWYG). Moving its chrome (2.9) must not touch editing. Mitigation: only `shell.js` changes; `app.js` logic untouched; timing suite.
- R6 **"Interfaces disconnected" is ambiguous** (D1). Wrong reading wastes 2.6/2.7.
- R7 **Embed regressions from cutting links** break existing embed pages (EMB1). Mitigation: the shared embed test (2.7); EMB1.11 Canvas test (Blake) after SHELL2.
- R8 **CSS split** (`.fe-*` chrome in schematic-editor/editor.css vs editor-shell.css) is deferred by Blake to "the next big sweeping job on the schematic editor". 2.4 and 2.5 are that job. Do it in 2.5 or skip again (D5).
- R9 **Strings.** New on-screen text (Tier B pane titles, "Export" on tools without one) is unapproved; listed per step.

## 8. Decisions for Blake (recommended default first)

- D1 **"Interfaces disconnected"** means tool-to-tool links and hand-offs off in an embed (not the Interface Definition tool). Default: yes.
- D2 **Scope of "every tool".** Tier A full core, Tier B chrome only, Tier C panes. Default: yes; logic tools, Slides, Doc Generator, Simulator get chrome in 2.11 to 2.13 by their builders.
- D3 **Run the unrun scenarios first** (render check) before 2.4. Default: yes.
- D4 **ux-designer pass** on Tier B layout before 2.10 and 2.11. Default: yes (one spec, like the SHELL1 one).
- D5 **CSS split** (`.fe-*` into editor-shell.css) inside 2.5. Default: yes, it is the "next big sweeping job on the schematic".
- D6 **Schematic gets Ctrl+X cut** if it has none (parity with Block). Default: yes.
- D7 **Timing on `createShell`** (2.9) or leave its TM4 shell. Default: move chrome only.
- D8 **Stop point.** Plan assumes 2.1 to 2.8 is one release, 2.9 to 2.14 follow per tool. Default: yes; Blake may stop after 2.5 (R3 only).
- D9 **Branch rule.** R3 steps do not merge until schematic, figure-editor and shared suites and the scenarios pass. Default: yes.
