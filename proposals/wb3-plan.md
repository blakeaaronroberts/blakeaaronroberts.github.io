# WB3: three domain workbenches (plan, no code)

Author: builder-editor, 2026-12-11. Branch `wb3`. Status: plan for review. Sources: Blake's request 2026-12-11, `docs/batches/EMB1.md` (settled domains), `tools/figure-editor/src/{domains,tabs,index}.js`, `skills/workbench/{host,layout}`, `proposals/shell1-plan.md` (SHELL1.11).

## 1. Request

Three workbenches in the Workbench: digital, analog, system. Placeholders where tools do not exist. A circuits/systems switch. A digital/analog sub-selector. No Block tab in digital. Folds the EMB1 domains.

## 2. Current structure (read from code)

- Page `tools/workbench/index.qmd` loads each tool's CSS and calls `mount(element, { pack, open, view, domain, mode })` in `tools/figure-editor/src/index.js`.
- `SECTIONS` in `tabs.js` is the one tab list: figure, timing, sim, function, machine, sv, blocks, slide. Every panel stays in the stack; tabs and parts filter.
- `domains.js` (pure, Deno-tested) holds `DOMAINS`:
  - digital: figure, timing, sim, function, machine, sv, slide; modes combinational and sequential (machine only in Sequential; Sequential puts it second).
  - analog: no tabs, `stub: true`; `mount` shows `STUB_TEXT` instead of the editor.
  - system: blocks, slide.
  - no domain (bare URL): every tab, including Blocks. This is where "Block tab in digital" comes from today.
- `resolve`, `tabsFor`, `clampView`, `partsToDrop`, `storageFor` (`embed/figure-editor/<domain>/` in embeds, `figure-editor/` otherwise), `loadMode`/`saveMode`, `embedSnippet`.
- Host adds the mode selector (`.fe-modes`) and "Get embed code" at `.fe-tabs-end`. `?view=` is clamped to the domain's tabs.
- Gap: a non-embedded domain page shares `figure-editor/` storage with the bare Workbench; only embeds are isolated.
- SHELL1.11 (queued after SHELL1.9b/10) will: add Interface and FSM modules to `domains.js` and the host, share one diagram document between Block and Interface, add `fsm.json` to the project ZIP and Open project, key storage per domain, extend scenario `wbdomain`.

## 3. Sequencing

WB3 starts only after SHELL1.11 merges. Reasons: both edit `domains.js`, `index.js`, `projectfiles.js`, and `wbdomain`; SHELL1.11 fixes the tab keys (assumed `fsm`, `interface`; confirm). WB3 does not touch `tools/fsm-editor`, so the concurrent FSM work is not a conflict; it only needs the FSM module's tab key. SHELL2 (dock any tool, embed with interfaces disconnected) is not required. WB3 builds the tab registry SHELL2 can reuse; a placeholder panel is a plain shell panel. If SHELL2 lands first, the placeholder mounts through its dock API instead (WB3.2 re-checked).

## 4. Tab sets

Real tab = mounts a tool. Placeholder = panel with a one-line sentence, no tool.

| Workbench | Mode | Tabs in order |
|---|---|---|
| Digital | Combinational | Schematic Editor, Timing Diagram, Simulator, Function, SystemVerilog, Slide |
| Digital | Sequential | Schematic Editor, State machine (FSM module after SHELL1.11), Timing Diagram, Simulator, Function, SystemVerilog, Slide |
| Analog | none | Schematic Editor, SPICE (placeholder), Waveforms (placeholder), Slide |
| System | none | Requirements (ER; real if SHELL1.11 or ER mounts it, else placeholder), Block Diagram, Interface Definition, Document (placeholder), Slide |

Digital never lists Blocks or Interface (already true under `?domain=digital`; WB3 makes it true of the default page). Block Diagram stays in System only.

## 5. Placeholder design

- Data, not code: `PLACEHOLDERS` in `domains.js`: `{ key, name, text }`. A tab entry gets `kind: "real" | "placeholder"`.
- Drawn: a normal tab (same bar, same keys, same split behaviour); its panel shows the tool's name and one sentence, e.g. "SPICE simulation is not built yet." Square corners, hairline, role colours only; no icon art, no dates, no "coming soon" marketing.
- Not disabled: reachable, so the layout is stable and a student sees what will exist. No editor mounts; no storage written.
- A placeholder never appears in Export menu parts, in project ZIPs, or in `?view=` clamping beyond being a valid tab.
- When a tool ships, its entry flips to `real` in one place; test fails if a `real` key has no mount.
- Reuses STUB_TEXT's job; `isStub`/`STUB_TEXT` retire (Analog is no longer a stub page).

## 6. State and URL

- `?domain=digital|analog|system` and `?mode=comb|seq` keep their meaning. `?view=` clamps as now.
- New: the Circuits/Systems switch only sets `domain` (Circuits -> the last circuit domain, default digital; Systems -> system). The sub-selector sets digital or analog. No new parameter.
- Remembered domain: `figure-editor/domain` (non-embed only). A bare URL opens the remembered domain, default digital. Old bare-URL links with `?view=blocks` or `interface` map to system; other `?view=` values map to digital.
- Per-domain storage in non-embed too: `figure-editor/<domain>/` (digital keeps the existing `figure-editor/` key for backward compatibility; one-time read of old keys, no deletion). Mode stays under its domain.
- Switching domain remounts (parts differ) through `history.replaceState`, saving the current state first. Unsaved work is never lost: storage is written before remount.
- Embeds: unchanged (`embed/figure-editor/<domain>/`); analog and system get working snippets; titles from `DOMAINS[..].name`.
- Open project / project ZIP: the file's contents choose the domain (diagram or requirements data -> system; circuit -> digital; unsure -> current). A project is written with the domain's own parts only.

## 7. Steps (each small, testable; all after SHELL1.11)

WB3.0 Confirm SHELL1.11's tab keys and storage layout; write down in this plan's header. No code. Test: none.

WB3.1 Tab registry. `domains.js` tab list gets `{ key, kind }`; `tabsFor` output unchanged. Tests: golden tab lists for every domain and mode (digital comb/seq, analog, system, no domain); `domains.test.js` and `modes.test.js` pass unchanged.

WB3.2 Placeholder panel. Pure `placeholderFor(key)` and a small panel in the host; mounts nothing else, destroys cleanly. Tests: `domains.test.js` (every placeholder has name and text), `destroy.test.js` (no leaked listeners), `strings-sync.test.js`. Scenario `wbplaceholder` (DOM text only).

WB3.3 Analog workbench. Replace the stub with the tab set in section 4; drop `isStub`/`STUB_TEXT` use in `mount`. Tests: `domains.test.js` (analog resolves, tabs, clampView), `modes.test.js` (no mode selector for analog), `partsToDrop` (analog drops sim, func, machine, sv). Scenario `wbdomain` extended.

WB3.4 System tab set. Requirements, Block Diagram, Interface Definition, Document, Slide, using SHELL1.11's modules; placeholders for any tool not mounted. Tests: `domains.test.js`, shared diagram document still shared (SHELL1.11's test re-run). Scenario `wbdomain`: System shows Block and Interface.

WB3.5 Digital hides System tools on every route. Bare URL maps per section 6; `?view=blocks` redirect. Tests: `fromSearch`/`clampView` cases (bare, `?view=blocks`, `?domain=digital&view=blocks`). Scenario `wbdomain`: Digital has no Block tab.

WB3.6 Remembered domain and per-domain storage. `domainKey`, `loadDomain`, `saveDomain`; `storageFor` for non-embed. Tests: storage-blocked case mounts (SAVES1 rule), old key read, no key deleted, round-trip. Scenario: switch domain twice and return; the circuit is the one left.

WB3.7 Switch and sub-selector UI. Circuits/Systems segmented control and Digital/Analog selector in `.fe-tabs-end` beside the mode selector; keyboard: arrows, roving focus like the tab bar; selector hidden in an embed that fixes its domain. Tests: pure `switchOptions(domain)` (which options, which selected); `tabs.test.js`-style roving test. Scenario `wbswitch` (text, ARIA, `data-fit` at narrow: collapses into one select). Look: ux-designer spec first (square corners, hairlines).

WB3.8 Project ZIP and Open project per domain. `projectfiles.js`/`projectimport.js` choose domain from contents; each domain exports its own parts. Tests: `projectfiles.test.js`, `projectimport.test.js` (older ZIPs, mixed ZIP, empty ZIP). Scenario `projectZip` extended.

WB3.9 Embed code for analog and system; `embedSnippet` titles; `?theme=` passes through. Tests: `domains.test.js` snippets. Canvas iframe test stays EMB1.11 (Blake's).

WB3.10 Docs and cleanup: update `skills/workbench/host` card and `tools/workbench` README stub (Scribe owns the rest); remove dead stub code; run all suites and all `wb*` scenarios once.

Order: 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10. Steps 3 and 4 may run in parallel after 2 only if SHELL1.11 is done.

## 8. Checks

`quarto run tools/figure-editor/test/run.js`, `tools/shared/test/run.js`, `tools/schematic-editor/test/run.js`; scenarios `wbdomain`, `wbplaceholder`, `wbswitch`, `projectZip`, `wbsplit`, `wbrail` via `tools/figure-editor/test/browser/check.js`. Privacy scan before any push. No screenshots (CLAUDE.md); layout checked by DOM and `data-fit`.

## 9. Risks

- R1 Merge conflict on `domains.js`/`index.js` with SHELL1.11 and SHELL2. Mitigation: start after SHELL1.11; WB3.1 is a no-behaviour refactor to rebase on.
- R2 Tab key names change in SHELL1.11 or SHELL2. Mitigation: WB3.0; keys live in one registry.
- R3 Remount on domain switch loses transient state (undo history, camera). Mitigation: save before remount; say so in Messages; undo history not kept across domains (decision D5).
- R4 Per-domain storage orphans work saved under the old shared key. Mitigation: digital keeps the old key; no deletion.
- R5 Placeholders look like broken tabs. Mitigation: plain sentence, ux-designer pass, no disabled styling.
- R6 Analog Schematic uses the digital symbol pack; analog symbols (R, C, L, V, MOSFET) may be missing. Mitigation: D3; check the pack before WB3.3.
- R7 New on-screen strings are unapproved until Blake approves; each is listed in the Status cell.

## 10. Decisions for Blake (recommended default first)

D1 Analog tabs: Schematic real, SPICE and Waveforms placeholders. Default yes. Alternative: all placeholder until SPICE ships.
D2 Placeholder tabs reachable (not disabled). Default reachable.
D3 Analog Schematic with the current symbol pack until analog symbols exist. Default yes, noted in the placeholder text.
D4 Bare Workbench URL opens the remembered domain, default digital; the all-tabs Workbench goes away. Default yes. Alternative: keep an "All" view.
D5 Digital and Analog keep separate circuits (storage per domain). Default separate. Alternative: share one circuit file across both circuit domains.
D6 System tab set: Requirements, Block Diagram, Interface Definition, Document, Slide; Requirements and Document placeholders unless a tool is mountable. Default as listed.
D7 Switch shape: Circuits/Systems segmented control plus Digital/Analog selector in the tab bar end, one select under 600 px. Default yes; ux-designer specs it first.
D8 Start WB3 only after SHELL1.11 (and not wait for SHELL2). Default yes.

Strings (unapproved, append as built): Circuits, Systems, Digital, Analog, Digital Workbench, Analog Workbench, System Workbench (existing names), SPICE, Waveforms, Document, "SPICE simulation is not built yet.", "Waveform viewing comes with SPICE.", "Document tools are not built yet."
