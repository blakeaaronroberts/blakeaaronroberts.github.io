# Gameplan, 2026-12-13

**Where we are:** `main` pushed. No agents running. SHELL1.5-1.12, FSM2.8-2.14, ER6, WB3, TM5 and T2.3 merged; SHELL2 planned. The failing browser scenarios were fixed, but the whole file has not been re-run since.

**Next:**
1. Decide SHELL2.1-2.5 (changes how the schematic handles pointer, selection, clipboard); SHELL2.6+ waits on it.
2. Full browser-scenario rerun.
3. Review E1 (CSS restyle, not on main) and E2.3 (branch e2-3).

**Later:** FSM2.13 (mixed and registered outputs, needs repin); DG2.3 after DG1 review; L2 converters; F4 (needs circuit-model packs); spread command for overlapping FSM states; `sv` hand-off format; split `.fe-*` CSS.

**Known issues:** SV with non-D flip-flops is refused when handed to the FSM Editor without an FSM tab; timing Export steps is not in the Workbench dock.
