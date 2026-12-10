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
