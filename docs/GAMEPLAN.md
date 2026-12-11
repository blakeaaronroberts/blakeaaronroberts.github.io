# Gameplan, 2026-12-11

**Where we are:** `main` pushed (0dc402a). Merged this session: SP2 (Slides draws `show: slide` via `slidePart`), SP3 (schematic deck export writes `show: slide` for custom layouts). Three render checks clean (34 pages, SRI, privacy, unit suites, Slides browser check). Blake approved the DG1 and ER strings and word list, kept the "TABLE I" caption and the red TODO marker on. Standing: Haiku high-effort render checks need no ask; every approval and dispatch is a prompt with file links.

**Next:**
1. Blake looks at the Doc Generator (render check). One default outline serves all documents (Blake, 2026-12-11); no per-class outlines owed.
2. Fix `tools/figure-editor/test/figures.test.js:36` (slide fixture uses the wrong annotation key; real key is `figure-editor`) and add a real-key test.
3. FSM2 plan (extend fsm-editor: tables, equations, encodings, FF types, circuit/SV/timing, worked steps); Blake: not urgent.
4. SHELL1 plan (shared editor shell and symbols; Block, Interface, FSM restyle and Workbench modules); should precede the FSM2 build.
5. ER6 plan (streamline ER tool); replaces ER5 as the next ER work.
6. ER5 link to Block Diagram; Doc Generator ER autofill needs the Requirements tool to expose persisted state.

**Later:** DG2 outline editing and custom outlines, TikZ site-wide, startup task 8 (trim dispatch "do not" lists), BD1 architecture report, `circuitToFsm`, N1.2, Simulator in shared TOOLS, EMB1.11 Canvas test (Blake, after SHELL1), domain workbench split with Digital Comb/Seq mode and System workbench modules (EMB1 decisions), reconcile stale handoff rows (E1, E2, E3, SCH2, EC1, EMB1, F-series).

**Known issues:** `saves` browser scenario fails (storage blocked, pre-existing). Shared Export menu shows SVG/PNG items the requirements tool cannot produce. Leftover worktrees (ex1a, ex1b, dg1, if3, sp1, e23, site-render) idle.
