# Gameplan, 2026-12-11

**Where we are:** `main` pushed (WBFX1, WBFX2, CODE1, WAVE1, WAVE1B, FONT2, WAVE2, WAVE2B merged). No agents running. Render check RC6 clean (35 pages, 16 suites) on a state before WAVE2. Surfer dropped; the simulator has its own waveform viewer and Send to Timing.

**Next:**
1. Drop the okabe-ito fonts include from site pages in `_quarto.yml` (all 35 pages still call Google Fonts); self-host STIX Two Text and Fira Mono for figures (FONT3).
2. Browser run (about 10 min, Blake's OK for screenshots) for tab bar, rail, code entry, waveform viewer. Confirm Plex Latin1 are IBM prebuilt; Scribe logs font gap in DECISIONS.md.
3. SHELL2 plan (shell on every tool, dock and embed), WB3 plan (digital, analog, system workbenches), TM5 (legacy timing edit options). FSM2.8 onward, DG2.3 after DG1 review.

**Later:** step durations in the trace (waveforms draw one width per step); per-class doc outlines; TikZ site-wide; split `.fe-*` chrome into editor-shell.css.

**Known issues:** browser scenarios not run for WBFX1/2, CODE1, WAVE1/2; `saves` scenario fails (storage blocked); `sv.test.mjs` fails 6 (yosys missing); startup task 8 (trim dispatch skill) open; stale rows E1, F22.1c, F22.4, T-fix, HF1-3.
