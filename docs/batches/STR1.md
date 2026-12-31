# STR1: strings documents and /updatestrings

Status: queued (not dispatched).

## Request (Blake, 2026-12-13)
- Nicely formatted Markdown documents of the strings used in each module. Blake edits these; they replace string approvals.
- Builders put in the strings they think best on initial build.
- A new skill, `/updatestrings`, applies Blake's edits to the code.
- A script reports what changed in the documents since it last read them, so the documents need not be read in full.

## Work
1. One Markdown document per module (location to decide in the plan, e.g. `docs/strings/<module>.md`), each string with a stable key.
2. Gather strings that are not yet in a `strings.js` (only number-systems, requirements and doc-generator have one).
3. Script: diff each document against the last-read state (a stored commit SHA or hashes), print changed keys with old and new text, and record the new state only after the changes are applied.
4. Skill `/updatestrings`: run the script, apply the changes in code, run the affected tests.
5. A test that documents and code agree, so new strings cannot be left out.
6. Retire the string-approval step: role cards, `docs/STRINGS_TO_APPROVE.md`, batch templates.

## Results
Step 1 built on str1-1: scripts/strings.js, strings/ (empty manifest), scripts/test/strings.test.js, CI step. Onboarding (steps 3+): add the module to strings/manifest.json, run --write. See scripts/README.strings.md.

Step 4 built on str1-4: doc-generator and requirements onboarded. Left in code: preset outline text (manifest allow list), Requirements opener sentences, generated LaTeX/Markdown text.

Step 3 built on str1-3: number-systems onboarded. Shared messages shown on its page (positional, rounding, fixed point, IEEE 754) wait for step 7.

Step 10 built on str10: Timing Diagram strings in tools/timing/strings.md, text unchanged; ux2t3 test now expects STR.label. Left in code: parse and thrown errors, key names, exported text, tool meta name.

Steps 13, 14 built on str13, text unchanged; no new strings. Left in code: slidedeck.js (import-purity test), thrown errors, pin labels, key names, frame names, tool meta names, a few words inside long templates (svpanel, props), shared/src logic, icons, slide-layout (allow list). tm7b and output-names tests now expect string keys. Schematic 676, shared 613, strings pass. Workbench css-split test fails on main too.
Toys last two built on strtoys3: Conway and Aftercurrent strings in assets/js/toys/{conway,aftercurrent}/, text unchanged; scripts not moved, so the literal check does not scan the Conway inline script or aftercurrent*.js.

## Decisions (Blake, 2026-12-13)
- Plan: proposals/str1-strings-plan.md (16 steps), merged.
- Documents in top-level `strings/`.
- All 16 steps now (not just 1-4).
- `/updatestrings` may edit any strings.js, whoever owns the module.
- Scope: tools and toys (toys add about one step, owner builder-toys). Engine error messages left out (default).
- Decision (Blake, 2026-12-13): onboarding builders may edit strings/ (manifest, --write). Step 1 merged.
- Decision (Blake, 2026-12-13): preset outline titles and hints in Doc Generator also become editable strings (follow-up step).

- Decision (Blake, 2026-12-13): strings documents move next to their modules (tools/<module>/strings.md) so builders stay inside their role paths; the role-path guard is unchanged.

Step 9 built on str1e 9d76df6a: FSM editor strings in tools/fsm-editor/strings.md, text unchanged; ux2f test now expects field(UI.name. Left in code: exported worked-step/table headings (allow list), thrown error and analysis flag messages, tool meta name. Steps 10 and 11 not started.

Steps 11, 12 built on str11 (ae3acdd7, c3fa6dd6), text unchanged. Left in code: project-name prompt, ids, data attributes, LaTeX, thrown errors; other schematic src files literals are in the strings.json allow list (step 13). Script-extracted, so some slot names in strings.md are odd (e.g. {e6}) and some keys hold data-like text.
Steps 6 and 7 built on str1l: analyzer and shared logic (`tools/shared/src/logic/strings.md`) onboarded. Left in code: engine errors, generated Markdown/LaTeX/CSV/Verilog text (two literals on the shared allow list).

Step 15 (simulator) built on str15, text unchanged: tools/simulator/strings.md. Left in code: thrown errors, bug report and LaTeX/copy export text, waveform default title, symbol buttons, index.qmd, tool meta name; three literals in the strings.json allow list. New slot templates via fill() in src/strings.js.
Toys step built on strtoys2: Still Point, Playbench, Resonance Studio, History, Orbit Loom strings in assets/js/toys/<toy>/, text unchanged; scripts moved there. Left: Conway (inline script), Aftercurrent (assets/js/aftercurrent*.js), static labels in toy qmd markup, thrown noise-color error, Orbit equation notation.

STR1 key rename (branch strkeys, bd23a0dd, 9a207356): readable key and slot names in schematic and shared strings.md; on-screen text unchanged. Unit suites and strings test pass. Browser checks: 17 failures (fx1 4, timingCanvas 12, timingRenameUndo 1), same counts on a66aaa20. Decision for Blake: fix those 17 as a new batch?
