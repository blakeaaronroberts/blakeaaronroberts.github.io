# Dispatch log

One line per agent launched by the Steward: date | role | task type | batch | model/effort | outcome.
Used by the dispatch skill to spot recurring work (`.claude/skills/dispatch/SKILL.md`).

2026-12-04 | builder-editor | shared output actions + editor exports | EX1A | sonnet/medium | running
2026-12-04 | builder-logic | all-format serializers + logic outputs | EX1B | sonnet/medium | running

2026-12-02 | deck | draft deck from stated facts | D1 | sonnet/default | merged
2026-12-02 | builder (generic) | tool page build from a spike | M1 | sonnet/default | merged
2026-12-02 | builder (generic) | plan memo | SIM1 plan | sonnet/default | merged
2026-12-02 | builder (generic) | feature build on pane | SIM1.1-1.2 | sonnet/default | merged
2026-12-02 | builder (generic) | model additions in circuit-model | CM1 | sonnet/default | merged and tagged v0.16.0
2026-12-02 | builder (generic) | editor fixes | SE1-SE3 | sonnet/default | merged
2026-12-02 | builder (generic) | re-pin and examples | SIM1.3 | sonnet/default | merged
2026-12-02 | builder (generic) | remove an asset everywhere | P1 | sonnet/default | merged
2026-12-02 | builder (generic) | model additions in circuit-model | CM2 | sonnet/default | merged and tagged v0.17.0
2026-12-02 | builder (generic) | feature build on pane | SIM1.4 | sonnet/default | merged
2026-12-02 | ux-designer | design plan | E2 | opus/default | running
2026-12-02 | builder-model | model additions in circuit-model | CM3 | opus/default | merged and tagged v0.18.0
2026-12-02 | builder-sim | re-pin to v0.18.0, word and stateful examples | SIM1.5 | sonnet/medium | merged
2026-12-02 | ux-designer | WYSIWYG design plan (see below) | E3 | opus/high | merged
2026-12-02 | builder-editor | SystemVerilog editor IDE look | SV2 | sonnet/medium | merged
2026-12-03 | ux-designer | WYSIWYG timing diagram design plan | E3 | opus/high | merged
2026-12-03 | builder-editor | model and hit-testing for timing diagram | E3.1 | opus/high | merged
2026-12-03 | builder-editor | error line marks in SV view | SV3 | sonnet/medium | merged
2026-12-03 | builder-editor | canvas overlay for timing diagram | E3.2 | opus/high | merged
2026-12-03 | builder-editor | bracket matching in SV view | SV4 | sonnet/medium | running (branch sv4)
2026-12-03 | scribe | slim the handoff only (no other docs) | HF4 | sonnet/low | merged
2026-12-03 | builder-editor | wires under elements (FX1b); Elements scroll (FX1) not reproduced, Blake says it stopped | FX1 | sonnet/medium | FX1b merged, FX1 closed
2026-12-03 | builder-editor | auto-close brackets in SV view | SV5 | sonnet/medium | merged
2026-12-03 | builder-logic | solver steps under K-map and Analyzer | B1 | sonnet/medium | merged
2026-12-03 | ux-designer | number systems worked-steps plan | N1 | opus/high | merged
2026-12-03 | ux-designer | Marp integration design plan | M2 | opus/high | merged
2026-12-03 | builder-logic | number systems positional steps model | N1.1 | sonnet/medium | merged
2026-12-03 | builder-editor | in-place text and signals in timing canvas | E3.3 | opus/high | merged
2026-12-03 | ux-designer | WB1 with FSM generator plan | WB1 | opus/high | merged
2026-12-03 | builder-logic | Analyzer spelling and sequential gating | WB1.1 | sonnet/medium | merged
2026-12-03 | ux-designer | Workbench tabs and side pane plan | WB2 | opus/high | merged
2026-12-03 | builder-site | design tokens (roles, plate, ui metrics) | E2.1 | sonnet/medium | merged
2026-12-03 | builder-editor | wires click regression, lane rename to net label | FX2 | sonnet/medium | merged
2026-12-03 | builder-editor | components sheet, icons, specimen page | E2.2 | sonnet/medium | merged
2026-12-03 | builder-site | page frames and navbar offset | E2.3 | sonnet/medium | merged
2026-12-03 | builder-editor | browser-test baseline fixes | FX4 | sonnet/medium | running (branch fx4)
2026-12-03 | builder-editor | Function section crash, generate circuit from function | INT1 | opus/high | merged
2026-12-03 | builder-logic | manual truth table entry, integration matrix and fixes | INT2 | opus/high | merged
2026-12-03 | builder-editor | timing truth grid joins the one table | INT3 | sonnet/medium | running (branch int3)
2026-12-03 | builder-site | Open in Workbench on standalone tools | INT4 | sonnet/medium | running (branch int4)
2026-12-03 | builder-logic | Algebra as a source | INT5 | sonnet/medium | running (branch int5)
2026-12-03 | builder-editor | wiring bugs (drag, junctions, highlight) | WIRE1 | opus/high | running (branch wire1) BUG
2026-12-03 | builder-logic | AND-OR generated as logic array, wide gates | ARR1 | opus/high | running (branch arr1) BUG
2026-12-03 | builder-editor | buffer symbol derived on the fly | BUF1 | sonnet/medium | running (branch buf1)
2026-12-03 | builder-model | buffer element in circuit-model | CM4 | opus/medium | running (branch cm4-buffer)
2026-12-03 REPIN19 builder-sim sonnet/medium: re-pin model-v0.19.0 (buffer), running
2026-12-03 CM5 builder-model opus/medium: circuitToFsm, running
2026-12-03 WB21 builder-editor opus/high: Workbench tab bar, running
2026-12-04 WB21 builder-editor sonnet/medium: Workbench tab bar (WB2.1), running
2026-12-04 N1.2 builder-logic sonnet/medium: number-systems frame, running (branch n1-2)
2026-12-04 M2.1 builder-slides sonnet/medium: Marp figure block, running (branch m2-1)
2026-12-04 WB1.2 builder-logic sonnet/medium: Analyzer FSM text views, pin v0.20.0, running (branch wb1-2)
2026-12-04 WB1.3 builder-logic sonnet/medium: FSM diagram view, running (branch wb1-3)
2026-12-04 N1.3 builder-logic sonnet/medium: number systems steps, running (branch n1-3)
2026-12-04 N1.4 builder-logic sonnet/medium: number systems steps, running (branch n1-4)
2026-12-04 N1.5 builder-logic sonnet/medium: number systems, running (branch n1-5)
2026-12-04 WB1.4 builder-editor sonnet/medium: Workbench State machine tab, running (branch wb1-4)
2026-12-04 N1.6 builder-logic sonnet/medium: fixed and floating point steps, running (branch n1-6)
2026-12-04 FX3 builder-editor sonnet/medium: one Undo for lane rename and net label, running (branch fx3)
2026-12-04 | builder-editor | M2.2 figures.js + Workbench wavedrom | sonnet/medium
2026-12-04 | ux-designer | PX1 plan: project import and export window | sonnet/medium
2026-12-04 | builder-editor | PX1.1 project.js + zip-read.js | sonnet/medium
2026-12-04 | builder-editor | PX1.2 downloadProject writes project | sonnet/medium
2026-12-04 | builder-slides | M2.3 figure block, WaveDrom attach, Figures list | sonnet/medium
2026-12-04 | builder-slides | M2.4 layout directive, regions | sonnet/medium
2026-12-04 | builder-editor | PX1.3 project import | sonnet/medium
2026-12-04 | builder-slides | M2.5 insert figure, layout picker, sample deck | sonnet/medium
2026-12-04 | builder-slides | M2.6 deck folder and ZIP, Edit drawer | sonnet/medium
2026-12-04 | builder-slides | PX1.5 Open/Save deck via project reader | sonnet/medium
2026-12-04 | builder-slides | SEC1 slides findings from PX1.6 | sonnet/medium
2026-12-04 | builder-editor | PX1.4 Export window | sonnet/medium
2026-12-04 | builder-logic | SEC2 shared reader findings 4,5 | sonnet/medium
2026-12-04 | builder-slides | SEC3 Open deck passes File to reader | sonnet/medium
2026-12-04 | builder-editor | M2.7 Workbench Export slides (Markdown) | sonnet/medium
2026-12-04 | scribe | CARDS0 pilot cards + PX1.6 docs | sonnet/medium
2026-12-04 | builder-site | CARDS1 cards-check and cards-matrix scripts | sonnet/medium
2026-12-04 | scribe | CARDS2 cards for all modules | sonnet/medium
2026-12-04 | builder-site | CARDS3 cards-check requires a card per tool | sonnet/low
2026-12-04 | builder-editor | WB2.2 divider and Split menu | sonnet/medium
2026-12-04 | scribe | CARDS4 redirect stubs for docs/vision and docs/skills | sonnet/low
2026-12-04 | builder-editor | WB2.2 resume | sonnet/medium
2026-12-04 | scribe | CARDS4 resume | sonnet/low
2026-12-04 | builder-editor | NB1 editor small tasks (notes inbox) | sonnet/medium
2026-12-04 | builder-editor | E3.4 timing keys and precision | sonnet/medium
2026-12-04 | builder-editor | WB2.3 rail and flyout | sonnet/medium
2026-12-04 | builder-editor | E3.5 timing touch, sticky names | sonnet/medium
2026-12-04 | builder-editor | WB2.4 toolbar per tab, container queries | sonnet/medium
2026-12-04 | builder-editor | E3.6 timing final step | sonnet/medium
2026-12-04 | builder-logic | E2.4 logic tools on shared design language | sonnet/medium
2026-12-04 | builder-editor | WB2.4 Workbench toolbar per tab, rail, refit | sonnet/medium
2026-12-05 | builder-logic | K-map LaTeX export hotfix (blank, filled, circled, answer) | sonnet/default
2026-12-07 | builder-editor | TM1 timing size controls, tick grid, X/Z transitions | sonnet/medium
2026-12-07 | builder-editor | EX1 reconcile ex1a + ex1b onto main | sonnet/medium
2026-12-07 | builder-logic | EX1 fix lossy logic exports on ex1a | sonnet/medium
2026-12-08 | builder-editor | TM2 timing controls cleanup, tick labels over grid lines | sonnet/medium
2026-12-08 | builder-editor | TM3 half/quarter cycle changes, WaveDrom compatible | sonnet/medium
2026-12-09 | builder-editor | BUG1 timing light/dark, sidebar sticking, shared step count | sonnet/low
2026-12-09 | builder-editor | TM3 half/quarter cycles | sonnet/low
2026-12-09 | builder-sim | EX1C simulator Copy/Export | sonnet/low
2026-12-09 | builder-slides | EX1D Slides Copy/Export | sonnet/low
2026-12-09 | builder-editor | TM4 merge Timing Edit and Diagram, truth table into Function | sonnet/low
2026-12-09 | builder-editor | NB2 project name in shell title | sonnet/low
2026-12-09 | builder-site | FN1 Function tab truth table | sonnet/low
2026-12-09 | builder-site | FN2 headless scenario fixes, sri message | sonnet/low
2026-12-09 | builder-editor | BD1 Block Diagram model and page | sonnet/medium
2026-12-09 | builder-editor | BD2 Block Diagram Workbench tab, edge labels | sonnet/medium
2026-12-09 | builder-site | FN3 triage 59 headless failures | sonnet/medium
2026-12-09 | builder-editor | E2.5 shared editor design language (CSS) | sonnet/medium
2026-12-09 | builder-editor | NB3 titles, tick 24, export names | sonnet/medium
2026-12-09 | builder-editor | E2.6 ink leftovers | sonnet/low
2026-12-09 | ux-designer | IC1 icons, three rounds | sonnet/medium
2026-12-09 | builder-site | EM1 embeds pre-render error | sonnet/low
2026-12-09 | builder-site | FN4 remaining 13 headless failures | sonnet/medium
2026-12-10 | builder-editor | EC1 editor core plan | opus/medium (Blake yes)
2026-12-10 | builder-editor | EC1.1 typeset+xml to shared | sonnet/medium
2026-12-10 | builder-editor | EC1.2 shared history | opus/medium (Blake override)
2026-12-10 | builder-editor | EMB1 embeddable plan | sonnet/medium
2026-12-10 | builder-editor | EMB1.3+1.4 domains.js and mount(domain,mode) | sonnet/medium
2026-12-10 | builder-editor | EC1.3 camera.js | sonnet/medium
2026-12-10 | builder-editor | EC1.4 selection+gesture | sonnet/medium
2026-12-10 | builder-editor | EMB1.5+1.6 mode selector, drop 'has no' messages | sonnet/medium
2026-12-10 | builder-editor | EC1.5+1.6 hit.js, pane.js | sonnet/medium
2026-12-10 | builder-sim | EMB1.7 simulator pane mode-aware messages | sonnet/low
2026-12-10 | builder-logic | EMB1.7 analyze mode-aware messages | sonnet/low
2026-12-10 | builder-editor | EC1.7 keys, store, exports, createEditor | sonnet/medium
2026-12-10 | builder-editor | EMB1.8w merge emb1-sim/logic, wire mode, style selector | sonnet/medium
2026-12-10 | builder-editor | EMB1.8s system domain, analog stub, EMB1.9 embed button | sonnet/medium
2026-12-10 | builder-site | EMB1.2+1.10 embed hygiene, curated embeds | sonnet/medium
2026-12-10 | builder-sim | EMB1.1 simulator embed storage | sonnet/low
2026-12-10 | builder-slides | EMB1.1 slides embed storage | sonnet/low
2026-12-10 | builder-editor | EC1.8 block editor on createEditor | sonnet/medium
2026-12-10 | builder-editor | FSM1 FSM editor on createEditor | sonnet/medium
2026-12-10 | builder-editor | IF1 Interface editor on createEditor | sonnet/medium
2026-12-10 | builder-editor | SCH1 schematic editor onto createEditor | sonnet/medium
2026-12-10 | builder-site | REG1 register fsm-editor and interface-definition | sonnet/low
2026-12-10 | builder-site | RND1 static diagnosis: Schematic Editor load and broken nav in render | sonnet/low
2026-12-10 | builder-site | SCH1.5 restore dropped imports in schematic app.js, no-undef check | sonnet/low
2026-12-10 | scribe | CARDS5 card refresh: discrepancy list for Blake, new fsm/interface cards, matrix | sonnet/low
2026-12-10 | scribe | CARDS5 pass 2: 14 queued cards, editor-core card, steward trim | sonnet/low
2026-12-10 | scribe | CARDS6a PILOT_NOTES docs half (area cards, report card, frontmatter fields) | sonnet/low
2026-12-10 | builder-site | CARDS6b checker and matrix scripts for new card fields | sonnet/low
2026-12-10 | builder-slides | bugfix | SL1.1 | sonnet/low
2026-12-10 | scribe | extraction | APPR1 collate unapproved UI strings | haiku/low
2026-12-10 | scribe | audit | CARDS7-audit PILOT_NOTES gaps | sonnet/low
2026-12-10 | scribe | docs | CARDS7 close PILOT_NOTES | haiku/low
2026-12-10 | scribe | docs | CARDS7 refresh 21 verified fields | haiku/low
2026-12-10 | builder-site | bugfix | CARDS7 cards-check PILOT_NOTES comment | sonnet/low
2026-12-10 | builder-editor | refactor | SCH2 schematic pointer/export/status onto editor core | sonnet/low
2026-12-10 | builder-site | docs-kit | EMB1.11 Canvas iframe prep kit | sonnet/low
2026-12-10 | builder-slides | tests | SL1.2 Slides mount/destroy tests | sonnet/low
2026-12-10 | builder-slides | tests | SL1.3 Slides drawer/editor browser scenario | sonnet/low
2026-12-10 | local-runner | run | SCH2 remaining browser scenarios | haiku/low
2026-12-10 | builder-editor | feature | IF2 interface types from docs/inbox | sonnet/low
2026-12-10 | ux-designer | plan | ER1 Engineering Requirement tool plan | sonnet/low
2026-12-10 | builder-logic | feature | ER2 requirement model and trait checks | sonnet/low
2026-12-10 | builder-editor | feature | IF3 persist interface props in block-diagram edge | sonnet/low
2026-12-10 | builder-editor | feature | ER3 requirement tool UI | sonnet/low
2026-12-10 | builder-site | feature | ER4 requirement exports and page | sonnet/low
2026-12-10 | builder-editor | bugfix | FE1 destroy + saves | sonnet/low
2026-12-10 | builder-editor | feature | DG1 documentation generator | sonnet/medium
2026-12-10 | local-runner | check | SCH2 remaining browser scenarios | haiku/low
2026-12-10 | builder-editor | feature | SP1 specimen entries | sonnet/low
2026-12-10 | scribe | docs | CARDS8 card refresh | haiku/low
2026-12-11 | local-runner | check | RC1 render check DG1/ER/Doc Generator | haiku/high
2026-12-11 | builder-editor | fix | SP2 slidePart (slide view in Slides) | sonnet/low
2026-12-11 | local-runner | check | RC2 render check after SP2 merge | haiku/high
2026-12-11 | builder-slides | feature | SP3 deck export writes show: slide | sonnet/low
2026-12-11 | builder-editor | feature | SP3 redo: slidedeck.js writes show: slide | sonnet/low
2026-12-11 | local-runner | check | RC3 render check after SP3 merge | haiku/high
2026-12-11 | builder-editor | fix | FX6 figures.test.js fixture key | sonnet/low
2026-12-11 | builder-editor | fix | FX7 annotation reader owner filter | sonnet/low
2026-12-11 | builder-editor | plan | SHELL1 shared editor shell plan | sonnet/low
2026-12-11 | builder-editor | plan | ER6 streamline ER tool plan | sonnet/low
2026-12-11 | builder-editor | plan | FSM2 plan | sonnet/low
2026-12-11 | reviewer-engineer | audit | handoff row scope check | sonnet/low
2026-12-11 | builder-logic | feature | ER6.0 ER v2 reader in logic core + autofill | sonnet/low
2026-12-11 | builder-editor | refactor | SHELL1.1 parity audit and pure extraction | sonnet/low
2026-12-11 | builder-editor | feature | ER6.1 requirements model and migration | sonnet/low
2026-12-11 | builder-editor | refactor | SHELL1.2 createShell, schematic mounts in it | sonnet/low
2026-12-11 | builder-model | feature | fsm/0.2 in circuit-model | sonnet/low
2026-12-11 | builder-editor | plan | DG2 outline editing plan | sonnet/low
2026-12-11 | builder-editor | feature | ER6.2 checker with 29148 labels | sonnet/low
2026-12-11 | builder-editor | feature | DG2.1+DG2.2 outline edit and reconcile | sonnet/low
2026-12-11 | builder-editor | feature | FSM2.1+FSM2.2 diagram format and tables | sonnet/low
2026-12-11 | builder-editor | feature | ER6.3 session state | sonnet/low
2026-12-11 | builder-editor | feature | FSM2.3-2.5 + don-t-care list | sonnet/low
2026-12-11 | ux-designer | spec | SHELL1 layout and typography spec | sonnet/low
2026-12-11 | builder-editor | feature | ER6.4 ER tool UI on er6-3 | sonnet/low
2026-12-11 | builder-editor | refactor | SHELL1.3 core mounts in shell | sonnet/low
2026-12-11 | local-runner | render-check | RC4 main a307980 | haiku/high
2026-12-11 | builder-editor | fix | FX8 analyse->analyze in fsm-editor | sonnet/low
2026-12-11 | builder-editor | feature | SHELL1.4 | sonnet/low
2026-12-11 | builder-editor | feature | FSM2.6-2.7 | sonnet/low
2026-12-11 | builder-editor | feature | ER6.6-6.7 | sonnet/low
2026-12-11 | builder-site | feature | HOOKS1 six hooks | sonnet/low
2026-12-11 | builder-editor | feature | SHELL1.5 export window | sonnet/low
2026-12-11 | builder-editor | feature | SHELL1.6 symbols module | sonnet/low
2026-12-11 | builder-editor | n/a | n/a | n/a | stopped (agent a58f4b4dcb1c1bdfc)
2026-12-11 | builder-editor | n/a | n/a | n/a | stopped (agent a287f59610ecf9242)
2026-12-11 | builder-site | n/a | n/a | n/a | stopped (agent a74d5aed97fae76ef)
2026-12-11 | builder-editor | bugfix | WBFX1 | sonnet/low
2026-12-11 | builder-editor | bugfix | WBFX2 | sonnet/low
2026-12-11 | local-runner | render check | RC5 | haiku/high
2026-12-11 | builder-editor | n/a | n/a | n/a | stopped (agent adc4cc6c8b38fca36)
2026-12-11 | builder-editor | n/a | n/a | n/a | stopped (agent ae171429b8af8c650)
2026-12-11 | local-runner | n/a | n/a | n/a | stopped (agent ae5d4211d83a3798b)
2026-12-11 | builder-editor | feature | CODE1 | sonnet/low
2026-12-11 | general-purpose | read-only audit | WAVE-REPORT | haiku/medium
2026-12-11 | ux-designer | design plan | FONT1 | sonnet/low
2026-12-11 | Explore | n/a | n/a | n/a | stopped (agent a495f6ba9a3681400)
2026-12-11 | ux-designer | n/a | n/a | n/a | stopped (agent a6bcc9fe10e55351f)
2026-12-11 | builder-editor | n/a | n/a | n/a | stopped (agent afc1ef62fc5280dfe)
2026-12-11 | builder-sim | spike | WAVE1 | sonnet/low
2026-12-11 | builder-site | tokens/font | FONT2 | sonnet/low
2026-12-11 | builder-sim | n/a | n/a | n/a | stopped (agent af70f46f8e7bfb82e)
2026-12-11 | reviewer-ip | licence check | WAVE1-IP | sonnet/low
2026-12-11 | builder-editor | host wiring | WAVE1B | sonnet/low
2026-12-11 | builder-site | n/a | n/a | n/a | stopped (agent ac7af68a3ae949740)
2026-12-11 | reviewer-ip | licence check | FONT2-IP | sonnet/low
2026-12-11 | reviewer-ip | n/a | n/a | n/a | stopped (agent a1bdf2dfac1d51334)
2026-12-11 | reviewer-ip | n/a | n/a | n/a | stopped (agent a6dce785103f3ac4d)
2026-12-11 | builder-editor | n/a | n/a | n/a | stopped (agent aeacb27d3cde78be9)
2026-12-11 | builder-sim | feature | WAVE2 | sonnet/low
2026-12-11 | local-runner | render check | RC6 | haiku/high
2026-12-12 | builder-sim | n/a | n/a | n/a | stopped (agent ad30cf5e8e9ab73ab)
2026-12-11 | builder-editor | one-line fix | WAVE2B | sonnet/low
2026-12-12 | local-runner | n/a | n/a | n/a | stopped (agent ad756136198a9e80f)
2026-12-12 | builder-editor | n/a | n/a | n/a | stopped (agent af1fc4cd6d7de1a10)
2026-12-12 | builder-editor | feature step | SHELL1.7 | sonnet/low
2026-12-12 | local-runner | render check | ER6 | haiku/high
2026-12-12 | local-runner | n/a | n/a | n/a | stopped (agent ad71834a26d13f916)
2026-12-12 | n/a | n/a | n/a | n/a | stopped (agent a3591512071b32467)
2026-12-12 | builder-editor | n/a | n/a | n/a | stopped (agent a72afeeedc56c1d9a)
2026-12-12 | builder-editor | feature step | SHELL1.8 | sonnet/low
2026-12-12 | builder-editor | n/a | n/a | n/a | stopped (agent aa9bf92735248acb9)
2026-12-12 | builder-editor | feature step | SHELL1.9 | sonnet/low
2026-12-12 | builder-editor | n/a | n/a | n/a | stopped (agent a4bb8c83206614a59)
2026-12-12 | builder-editor | feature step | SHELL1.10 | sonnet/low
2026-12-12 | builder-editor | small fix | SHELL1.9b block sizes | sonnet/low
2026-12-12 | builder-editor | n/a | n/a | n/a | stopped (agent a98b37f7cba6fb001)
2026-12-12 | builder-editor | plan | WB3 | sonnet/low
2026-12-12 | builder-editor | plan | TM5 | sonnet/low
2026-12-12 | local-runner | render check | SHELL1.9b | haiku/high
2026-12-12 | builder-editor | n/a | n/a | n/a | stopped (agent a27ed74ce8c56a28f)
2026-12-12 | builder-editor | n/a | n/a | n/a | stopped (agent ab04b98712da750c1)
2026-12-12 | builder-editor | n/a | n/a | n/a | stopped (agent a22f600df86003f55)
2026-12-12 | local-runner | n/a | n/a | n/a | stopped (agent a31dad1b741c902ac)
2026-12-12 | builder-editor | feature step | SHELL1.11 | sonnet/low
2026-12-12 | builder-editor | small fix | FSM 18pt text | sonnet/low
2026-12-12 | builder-editor | feature steps | TM5.1-8 | sonnet/low
2026-12-12 | builder-editor | n/a | n/a | n/a | stopped (agent a3405461b24a3ed32)
2026-12-12 | builder-editor | n/a | n/a | n/a | stopped (agent a78b3703058a7f192)
2026-12-12 | builder-editor | feature steps | FSM2.8-2.9 | sonnet/low
2026-12-12 | n/a | n/a | n/a | n/a | stopped (agent ace220f266070959c)
2026-12-12 | builder-editor | n/a | n/a | n/a | stopped (agent a92b2865f9bfb5ede)
2026-12-12 | builder-editor | feature steps | WB3.0-3.10 | sonnet/low
2026-12-12 | scribe | docs | SHELL1 fsm role, docs | haiku/medium
2026-12-12 | local-runner | render check | SHELL1.11 TM5 FSM18 | haiku/high
2026-12-12 | n/a | n/a | n/a | n/a | stopped (agent a170ed5f33b99f0c9)
2026-12-12 | local-runner | n/a | n/a | n/a | stopped (agent af323fc196212b05e)
2026-12-12 | scribe | n/a | n/a | n/a | stopped (agent a30e5919e4e9fbd95)
2026-12-12 | builder-editor | n/a | n/a | n/a | stopped (agent a6e5ea86a557192c4)
2026-12-12 | builder-editor | feature steps | FSM2.10-2.11 | sonnet/low
2026-12-12 | builder-editor | n/a | n/a | n/a | stopped (agent a393907df9d345687)
2026-12-12 | builder-editor | small step | WB3b open-project domain switch | sonnet/low
2026-12-12 | builder-editor | plan | SHELL2 | sonnet/low
2026-12-12 | builder-editor | n/a | n/a | n/a | stopped (agent a329ad958d5459d9f)
2026-12-12 | n/a | n/a | n/a | n/a | stopped (agent ad860191ffbef8812)
2026-12-12 | builder-editor | n/a | n/a | n/a | stopped (agent a039b7f61d22e1ab1)
2026-12-12 | builder-editor | feature steps | FSM2.11b+2.12 | sonnet/low
2026-12-12 | builder-editor | feature step | SHELL1.12 | sonnet/low
2026-12-12 | builder-editor | n/a | n/a | n/a | stopped (agent ad424a47b6523fc37)
2026-12-12 | builder-editor | n/a | n/a | n/a | stopped (agent a14b697bf8a5fccd0)
2026-12-12 | builder-editor | small step | WB3d Open in FSM Editor | sonnet/low
2026-12-12 | builder-editor | n/a | n/a | n/a | stopped (agent aa2198f7afecb5d30)
2026-12-12 | local-runner | browser scenarios | all | haiku/high
2026-12-12 | local-runner | n/a | n/a | n/a | stopped (agent ab9244292cc047bbd)
2026-12-12 | builder-editor | n/a | n/a | n/a | stopped (agent ad41a8ca53d1bf22c)
2026-12-12 | builder-editor | small steps | FSM SV hand-off + empty state | sonnet/low
2026-12-12 | builder-editor | n/a | n/a | n/a | stopped (agent aeb5d404bb222362f)
2026-12-12 | builder-editor | feature | T2.3 per-transition export | sonnet/low
2026-12-12 | n/a | n/a | n/a | n/a | stopped (agent a1c0a161952fbe4db)
2026-12-12 | builder-editor | n/a | n/a | n/a | stopped (agent a99c6ed83a2fc7799)
2026-12-12 | local-runner | n/a | n/a | n/a | stopped (agent ab9244292cc047bbd)
2026-12-12 | local-runner | n/a | n/a | n/a | stopped (agent ab9244292cc047bbd)
2026-12-12 | local-runner | n/a | n/a | n/a | stopped (agent ab9244292cc047bbd)
2026-12-12 | builder-editor | fix | scenario failures workbench | sonnet/low
2026-12-12 | builder-editor | fix | scenario failures shell | sonnet/low
2026-12-12 | builder-editor | n/a | n/a | n/a | stopped (agent aa6a71eed6c7b61c2)
2026-12-12 | builder-editor | n/a | n/a | n/a | stopped (agent a2f5c428d4e5494f4)
2026-12-12 | builder-editor | fix | wbtabs/wbswitch schematic-editor | sonnet/low
2026-12-12 | builder-editor | fix | wbtabs/wbswitch schematic-editor (Blake approved) | sonnet/low
2026-12-12 | builder-editor | n/a | n/a | n/a | stopped (agent a8c7d741faa97c094)
2026-12-13 | builder-editor | build | DG2.3 | sonnet/low
2026-12-13 | builder-editor | build | SHELL2.6-2.8 | sonnet/low
2026-12-13 | local-runner | checks | browser scenario rerun | haiku/medium
2026-12-13 | n/a | n/a | n/a | n/a | stopped (agent ad114f50ac8ea902b)
2026-12-13 | builder-editor | n/a | n/a | n/a | stopped (agent abe3b8e02fa07f255)
2026-12-13 | builder-editor | n/a | n/a | n/a | stopped (agent a13416463b1e9ea9d)
2026-12-13 | n/a | n/a | n/a | n/a | stopped (agent ade6c37181eb73dd3)
2026-12-13 | builder-editor | n/a | n/a | n/a | stopped (agent a1058c2d14c4f57e8)
2026-12-13 | local-runner | n/a | n/a | n/a | stopped (agent a583fe9e79791d703)
2026-12-13 | builder-site | plan | STR1 | sonnet/medium
2026-12-13 | local-runner | n/a | n/a | n/a | stopped (agent add73a0697659f59d)
2026-12-13 | builder-site | n/a | n/a | n/a | stopped (agent af87b80fc9711235b)
2026-12-13 | builder-site | code | STR1.1 | sonnet/low
2026-12-13 | builder-site | n/a | n/a | n/a | stopped (agent a7089ad3b75877aed)
2026-12-13 | local-runner | scenarios | SCEN | haiku/high
2026-12-13 | builder-editor | code | DG2.4-2.6 | sonnet/low
2026-12-13 | builder-editor | code | SHELL2.9 | sonnet/low
2026-12-13 | n/a | n/a | n/a | n/a | stopped (agent a0170736eefa426db)
2026-12-13 | n/a | n/a | n/a | n/a | stopped (agent a798e1119dc908229)
2026-12-13 | builder-editor | n/a | n/a | n/a | stopped (agent a13b1e7560a871c1a)
2026-12-13 | builder-editor | n/a | n/a | n/a | stopped (agent a27dcdf46de09a07b)
2026-12-13 | local-runner | n/a | n/a | n/a | stopped (agent a380d3b766990ae09)
2026-12-13 | local-runner | n/a | n/a | n/a | stopped (agent a380d3b766990ae09)
2026-12-13 | builder-editor | n/a | n/a | n/a | stopped (agent a27dcdf46de09a07b)
2026-12-13 | builder-editor | bugfix | BUG2 | sonnet/low
2026-12-13 | builder-editor | n/a | n/a | n/a | stopped (agent a6afc3d77ca0f921a)
2026-12-13 | builder-editor | n/a | n/a | n/a | stopped (agent a6afc3d77ca0f921a)
2026-12-13 | builder-logic | code | STR1.3 | sonnet/low
2026-12-14 | n/a | n/a | n/a | n/a | stopped (agent a1651090b4ee16e64)
2026-12-14 | builder-logic | n/a | n/a | n/a | stopped (agent a2d7955a9766e3360)
2026-12-13 | builder-editor | code | STR1.4 | sonnet/low
2026-12-14 | n/a | n/a | n/a | n/a | stopped (agent a96122ef0a4e774c9)
2026-12-14 | builder-editor | n/a | n/a | n/a | stopped (agent afc84ff2ca45b880a)
2026-12-13 | builder-logic | code | STR1.5 | sonnet/low
2026-12-13 | builder-editor | code | STR1.8 | sonnet/low
2026-12-13 | ux-designer | design | SHELL2.10 | sonnet/low
2026-12-13 | claude | render-check | E1, E2.3b | haiku/high
2026-12-14 | claude | n/a | n/a | n/a | stopped (agent aaf7a12cd77486e5d)
2026-12-14 | ux-designer | n/a | n/a | n/a | stopped (agent a2e860b40682f1e7c)
2026-12-13 | builder-editor | code | SHELL2.10 | sonnet/low
2026-12-14 | builder-editor | n/a | n/a | n/a | stopped (agent a1010a99032f36b46)
2026-12-14 | n/a | n/a | n/a | n/a | stopped (agent ae1963b1c7e86bf36)
2026-12-14 | n/a | n/a | n/a | n/a | stopped (agent aa6047adb1b25f092)
2026-12-13 | builder-editor | code | E1, E2.3b redo | sonnet/low
2026-12-14 | builder-logic | n/a | n/a | n/a | stopped (agent af8c2038fd14b9a01)
2026-12-14 | builder-editor | n/a | n/a | n/a | stopped (agent aa3417b471c9c2b92)
2026-12-13 | claude | render-check | STR1.5, STR1.8, SHELL2.10 | haiku/high
2026-12-14 | builder-editor | n/a | n/a | n/a | stopped (agent a886f286acccfc130)
2026-12-14 | claude | n/a | n/a | n/a | stopped (agent ad4922a5f602b4f87)
2026-12-13 | builder-logic | shell-tier-b | SHELL2.11 | sonnet/low
2026-12-14 | n/a | n/a | n/a | n/a | stopped (agent a71b8651148dc32d2)
2026-12-14 | n/a | n/a | n/a | n/a | stopped (agent a1a99b916ebeb98c9)
2026-12-14 | n/a | n/a | n/a | n/a | stopped (agent ab5feea9bbd2c61b5)
2026-12-14 | builder-logic | n/a | n/a | n/a | stopped (agent a3ae35cc5e5bccb52)
2026-12-13 | builder-editor | bug-fix | BUG3 (Workbench Function tab freeze) | sonnet/medium
2026-12-14 | builder-editor | n/a | n/a | n/a | stopped (agent a36f41439405d9eba)
2026-12-13 | builder-logic | ci-fix | STRFIX (solver literal) | sonnet/low
2026-12-14 | builder-logic | n/a | n/a | n/a | stopped (agent a9f626b5ecb0325c8)
2026-12-13 | builder-logic | strings-extract | STR1.6-7 | sonnet/low
2026-12-13 | builder-slides | shell-tier-b | SHELL2.12 slides | sonnet/low
2026-12-13 | builder-editor | shell-tier-b | SHELL2.12 doc-generator | sonnet/low
2026-12-14 | n/a | n/a | n/a | n/a | stopped (agent a377e5f7b54571e98)
2026-12-14 | n/a | n/a | n/a | n/a | stopped (agent a81496bbddba41638)
2026-12-14 | n/a | n/a | n/a | n/a | stopped (agent a5ca7226461401c39)
2026-12-14 | n/a | n/a | n/a | n/a | stopped (agent ac7ebc9a2c519c60e)
2026-12-14 | builder-editor | n/a | n/a | n/a | stopped (agent a1aafe981f952a67d)
2026-12-14 | builder-slides | n/a | n/a | n/a | stopped (agent a70fdc08724cb9e8e)
2026-12-14 | builder-logic | n/a | n/a | n/a | stopped (agent afb5cb1bdf3a765b0)
2026-12-13 | builder-sim | shell-pane | SHELL2.13 | sonnet/low
2026-12-13 | builder-site | tooling | STR1 layout (strings docs beside modules) | sonnet/low
2026-12-13 | builder-editor | shell-host | SHELL2.14 | sonnet/medium
2026-12-14 | n/a | n/a | n/a | n/a | stopped (agent a55774e38c7ca3d61)
2026-12-14 | builder-site | n/a | n/a | n/a | stopped (agent a196deebd05dcab2e)
2026-12-14 | builder-sim | n/a | n/a | n/a | stopped (agent a556fc59621ef2aa1)
2026-12-14 | n/a | n/a | n/a | n/a | stopped (agent aa0b962c76e7dd179)
2026-12-14 | n/a | n/a | n/a | n/a | stopped (agent a7eea6dd23b237f1d)
2026-12-14 | n/a | n/a | n/a | n/a | stopped (agent afacfc71238e83e25)
2026-12-14 | n/a | n/a | n/a | n/a | stopped (agent abe5ef242cf8fb3bf)
2026-12-14 | n/a | n/a | n/a | n/a | stopped (agent a2dd7c8c164b66560)
2026-12-14 | builder-editor | n/a | n/a | n/a | stopped (agent a88b227efb8b64588)
2026-12-14 | builder-editor | n/a | n/a | n/a | stopped (agent a88b227efb8b64588)
2026-12-14 | builder-editor | n/a | n/a | n/a | stopped (agent a88b227efb8b64588)
2026-12-14 | builder-editor | build | BUG4 | sonnet/medium
2026-12-14 | builder-logic | build | BUG5 | sonnet/medium
2026-12-14 | builder-editor | build | BUG7 | sonnet/low
2026-12-14 | Plan | plan | PLAN1 | sonnet/medium
2026-12-14 | Plan | n/a | n/a | n/a | stopped (agent a57a8c1926148dc85)
2026-12-14 | builder-logic | build | BUG6 | sonnet/medium
2026-12-14 | builder-slides | build | BUG8 | sonnet/medium
2026-12-14 | builder-editor | build | BUG10 | sonnet/medium
2026-12-14 | builder-editor | build | BUG9 | sonnet
2026-12-14 | builder-editor | build | BUG11 | sonnet
2026-12-14 | builder-editor | build | PLAN1A | sonnet
2026-12-14 | builder-editor | build | BUG12 | sonnet/low
2026-12-14 | builder-logic | build | BUG14 | sonnet/low
2026-12-14 | general-purpose | image | BUG15+17 | haiku/high
2026-12-14 | general-purpose | n/a | n/a | n/a | stopped (agent a8abce60416f38e1b)
2026-12-14 | builder-logic | build | BUG15 | sonnet/low
2026-12-14 | builder-editor | build | BUG17 | sonnet/low
2026-12-14 | builder-site | build | BUG20 | sonnet/low
2026-12-14 | builder-editor | test fix | BUG20 | sonnet/low
2026-12-14 | builder-editor | build | BUG16 | sonnet/low
2026-12-14 | builder-editor | build | BUG21 | sonnet/low
2026-12-15 | reviewer-process | n/a | n/a | n/a | stopped (agent a9dcb11a8255be165)
2026-12-14 | n/a | n/a | n/a | n/a | stopped (agent a89b9134bfb0d01de)
2026-12-14 | builder-logic | n/a | n/a | n/a | stopped (agent a216b45781c4f646b)
2026-12-14 | n/a | n/a | n/a | n/a | stopped (agent a7dbd0412fad7041a)
2026-12-14 | builder-editor | n/a | n/a | n/a | stopped (agent a36e7d5127b941342)
2026-12-14 | builder-editor | n/a | n/a | n/a | stopped (agent a3c64572745ae8947)
2026-12-14 | builder-editor | n/a | n/a | n/a | stopped (agent a48862fb6f9093bcd)
2026-12-14 | builder-editor | n/a | n/a | n/a | stopped (agent a4efea68c5ca58013)
2026-12-15 | builder-site | n/a | n/a | n/a | stopped (agent a7a5384fef49557e1)
2026-12-14 | builder-editor | n/a | n/a | n/a | stopped (agent a807213a9e4e29eb0)
2026-12-14 | builder-editor | n/a | n/a | n/a | stopped (agent aa2cd8c71e18af778)
2026-12-14 | builder-logic | n/a | n/a | n/a | stopped (agent ab8a197c4a1d72b5a)
2026-12-14 | builder-site | n/a | n/a | n/a | stopped (agent af1289a50b2768223)
2026-12-14 | n/a | n/a | n/a | n/a | stopped (agent a2b81b03901698c16)
2026-12-14 | n/a | n/a | n/a | n/a | stopped (agent aeb4575c0aa4d8058)
2026-12-14 | builder-editor | n/a | n/a | n/a | stopped (agent af352477715c6f202)
2026-12-15 | reviewer-process | efficiency review (all collected data) | EFFREV | sonnet/medium
2026-12-15 | reviewer-process | efficiency review rerun (deno) | EFFREV | sonnet/medium
2026-12-15 | builder-site | efficiency script fixes | EFF2 | sonnet/low
2026-12-15 | builder-editor | Workbench circuits/systems switch, tab move | BUG13 | sonnet/low
2026-12-15 | builder-editor | Block Diagram arrows link to interfaces (PLAN1 6) | BUG18e | sonnet/low
2026-12-15 | builder-editor | Doc Generator adapters (PLAN1 7) | BUG18f | sonnet/low
2026-12-15 | builder-editor | Interface fixups bundle | BUG18g | sonnet/low
2026-12-15 | builder-editor | Block arrow interface dropdown + stub button | BUG18h | sonnet/low
2026-12-16 | builder-editor | Redispatch bundle: Doc Generator adapters + Block arrow interface dropdown | BUG18f+BUG18h | sonnet/low
2026-12-16 | builder-editor | Workbench digital/systems selector, compact on tab bar | BUG23 | sonnet/low
2026-12-16 | local-runner | Render check + error list + BUG13/BUG19 review | CHK-2026-12-16 | haiku/high
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent aa2349a916e4b0b40)
2026-12-16 | local-runner | n/a | n/a | n/a | stopped (agent aa2df0608d037b4c2)
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent a15a8d30476ecb05c)
2026-12-16 | local-runner | n/a | n/a | n/a | stopped (agent aa2df0608d037b4c2)
2026-12-16 | local-runner | n/a | n/a | n/a | stopped (agent aa2df0608d037b4c2)
2026-12-16 | local-runner | n/a | n/a | n/a | stopped (agent aa2df0608d037b4c2)
2026-12-16 | local-runner | n/a | n/a | n/a | stopped (agent aa2df0608d037b4c2)
2026-12-16 | builder-editor | Fix shared boundary + square-corner test failures after BUG23/18 merge | FIX-SHARED | sonnet/low
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent a419bcd274c67a3dc)
2026-12-16 | local-runner | Browser scenarios wbswitch, BUG13, BUG19 | CHK2 | haiku/high
2026-12-16 | local-runner | n/a | n/a | n/a | stopped (agent a29d6ace1ba3542c3)
2026-12-16 | builder-editor | Apply W.circuits string, 375px tab bar one row, refresh stale wbtabs | FIX-WB | sonnet/low
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent ad6f8f9addc12b576)
2026-12-16 | local-runner | Rerun wbswitch wbtabs | CHK3 | haiku/high
2026-12-16 | local-runner | n/a | n/a | n/a | stopped (agent a0ac843fce397c399)
2026-12-16 | local-runner | n/a | n/a | n/a | stopped (agent a82bf62f7b234b91b)
2026-12-16 | builder-editor | wbtabs ignore null placeholder tabs | FIX-WBTABS | sonnet/low
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent a3f22b7d20ac82dd3)
2026-12-16 | local-runner | BUG19 tests + render check | CHK | haiku/high
2026-12-16 | builder-editor | strings CI fix (infohub deploy blocked) | FIX-STRINGSCI | sonnet/low (manual worktree ../blakeaaronroberts.github.io-fixci; isolation refused by path check)
2026-12-16 | local-runner | n/a | n/a | n/a | stopped (agent ae95e8a45135da966)
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent a301d2f19d86c8eb8)
2026-12-16 | builder-editor | BUG18 leftovers bundle (nav, storage key, scenarios) | BUG18 | sonnet/low (manual worktree ../blakeaaronroberts.github.io-bug18)
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent a6c591f90e126b136)
2026-12-16 | builder-editor | BUG24 workbench tabs (fsm, order, ... button, slides) | BUG24 | sonnet/low (worktree ../blakeaaronroberts.github.io-bug20); BUG25 queued after
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent a4933f89f91d9d174)
2026-12-16 | builder-editor | BUG24b fsm tab + slides tab (widened to app.js) | BUG24 | sonnet/low (worktree ../blakeaaronroberts.github.io-bug24b)
2026-12-16 | builder-editor | BUG25 systems tabs + BUG18 follow-ups | BUG25 | sonnet/low (worktree ../blakeaaronroberts.github.io-bug25; parallel with BUG24b, overlap-check before merge)
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent a9ae452bffc36f774)
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent a16017479fb1abf1f)
2026-12-16 | builder-editor | BUG26 slides circuit feed + interface prefixed key | BUG26 | sonnet/low (worktree ../blakeaaronroberts.github.io-bug26)
2026-12-16 | local-runner | render check after BUG24/25 | CHK | haiku/high
2026-12-16 | local-runner | n/a | n/a | n/a | stopped (agent af108fee48de30ee5)
2026-12-16 | n/a | n/a | n/a | n/a | stopped (agent aba97072c7bfca0ce)
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent af6c7dc6a46760d3d)
2026-12-16 | builder-editor | timing always publishes WaveDrom to all destinations | TM6 | sonnet/low (worktree ../blakeaaronroberts.github.io-tm6)
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent a7b9f8862e38c453d)
2026-12-16 | builder-slides | Slides embed rendered timing diagram, WaveDrom code as option | SL1 | sonnet/low (worktree ../blakeaaronroberts.github.io-sl1)
2026-12-16 | builder-slides | n/a | n/a | n/a | stopped (agent a0bf136095a701cb2)
2026-12-16 | builder-slides | n/a | n/a | n/a | stopped (agent a0bf136095a701cb2)
2026-12-16 | builder-editor | BUG27 block diagram functional + BUG18 leftovers | BUG27 | sonnet/low (worktree ../blakeaaronroberts.github.io-bug27)
2026-12-16 | builder-editor | BUG28 FSM auto-populate, no send-to buttons, Digital->Circuits, ZIP roles, wbtabs test | BUG28 | sonnet/low (worktree ../blakeaaronroberts.github.io-bug28; parallel with BUG27, overlap-check before merge)
2026-12-16 | builder-slides | BUG19 Slides verify/finish + BUG13 'Slide on both sides' | BUG19 | sonnet/low (worktree ../blakeaaronroberts.github.io-bug19)
2026-12-16 | builder-slides | n/a | n/a | n/a | stopped (agent acd3649d8089cdc99)
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent a0417700923d5ac1f)
2026-12-16 | builder-editor | BUG28b FSM auto-populate, shared handoff buttons, dark slider | BUG28 | sonnet/low (worktree ../blakeaaronroberts.github.io-bug28b from bug28)
2026-12-16 | builder-sim | BUG28c remove Simulator Send to Timing button | BUG28 | sonnet/low (worktree ../blakeaaronroberts.github.io-bug28c)
2026-12-16 | builder-sim | n/a | n/a | n/a | stopped (agent abeca74e45ef11d56)
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent ada7513f6d4c6f5da)
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent ab7b5bf59a64d2a2a)
2026-12-16 | builder-logic | BUG28d remove no-op addOpenInWorkbench calls | BUG28 | sonnet/low (worktree ../blakeaaronroberts.github.io-bug28d)
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent a48fe563e71d72407)
2026-12-16 | local-runner | render check after BUG19/27/28 merges | CHK | haiku/high
2026-12-16 | local-runner | n/a | n/a | n/a | stopped (agent add023bb081ab2b8c)
2026-12-16 | builder-editor | BUG29 finder (read-only root cause) | BUG29 | haiku/low
2026-12-16 | builder-editor | State Machine tab left rail | BUG30 | sonnet/low
2026-12-16 | builder-sim | Simulator Run + README | BUG31 | sonnet/low
2026-12-16 | builder-slides | MARP gap report | SL2 | haiku/low
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent a9e66d0bf645585d6)
2026-12-16 | builder-slides | n/a | n/a | n/a | stopped (agent a50db0274310831e6)
2026-12-16 | builder-sim | n/a | n/a | n/a | stopped (agent a7a0c511120eb974e)
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent a1642f42adef854fe)
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent af266945a7fae8314)
2026-12-16 | general-purpose (builder-logic card) | Truth Table + Cases one tab | FL2 | sonnet/low
2026-12-16 | builder-editor | TM7a timing fit, Cycles rename, Look section | TM7 | sonnet/low
2026-12-16 | builder-sim | BUG31b auto-load first example | BUG31 | sonnet/low
2026-12-16 | general-purpose | n/a | n/a | n/a | stopped (agent aa927d3a3ecf294a6)
2026-12-16 | builder-sim | n/a | n/a | n/a | stopped (agent a6a9cb3e9592100b5)
2026-12-16 | local-runner | n/a | n/a | n/a | stopped (agent a3820f655b6497c32)
2026-12-16 | builder-slides | SL2a first items of report build order | SL2 | sonnet/low
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent a1c7ae3ed6f9f25a3)
2026-12-16 | builder-editor | TM7b arrows, node levels, source viewer, leftovers | TM7 | sonnet/low
2026-12-16 | builder-slides | n/a | n/a | n/a | stopped (agent a045c0711ae913133)
2026-12-16 | builder-slides | SL2b default Marp themes + custom theme loader | SL2 | sonnet/low
2026-12-16 | local-runner | n/a | n/a | n/a | stopped (agent a9da9cf8e52ba21ad)
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent a6a33b9a33d986363)
2026-12-16 | builder-slides | n/a | n/a | n/a | stopped (agent a57aa84c23488c348)
2026-12-16 | builder-slides | SL2c essentials (report item 4) | SL2 | sonnet/low
2026-12-16 | local-runner | n/a | n/a | n/a | stopped (agent a9da9cf8e52ba21ad)
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent a25e65ac4550c0193)
2026-12-16 | builder-slides | n/a | n/a | n/a | stopped (agent a265a8a1f933e2661)
2026-12-16 | local-runner | n/a | n/a | n/a | stopped (agent a9da9cf8e52ba21ad)
2026-12-16 | builder-editor | BUG32 site slider only flips canvas and nav | BUG32 | sonnet/low
2026-12-16 | local-runner | n/a | n/a | n/a | stopped (agent a50445522910ceb77)
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent a2cf94cf0c367c73c)
2026-12-16 | local-runner | n/a | n/a | n/a | stopped (agent a50445522910ceb77)
2026-12-16 | builder-editor x3 | BUG33 theme data-canvas+slide regions; TM7d timing regressions; SCN1 stale scenarios | BUG33,TM7,SCN1 | sonnet/low
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent a67114c93ccd82b0d)
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent ab556e67302287ecb)
2026-12-16 | builder-editor | n/a | n/a | n/a | stopped (agent a8abcf07b94e113f6)
2026-12-16 | local-runner | n/a | n/a | n/a | stopped (agent abc9026d9b474e3d3)
2026-12-17 | local-runner | n/a | n/a | n/a | stopped (agent abc9026d9b474e3d3)
2026-12-17 | n/a | n/a | n/a | n/a | stopped (agent a25adb7282d01ea01)

2026-12-16 | Steward | BUG35 dispatched: builder-editor, sonnet low, worktree ../blakeaaronroberts.github.io-BUG35 (branch BUG35)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a5ba9fd791bb3d99d)
2026-12-16 | Steward | BUG35b dispatched: builder-editor, sonnet low, ../blakeaaronroberts.github.io-BUG35b
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent af438f0f2241906cf)
2026-12-17 | builder-editor | SCN2 delete/rewrite 6 stale browser checks | SCN2 | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent ac62d1fd3b8acae40)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent ac62d1fd3b8acae40)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent ac62d1fd3b8acae40)
2026-12-17 | reviewer-code, reviewer-engineer, reviewer-security | REV1 parallel reports (BUG4-35 merges, Function Lab/Workbench/design contract, changes since last run) | REV1 | haiku/medium
2026-12-17 | reviewer-code | n/a | n/a | n/a | stopped (agent a90780abfd81f07cc)
2026-12-17 | reviewer-security | n/a | n/a | n/a | stopped (agent a62e846c22e286596)
2026-12-17 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a1740a6818be3e920)
2026-12-17 | scribe | SCRIBE1 full documentation revision, README per folder | SCRIBE1 | sonnet/high (Blake approved)
2026-12-17 | scribe | n/a | n/a | n/a | stopped (agent a2f1d3d56a5345889)
2026-12-17 | scribe | n/a | n/a | n/a | stopped (agent a069d6bf50565e4c7)
2026-12-17 | scribe | n/a | n/a | n/a | stopped (agent ae06da35cc6dc0de2)
2026-12-17 | scribe | n/a | n/a | n/a | stopped (agent a5530f860cbc02374)
2026-12-17 | scribe | n/a | n/a | n/a | stopped (SCRIBE1A)
2026-12-17 | scribe | n/a | n/a | n/a | stopped (SCRIBE1B)
2026-12-17 | scribe | n/a | n/a | n/a | stopped (SCRIBE1C)
2026-12-17 | scribe | n/a | n/a | n/a | stopped (SCRIBE1D)
2026-12-17 | builder-slides | SL2d1 image drag/resize + body auto-shrink | SL2d | sonnet/low
2026-12-17 | builder-slides | n/a | n/a | n/a | stopped (agent afa20fb52dfbafb7b)
2026-12-17 | builder-editor | CIFIX1 boundary test failure (red CI) | CIFIX1 | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a0d2f89680509c51d)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (CIFIX1)
2026-12-16 | scribe | VIEWER1 rebuild all-docs viewer, add to WEEKLY | sonnet/low
2026-12-17 | builder-slides | SL2d2 HTML-div boxes + theme builder | SL2d | sonnet/low
2026-12-17 | builder-slides | n/a | n/a | n/a | stopped (agent a69ba10ac714e8dcb)
2026-12-17 | builder-slides | n/a | n/a | n/a | stopped (SL2d1, SL2d2)
2026-12-17 | builder-editor | BUG36+BUG37 FSM labels, default arc, auto-rearrange | BUG36 | sonnet/low
2026-12-17 | builder-slides | SL2d3 + REV2b S1 sanitiser, S2 MathJax SRI | SL2d3 | sonnet/low
2026-12-17 | builder-site | REV2c E1 three suites into CI | REV2 | sonnet/low
2026-12-17 | builder-editor | REV2a CR1 + E3 one requirements model | REV2 | sonnet/low
2026-12-17 | n/a | n/a | n/a | n/a | stopped (agent acd146c6a403bcb71)
2026-12-17 | builder-site | INFOHUB DEMO3 publish (Blake's go, off-program, 5th agent) | INFOHUB | sonnet/medium
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent aa40acb6fe581d407)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a6f87c960a2a359b8)
2026-12-17 | builder-site | n/a | n/a | n/a | stopped (agent abaede5e83775f5a2)
2026-12-17 | builder-slides | n/a | n/a | n/a | stopped (agent afdfc9eaea7b48c99)
2026-12-17 | builder-slides | SL2d3b theme builder left-rail pane + browser scenario + handle tests | SL2d3b | sonnet/low
2026-12-17 | builder-slides | n/a | n/a | n/a | stopped (agent aed1383cfaf3a628d)
2026-12-17 | builder-site | n/a | n/a | n/a | stopped (agent ace364c47b848a0f6)
2026-12-17 | n/a | n/a | n/a | n/a | stopped (agent aeb6f58cdf5cc3699)
2026-12-17 | n/a | n/a | n/a | n/a | stopped (agent a4730468eadd49d72)
2026-12-17 | builder-editor | ER model + page | PLAN1B | sonnet/low
2026-12-17 | builder-editor | Interface model + page | PLAN1C | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent afa023ced7bf5f4c1)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent ac7df3f37d654e4dc)
2026-12-17 | builder-editor | Block Diagram links to interfaces | PLAN1E | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent ab4631451c56ae8b9)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent ab4631451c56ae8b9)
2026-12-17 | builder-editor | Doc Generator adapters + ER chips | PLAN1F | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent aa136544e751274d3)
2026-12-17 | ux-designer | Site overhaul plan | UX1 | sonnet/low
2026-12-17 | builder-editor | Persistent rail undo/redo/open | SHELL3 | sonnet/low
2026-12-17 | ux-designer | n/a | n/a | n/a | stopped (agent a0e6eeaf047c3618d)
2026-12-17 | builder-site | UX1a design tokens | UX1A | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a78d7a5aad3199ed7)
2026-12-17 | builder-site | n/a | n/a | n/a | stopped (agent ac6aec6d4a298f3d1)
2026-12-17 | builder-editor | UX1b shared reskin | UX1B | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a53c00c90307abc9f)
2026-12-17 | builder-site | UX1c site pages + Bootstrap mapping | UX1C | sonnet/low
2026-12-17 | reviewer-aesthetic | UX1b look review (report only) | UX1B | haiku/medium
2026-12-17 | reviewer-aesthetic | n/a | n/a | n/a | stopped (agent a6411778fbe51eff5)
2026-12-17 | builder-editor | UX1b2 review fixes | UX1B2 | sonnet/low
2026-12-17 | builder-site | n/a | n/a | n/a | stopped (agent ae980b335027441e4)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a5a9998875feb9c49)
2026-12-17 | builder-editor | UX1d tool chrome pass 1 | UX1D | sonnet/low
2026-12-17 | builder-editor | UX1e1 tool chrome (timing, schematic, requirements, interface-def) | UX1E1 | sonnet/low
2026-12-17 | builder-logic | UX1e2 logic chrome | UX1E2 | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a3bc33379c698aa08)
2026-12-17 | general-purpose | n/a | n/a | n/a | stopped (agent a4d7abe050dec1238)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a6b8fa0a8634c87a6)
2026-12-17 | builder-slides | UX1e3 slides chrome | UX1S | sonnet/low
2026-12-17 | builder-sim | UX1e4 simulator chrome | UX1M | sonnet/low
2026-12-17 | builder-sim | n/a | n/a | n/a | stopped (agent a258f90ab87a3e162)
2026-12-17 | builder-slides | n/a | n/a | n/a | stopped (agent a5fe9eb6f80eef603)
2026-12-17 | builder-sim | n/a | n/a | n/a | stopped (agent a258f90ab87a3e162)
2026-12-17 | builder-slides | n/a | n/a | n/a | stopped (agent a5fe9eb6f80eef603)
2026-12-17 | builder-editor | UX1f Workbench+shell layout | UX1F | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent adc39ebd6da7521b7)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent adc39ebd6da7521b7)
2026-12-17 | n/a | n/a | n/a | n/a | stopped (agent a33c669dd2b88809d)
2026-12-17 | builder-editor | BUG39 top rail behind tabs | BUG39 | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a493632e5b2d85327)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a493632e5b2d85327)
2026-12-17 | builder-editor | UX1h polish | UX1H | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a8823016ffbdd19c1)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a8823016ffbdd19c1)
2026-12-17 | builder-editor | BUG38 rail undo/redo state per tab | BUG38 | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a2ace8fd1deb55c05)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a2ace8fd1deb55c05)
2026-12-17 | builder-editor | rail undo/redo routing other tabs | BUG40 | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a13550bc0838ac00b)
2026-12-17 | builder-editor | canUndo/canRedo on editor API | BUG41 | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent ac2a1d431dc55df57)
2026-12-17 | builder-editor | UX1g theme picker + phone strip | UX1 | sonnet/low
2026-12-17 | builder-editor | ER tool reorganisation | ER7 | sonnet/low
2026-12-17 | builder-editor | Interface Definition rev 2 | IF4 | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent aaf7012ac72e92210)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent aecf7a97a75751cf3)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent aaf7012ac72e92210)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a1db2135a01c818bc)
2026-12-17 | builder-editor | ER7b CR box into builder | ER7b | sonnet/low
2026-12-17 | builder-editor | hide dead Open on form tools | BUG42 | sonnet/low
2026-12-17 | builder-site | wire palette picker into site | UX1h2 | sonnet/low
2026-12-17 | builder-editor | Block Diagram polish | BD3 | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a0ce36b60f88b0a15)
2026-12-17 | builder-site | n/a | n/a | n/a | stopped (agent a690a8e9f8d06bdbd)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a9960682aeb44c6a2)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a0ce36b60f88b0a15)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a57aae9e449551691)
2026-12-17 | resumed: BUG42 (FSM openable), BD3 second pass
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a57aae9e449551691)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a9960682aeb44c6a2)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a9960682aeb44c6a2)
2026-12-17 | general-purpose | render check after UX1/ER7/IF4/BD3/BUG40-42 merges | RC | haiku/high
2026-12-17 | general-purpose | n/a | n/a | n/a | stopped (agent ac298ad35edfe49db)
2026-12-17 | builder-editor | BUG43+BUG44 bundle | BUG43 | sonnet/low
2026-12-17 | builder-site | theme picker icon in navbar | UX1i | sonnet/low
2026-12-17 | ux-designer | ER8+IF5+RAIL1 specs, UXREV2 review (report only) | UXREV2 | haiku/medium
2026-12-17 | ux-designer | n/a | n/a | n/a | stopped (agent a7aee8b2ebf15349c)
2026-12-17 | ux-designer | n/a | n/a | n/a | stopped (agent a7aee8b2ebf15349c)
2026-12-17 | builder-site | n/a | n/a | n/a | stopped (agent a1b44c6d7aab57fe6)
2026-12-17 | ux-designer | n/a | n/a | n/a | stopped (agent a7aee8b2ebf15349c)
2026-12-17 | builder-editor | ER8+IF5 shared checker, requirements, interface | ER8 | sonnet/low
2026-12-17 | builder-editor | RAIL1 top rail regroup | RAIL1 | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent aaa3632b1fa6632b7)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent aaa3632b1fa6632b7)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent aaa3632b1fa6632b7)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a0b721606dd9c9370)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a0b2a2811e0aafbbb)
2026-12-17 | builder-editor | SEL1 ui-select + FSM rail menus | SEL1 | sonnet/low
2026-12-17 | general-purpose | render check after BUG43/ER8/IF5/RAIL1/UX1i | RC | haiku/high
2026-12-17 | general-purpose | n/a | n/a | n/a | stopped (agent a1cf37c782c477fe3)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a286737e180c89040)
2026-12-17 | general-purpose | n/a | n/a | n/a | stopped (agent a720dac60e702c9a9)
2026-12-17 | n/a | n/a | n/a | n/a | stopped (agent aaf1e574734c25490)
2026-12-17 | builder-site | STEW1 steward-brief hook flags + audit | STEW1 | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a15341483528702b1)
2026-12-17 | builder-editor | RAIL2b rail menu CSS, phone strip | RAIL2 | sonnet/low
2026-12-17 | builder-editor | SEL2 remaining selects | SEL2 | sonnet/low
2026-12-17 | builder-site | n/a | n/a | n/a | stopped (agent a43f83daa67974413)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a5b32aa8a4882949b)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent af223ea3a4bb8773f)
2026-12-17 | builder-editor | SEL2b schematic selects | SEL2 | sonnet/low
2026-12-17 | general-purpose | n/a | n/a | n/a | stopped (agent a88acdbea6287b4a3)
2026-12-17 | builder-editor | STRFIX3 figure-editor literal | SEL2 | sonnet/low
2026-12-17 | builder-slides | STRFIX4 slides literals | SEL2 | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent af8ab2b607a9cb44b)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent aad8130de67e094ef)
2026-12-17 | builder-slides | n/a | n/a | n/a | stopped (agent a524c77903e161736)
2026-12-17 | general-purpose | n/a | n/a | n/a | stopped (agent a2d73fe580416ea79)
2026-12-17 | ux-designer | UX2 whole-site look spec | UX2 | haiku/high
2026-12-17 | builder-editor | BUG45 workbench regression + rail | BUG45 | sonnet/low
2026-12-17 | reviewer-engineer | INFOHUB2 compatibility review (read-only) | INFOHUB2 | sonnet/low
2026-12-17 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a7930f5f2ab6a0e54)
2026-12-17 | ux-designer | n/a | n/a | n/a | stopped (agent a055d125868fcd648)
2026-12-17 | reviewer-engineer | n/a | n/a | n/a | stopped (agent aacffca2e196eacbe)
2026-12-17 | ux-designer | n/a | n/a | n/a | stopped (agent a42d8f35a9052dca5)
2026-12-17 | builder-editor | SYS1 Systems tools polish | SYS1 | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a6537725851aa0e17)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent adea1864c359c9ae6)
2026-12-17 | local-runner | wbrail check on origin/main | BUG45 | haiku/high
2026-12-17 | builder-site | theme icon placement | BUG45b | sonnet/low
2026-12-17 | builder-site | n/a | n/a | n/a | stopped (agent ad5ce7ab252bbb2a3)
2026-12-17 | local-runner | n/a | n/a | n/a | stopped (agent ae37c7dba835eb120)
2026-12-17 | builder-editor | RAIL1 wrench rail + floating panes | RAIL1 | sonnet/low
2026-12-17 | builder-editor | SYS1b accessible floating labels | SYS1b | sonnet/low
2026-12-17 | local-runner | post-merge render check | BUG45+SYS1 | haiku/high
2026-12-17 | n/a | n/a | n/a | n/a | stopped (agent acfff7ad19010f9a6)
2026-12-17 | n/a | n/a | n/a | n/a | stopped (agent a6ebe4e56af7af1e1)
2026-12-17 | local-runner | n/a | n/a | n/a | stopped (agent a7fdfec469cd2f455)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a37c5614a05ec6c24)
2026-12-17 | builder-editor | RAIL1b project-saved pane layout | RAIL1 | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a0cd38a4974ae3f0e)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a93896b3e3f3ea235)
2026-12-17 | local-runner | render check main+rail1+sys1b+themeicon | RAIL1 | haiku/high
2026-12-17 | n/a | n/a | n/a | n/a | stopped (agent a88e44320af4b2de6)
2026-12-17 | local-runner | n/a | n/a | n/a | stopped (agent a23cc026a79c46696)
2026-12-17 | builder-editor | RAIL1c fix wbrail dock-top + 375 width | RAIL1 | sonnet/low
2026-12-17 | ux-designer | UX2S specimen audit | UX2S | haiku/high
2026-12-17 | builder-site | BETA1 bug reporter | BETA1 | sonnet/low
2026-12-17 | builder-site | n/a | n/a | n/a | stopped (agent af9cd717a1b92c2a4)
2026-12-17 | ux-designer | n/a | n/a | n/a | stopped (agent aee4a325303b87bd7)
2026-12-17 | n/a | n/a | n/a | n/a | stopped (agent af53bec4e16eb752c)
2026-12-17 | n/a | n/a | n/a | n/a | stopped (agent a11948a7d80325ed0)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a0519617ed9e1217d)
2026-12-17 | local-runner | render check main+beta1 | BETA1 | haiku/high
2026-12-17 | local-runner | n/a | n/a | n/a | stopped (agent a0b2c5343372623b5)
2026-12-17 | builder-logic | UX2 look pass on tools/logic | UX2L | sonnet/low
2026-12-17 | builder-logic | n/a | n/a | n/a | stopped (agent a324cdaa06ada53e4)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a328c82d75e5e1f25)
2026-12-17 | builder-slides | n/a | n/a | n/a | stopped (agent a1d11c69a2747c2e2)
2026-12-17 | builder-editor | UX2H-W float-field css in Workbench host | UX2 | sonnet/low
2026-12-17 | builder-slides | UX2H-S float-field css in Slides EDITOR_CSS | UX2 | sonnet/low
2026-12-17 | local-runner | n/a | n/a | n/a | stopped (agent a989670e34ff767c3)
2026-12-17 | local-runner | render check main after UX2L/UX2H | UX2 | haiku/high
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent afc2f5895952da509)
2026-12-17 | builder-editor | UX2T2 floatLabel on timing text fields | UX2 | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent abdd3d56f44cb0978)
2026-12-17 | builder-editor | UX2T3 timing float labels leftovers | UX2 | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a0a66e4efb894ed07)
2026-12-17 | builder-editor | UX2T4 remove dead renderGrid and .td-more css | UX2 | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a8e75953aaa393ca5)
2026-12-17 | local-runner | render check main after UX2T series | UX2 | haiku/high
2026-12-17 | n/a | n/a | n/a | n/a | stopped (agent a3b57cbb563385e37)
2026-12-17 | local-runner | n/a | n/a | n/a | stopped (agent a24a6d733c3ae989f)
2026-12-17 | builder-editor | UX2F look pass FSM | UX2 | sonnet/low
2026-12-17 | builder-editor | UX2B look pass block diagram | UX2 | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent ad0318897df24440d)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent ad79a49107ce39558)
2026-12-17 | builder-editor | UX2X fix panes.js undefined key, block-diagram config test | UX2 | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent ab0b35d5ef027a31c)
2026-12-17 | builder-editor | UX2P shared renderPane syncFloat, float Selection fields | UX2 | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a1d4e06d9ac8373af)
2026-12-17 | builder-editor | UX2D doc-generator float-field link, FSM uses shared field() | UX2 | sonnet/low
2026-12-17 | builder-site | n/a | n/a | n/a | stopped (agent af2e2293755c9e37c)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent ad1defa5f3b99e403)
2026-12-17 | local-runner | render check main after UX2B-UX2D | UX2 | haiku/high
2026-12-17 | local-runner | n/a | n/a | n/a | stopped (agent ad555c42c7f6c45c7)
2026-12-17 | builder-editor | UX2G figure editor look pass | UX2 | sonnet/low
2026-12-17 | builder-editor | UX2H schematic editor look pass step 1 | UX2 | sonnet/low
2026-12-17 | builder-editor | UX2S specimen audit | UX2 | sonnet/low
2026-12-17 | builder-slides | UX2SL slides look pass | UX2 | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent aa01956e21e74c951)
2026-12-17 | builder-slides | n/a | n/a | n/a | stopped (agent a029cf058143879af)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a021434a39da56656)
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent aea9150214a379264)
2026-12-17 | local-runner | render check main after UX2G/H/S/SL | UX2 | haiku/high
2026-12-17 | local-runner | n/a | n/a | n/a | stopped (agent ad1fb246ec3717375)
2026-12-17 | builder-editor | UX2R fix shell-polish focus test for role-focus | UX2 | sonnet/low
2026-12-17 | builder-editor | n/a | n/a | n/a | stopped (agent a45ce0a33e8b39731)
2026-12-17 | general-purpose | PTPL: portable project template at ~/project-template | sonnet/medium (reviewer-engineer to follow)
2026-12-17 | general-purpose | PTPL done: portable project template at ~/project-template (tested with Deno, no node on PATH) | sonnet
2026-12-18 | general-purpose | n/a | n/a | n/a | stopped (agent a684d39a22d5bb2c0)
2026-12-18 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a859db748aa91a760)
2026-12-18 | general-purpose | n/a | n/a | n/a | stopped (agent af56dec8fece5f547)
2026-12-18 | general-purpose | n/a | n/a | n/a | stopped (agent a691351adc4fd2c78)
2026-12-17 | builder-editor | Workbench fully broken after 12-17 merges | BUG-WB0 | sonnet/low
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent a4141fe04bdda4dfe)
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent addf5a3485554489d)
2026-12-18 | builder-editor | UX2Y step 1 shared tokens | UX2Y | sonnet/low
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent a7851234b6a4323c2)
2026-12-18 | builder-editor | UX2Y step 2 components | UX2Y | sonnet/low
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent a355e66204e43ef10)
2026-12-18 | builder-editor | TIP1 one shared tooltip, remove duplicates | TIP1 | sonnet/low
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent acfea0f064b1cee50)
2026-12-18 | builder-editor | TIP1b key hints in tooltip text, render and browser checks | TIP1 | sonnet/low
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent a7e906875281a5743)
2026-12-18 | builder-editor | TIP1c timing title= to data-tip | TIP1 | sonnet/low
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent a4951b82b81aa00f5)
2026-12-18 | builder-slides | n/a | n/a | n/a | stopped (agent ae84b49d8dd1505a7)
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent a95605b213a5c126f)
2026-12-18 | reviewer-aesthetic | UXREV3 look/consistency sweep (report-only) | UXREV3 | haiku/medium
2026-12-18 | reviewer-code | UXREV3 functional bug sweep (report-only), added by Blake | UXREV3 | sonnet/low
2026-12-18 | reviewer-aesthetic | n/a | n/a | n/a | stopped (agent ab098c1ac69f67c3f)
2026-12-18 | reviewer-aesthetic | n/a | n/a | n/a | stopped (agent ab098c1ac69f67c3f)
2026-12-18 | reviewer-aesthetic | n/a | n/a | n/a | stopped (agent ab098c1ac69f67c3f)
2026-12-18 | reviewer-code | n/a | n/a | n/a | stopped (agent ac2a213ce42b635a6)
2026-12-18 | builder-editor | UXFIX-A editor shell fixes from UXREV3 code.md | UXFIX-A | sonnet/low
2026-12-18 | builder-toys | UXFIX-B toys selects and tooltips from UXREV3 | UXFIX-B | sonnet/low
2026-12-18 | reviewer-code | CR2 pass 2 on slides/timing/requirements/interface-definition | CR2 | sonnet/low
2026-12-18 | reviewer-code | n/a | n/a | n/a | stopped (agent a37df335d20490d86)
2026-12-18 | builder-toys | n/a | n/a | n/a | stopped (agent a4ad909b96880d880)
2026-12-18 | local-runner | n/a | n/a | n/a | stopped (agent a1eb1d8f65b6ece94)
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent a571ecf2ad8216f21)
2026-12-18 | local-runner | n/a | n/a | n/a | stopped (agent a035d901330627828)
2026-12-18 | builder-editor | UXFIX-C timing listener leak (from CR2) | UXFIX-C | sonnet/low
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent adb8cc5999bafee19)
2026-12-18 | local-runner | n/a | n/a | n/a | stopped (agent a1efe7be2bb63544d)
2026-12-18 | builder-slides | UXFIX-D slides undo scope (from CR2) | UXFIX-D | sonnet/low
2026-12-18 | builder-site | UXFIX-E site aesthetic fixes (aesthetic.md 3,6,9,10) | UXFIX-E | sonnet/low
2026-12-18 | builder-slides | n/a | n/a | n/a | stopped (agent a9594d5b6e76c4375)
2026-12-18 | builder-site | n/a | n/a | n/a | stopped (agent aeb48c45b3804bbb0)
2026-12-18 | local-runner | n/a | n/a | n/a | stopped (agent a1838cebf12d8d587)
2026-12-18 | local-runner | n/a | n/a | n/a | stopped (agent a258828479fbae718)
2026-12-18 | n/a | n/a | n/a | n/a | stopped (agent ac4b393bc427e543a)
2026-12-18 | n/a | n/a | n/a | n/a | stopped (agent a76bc3540677958e9)
2026-12-18 | builder-editor | Workbench/Circuits/Timing/FSM fixes | BUG46+47+48+50 | sonnet/low
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent aaf339d4158bd9ce4)
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent a1b7a1fff7964ecd9)
2026-12-18 | builder-slides | n/a | n/a | n/a | stopped (agent aaa75931a0ac72cca)
2026-12-18 | builder-site | n/a | n/a | n/a | stopped (agent adc70f09c121fb88c)
2026-12-18 | builder-logic | n/a | n/a | n/a | stopped (agent ad9bc77217bd0a527)
2026-12-18 | scribe | n/a | n/a | n/a | stopped (agent a7993e173a66ed3c3)
2026-12-18 | builder-site | n/a | n/a | n/a | stopped (agent a565d40768b44fa77)
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent a81ad528c6d47d824)
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent a843d932fd1a1e008)
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent adf2d4f893ce527ec)
2026-12-18 | ux-designer | n/a | n/a | n/a | stopped (agent aa84d17a0127a6fdf)
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent adf2d4f893ce527ec)
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent aa6ed8f9fdc4d5f40)
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent ab4a8b648da23e54f)
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent a35075dc5ef8a7438)
2026-12-18 | general-purpose | n/a | n/a | n/a | stopped (agent a770113a024f74346)
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent ab4a8b648da23e54f)
2026-12-18 | builder-slides | n/a | n/a | n/a | stopped (agent a5f2c2abec6bea05b)
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent aa6ed8f9fdc4d5f40)
2026-12-18 | reviewer-code | n/a | n/a | n/a | stopped (agent af4e7fa74d452ca23)
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent aec44b582b957d690)
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent a8cc0311593e2a3cc)
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent afc257f89c9406cc1)
2026-12-18 | local-runner | n/a | n/a | n/a | stopped (agent a4e00e293b17213b2)
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent a279411eaf04e5bc6)
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent a9beb11b78a67dabb)
2026-12-18 | builder-site | n/a | n/a | n/a | stopped (agent ac4e4b6ce94aa0720)
2026-12-18 | builder-logic | n/a | n/a | n/a | stopped (agent ad0c63d605b1835e0)
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent a19bd085c61bb5d53)
2026-12-18 | builder-site | n/a | n/a | n/a | stopped (agent a9c1bbffcb3608249)
2026-12-18 | builder-editor | WIRE1r register adder-delay, setup-hold | WIRE1r | sonnet/low
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent a8427788f560351ac)
2026-12-18 | builder-site | TIPS2+DOC2 leftovers | STAB1 | sonnet/low
2026-12-18 | builder-slides | BUG51/52 leftovers | STAB1 | sonnet/low
2026-12-18 | builder-editor | BUG46/47/48 leftovers | STAB1 | sonnet/low
2026-12-18 | builder-editor | BUG50 FSM leftovers | STAB1 | sonnet/low
2026-12-18 | builder-logic | BUG49 leftovers | STAB1 | sonnet/low
2026-12-18 | builder-editor | ER9/IF5 leftovers | STAB1 | sonnet/low
2026-12-18 | reviewer-code | stabilisation review | STAB1 | sonnet/low
2026-12-18 | reviewer-security | stabilisation review | STAB1 | sonnet/low
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent ae6770bc417db35a0)
2026-12-18 | reviewer-code | n/a | n/a | n/a | stopped (agent ac8d48ab9cfddd083)
2026-12-18 | builder-logic | n/a | n/a | n/a | stopped (agent ad12cb85a9645ad6c)
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent a92cbb2e2e8c282ff)
2026-12-18 | reviewer-security | n/a | n/a | n/a | stopped (agent a097d746c8483e634)
2026-12-18 | builder-slides | n/a | n/a | n/a | stopped (agent a72cd62e751eb1aec)
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent a94ef7e59e95092d8)
2026-12-18 | builder-editor | float default width 288px (tools/shared float.js) | STAB1 | sonnet/low
2026-12-18 | builder-site | n/a | n/a | n/a | stopped (agent a278bc4f923e87246)
2026-12-18 | builder-slides | slides export CSP/sanitizer | STAB1 | sonnet/low
2026-12-18 | builder-site | beta-reporter scope, fonts declaration, sri styles | STAB1 | sonnet/low
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent adfb59c8f10d5c16e)
2026-12-18 | builder-slides | n/a | n/a | n/a | stopped (agent aee0e9a7f2cd67ab3)
2026-12-18 | builder-editor | BUG53 rail/dock/menus | STAB1 | sonnet/low
2026-12-18 | builder-site | n/a | n/a | n/a | stopped (agent a87c916e3af6b207c)
2026-12-18 | builder-site | F26 self-host Fira Mono, STIX Two | STAB1 | sonnet/low
2026-12-18 | builder-slides | remove bunny @import marp.js:2633, self-host font | STAB1 | sonnet/low
2026-12-18 | general-purpose | render check + sri --check on main | STAB1 | haiku/high
2026-12-18 | builder-slides | n/a | n/a | n/a | stopped (agent a217de9a10b6a33b2)
2026-12-18 | general-purpose | n/a | n/a | n/a | stopped (agent a90aa477e8c8ed6a3)
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent aa55b91b6057df53d)
2026-12-18 | builder-site | n/a | n/a | n/a | stopped (agent aa91b1eba9ab2e31c)
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent aa55b91b6057df53d)
2026-12-18 | builder-editor | GUIDE1 rail book button + guide panel | GUIDE1 | sonnet/low
2026-12-18 | builder-site | GUIDE1 embed mode for guide pages, navbar Guides removed | GUIDE1 | sonnet/low
2026-12-18 | builder-site | n/a | n/a | n/a | stopped (agent a327260dd8d3920c9)
2026-12-18 | builder-editor | n/a | n/a | n/a | stopped (agent aeeef4447b8ccda68)
2026-12-18 | builder-editor | BUG53b pin-open | STAB1 | sonnet/low
2026-12-18 | builder-slides | Slides local font stacks only | STAB1 | sonnet/low
2026-12-19 | builder-slides | n/a | n/a | n/a | stopped (agent af264cae652a250a7)
2026-12-19 | builder-editor | n/a | n/a | n/a | stopped (agent a58a4b7b41cd6a289)
2026-12-19 | general-purpose | n/a | n/a | n/a | stopped (agent a59cac17b7ec1fe35)
2026-12-19 | builder-editor | DOCK1 docked default, remove pin/lock/move, rail overlap | DOCK1 | sonnet/low
2026-12-19 | builder-editor | n/a | n/a | n/a | stopped (agent abf150419397f305f)
2026-12-19 | general-purpose | n/a | n/a | n/a | stopped (agent a625863ccec99acdf)
2026-12-19 | builder-editor | DOCK2 docked menu closed by default | DOCK2 | sonnet/low
2026-12-19 | builder-editor | n/a | n/a | n/a | stopped (agent a3808d7ee9c7adb2c)
2026-12-19 | general-purpose | n/a | n/a | n/a | stopped (agent a6763bc53e192e93a)
2026-12-20 | builder-site | DEMO4 infohub publish (branch demo4) | INFOHUB4 | sonnet/low
2026-12-21 | builder-site | n/a | n/a | n/a | stopped (agent acd392795abfeffed)
2026-12-21 | n/a | n/a | n/a | n/a | stopped (agent a52965e955962a940)
2026-12-21 | builder-site | DEMO5 Heat Lab infohub publish (branch demo5) | INFOHUB5 | sonnet/low
2026-12-21 | builder-site | n/a | n/a | n/a | stopped (agent a0a104085a4ef3034)
2026-12-22 | builder-editor | Lamp schematic symbols (tube, iron-core, link, terminal_open) | SYM1 | opus/low
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent ae8c4a1df32166167)
2026-12-22 | builder-model | Lamp symbols in circuit-model (terminal_open, tube x2, iron-core) | SYM1 | opus/low
2026-12-23 | builder-model | n/a | n/a | n/a | stopped (agent ab10155c8241edb1c)
2026-12-22 | builder-editor | SYM1 editor side: copy pack v0.6.0, link annotation, palette | SYM1 | opus/low
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a8a8500ae62d4225f)
2026-12-22 | builder-model | SYM1 fix: redraw fluorescent_tube with full resistor symbols, approve symbols | SYM1 | opus/low
2026-12-23 | builder-model | n/a | n/a | n/a | stopped (agent a12757004c215f129)
2026-12-23 | builder-model | n/a | n/a | n/a | stopped (agent a12757004c215f129)
2026-12-23 | builder-model | n/a | n/a | n/a | stopped (agent a12757004c215f129)
2026-12-23 | builder-model | n/a | n/a | n/a | stopped (agent a12757004c215f129)
2026-12-22 | builder-editor | SYM1 re-copy pack v0.6.1 | SYM1 | opus/low
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a4c3734381e047ec2)
2026-12-22 | builder-toys | UXFIX-T toys selects and tooltips | UXFIX | haiku/high
2026-12-22 | builder-site | UXFIX-TH theme picker UX1g and custom.scss | UXFIX | sonnet/high
2026-12-22 | builder-site | UXFIX-S wavedrom font, kmaps Q-bar, DigitalJS plate | UXFIX | haiku/high
2026-12-22 | builder-editor | UXFIX-E schematic/interface/timing/requirements findings | UXFIX | haiku/high
2026-12-22 | builder-slides | SL2b slides remainder | SL2 | haiku/high
2026-12-22 | reviewer-security | changes since last run | UXFIX | haiku/low
2026-12-22 | reviewer-code | SYM1 and recent merges | UXFIX | haiku/low
2026-12-23 | reviewer-security | n/a | n/a | n/a | stopped (agent a59d1122c78ba1059)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a83214f4b54d726e6)
2026-12-22 | builder-editor | SHELLFIX pane resize bug, default dock sides | UXFIX | haiku/high
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a1d93e35f9f83d92d)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a1d93e35f9f83d92d)
2026-12-22 | builder-editor | UXFIX-E2 fsm-editor config.js:265, figure-editor tabs.js | UXFIX | haiku/high
2026-12-23 | builder-toys | n/a | n/a | n/a | stopped (agent ae7a2ed8ce3ffb001)
2026-12-23 | builder-site | n/a | n/a | n/a | stopped (agent a7b36cc778ccaeb8e)
2026-12-23 | builder-site | n/a | n/a | n/a | stopped (agent a4cc6374ff565dde5)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a4d6c4362b346a3fa)
2026-12-23 | builder-slides | n/a | n/a | n/a | stopped (agent a55d92fb6d8784508)
2026-12-22 | builder-slides | SL2c theme builder (Add theme modal) | SL2 | haiku/high
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a1d93e35f9f83d92d)
2026-12-23 | builder-site | n/a | n/a | n/a | stopped (agent a7b36cc778ccaeb8e)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a1d93e35f9f83d92d)
2026-12-23 | builder-site | n/a | n/a | n/a | stopped (agent a7b36cc778ccaeb8e)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a1d93e35f9f83d92d)
2026-12-22 | builder-editor | SCHSTYLE element label style field | SCHSTYLE | haiku/high
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a492b7ecbdac22ecf)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a1d93e35f9f83d92d)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a1d93e35f9f83d92d)
2026-12-23 | builder-slides | n/a | n/a | n/a | stopped (agent a1311f33c9f07f66f)
2026-12-23 | builder-site | n/a | n/a | n/a | stopped (agent a4cc6374ff565dde5)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a6c9ee8adacc7b443)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a6c9ee8adacc7b443)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a6c9ee8adacc7b443)
2026-12-22 | builder-editor | SCHLAYOUT right selection pane, glyph coverage in export font, export tooltip layering | SCHLAYOUT | haiku/high
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a6c9ee8adacc7b443)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a6c9ee8adacc7b443)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a6c9ee8adacc7b443)
2026-12-22 | builder-sim | COL1 colour literals to tokens: simulator | COL1 | haiku/high
2026-12-22 | builder-logic | COL1 colour literals to tokens: shared logic figures | COL1 | haiku/high
2026-12-22 | builder-editor | COL1 colour literals to tokens: timing, figure-editor, fsm-editor | COL1 | haiku/high
2026-12-22 | builder-toys | COL1 colour literals to tokens: aftercurrent, conway | COL1 | haiku/high
2026-12-22 | reviewer-aesthetic | post-UXFIX re-check | UXFIX | haiku/low
2026-12-22 | reviewer-engineer | structure, modularity, tests of recent merges | UXFIX | haiku/low
2026-12-22 | reviewer-ip | licences, attribution, fonts, symbols | UXFIX | haiku/low
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a8fb656cdaee61fcb)
2026-12-22 | builder-editor | SHELLFIX2 shell review items (cancel, dock source, guards, tests) | SHELLFIX2 | haiku/high
2026-12-22 | builder-site | CI1 workflow hygiene (unwired tests, order, duplicate scan) | CI1 | haiku/high
2026-12-23 | reviewer-ip | n/a | n/a | n/a | stopped (agent ac7cdfde7c0f93e6f)
2026-12-23 | reviewer-aesthetic | n/a | n/a | n/a | stopped (agent aa5a7a112c86c3150)
2026-12-22 | builder-editor | MDTEX standalone markdown to LaTeX page | MDTEX | haiku/high
2026-12-23 | builder-sim | n/a | n/a | n/a | stopped (agent adbfe2f61b35a7a3d)
2026-12-23 | builder-sim | n/a | n/a | n/a | stopped (agent adbfe2f61b35a7a3d)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent ab052b6260f218ee9)
2026-12-23 | builder-toys | n/a | n/a | n/a | stopped (agent a5fdb0688b992943d)
2026-12-23 | builder-editor | IFSTYLE interface definition in requirements style | REQSTYLE | opus/high (Blake 2026-12-23)
2026-12-23 | builder-editor | DOCSTYLE doc generator in requirements style | REQSTYLE | opus/high (Blake 2026-12-23)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a1c7bee300090f4cd)
2026-12-23 | builder-site | n/a | n/a | n/a | stopped (agent af6c1bc76ebcb1c87)
2026-12-23 | builder-sim | n/a | n/a | n/a | stopped (agent adbfe2f61b35a7a3d)
2026-12-23 | builder-logic | n/a | n/a | n/a | stopped (agent adeb2f9307548989d)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a065e069b95082a6c)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent aea0a626d843a3027)
2026-12-23 | builder-toys + reviewer-aesthetic critic | TOYUX1-A conway, aftercurrent | TOYUX1 | opus/high (brainswarm to 01:00)
2026-12-23 | builder-toys + reviewer-aesthetic critic | TOYUX1-B harmonic-loom, orbit-loom | TOYUX1 | opus/high (brainswarm to 01:00)
2026-12-23 | builder-toys + reviewer-aesthetic critic | TOYUX1-C still-point, playbench | TOYUX1 | opus/high (brainswarm to 01:00)
2026-12-23 | reviewer-aesthetic | n/a | n/a | n/a | stopped (agent affede0f013e754f6)
2026-12-23 | reviewer-aesthetic | n/a | n/a | n/a | stopped (agent a8d3184d505496fd5)
2026-12-23 | reviewer-aesthetic | n/a | n/a | n/a | stopped (agent affede0f013e754f6)
2026-12-23 | reviewer-aesthetic | n/a | n/a | n/a | stopped (agent a8d3184d505496fd5)
2026-12-23 | reviewer-aesthetic | n/a | n/a | n/a | stopped (agent a8d3184d505496fd5)
2026-12-23 | reviewer-aesthetic | n/a | n/a | n/a | stopped (agent a8d3184d505496fd5)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent af19b7728f75fffc0)
2026-12-23 | reviewer-security | n/a | n/a | n/a | stopped (agent a1838269f73fe1f18)
2026-12-23 | n/a | n/a | n/a | n/a | stopped (agent af6b9982fed396e92)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent ae6b57d13a8d738f3)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent ae6b57d13a8d738f3)
2026-12-23 | reviewer-aesthetic | n/a | n/a | n/a | stopped (agent aa07d9fa482e14820)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a01e1d6aba9b9e74f)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a6d6c9e3c120f8c21)
2026-12-23 | reviewer-aesthetic x3 | UXPANEL Gen X, Millennial chair (Gen Z waits for slot) | UXPANEL | opus/high (brainswarm to 01:00)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent af19b7728f75fffc0)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent afec4b42b6b37cfee)
2026-12-23 | reviewer-aesthetic | n/a | n/a | n/a | stopped (agent aa07d9fa482e14820)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a52881c04cd557ca1)
2026-12-23 | reviewer-aesthetic | n/a | n/a | n/a | stopped (agent affede0f013e754f6)
2026-12-23 | reviewer-aesthetic | n/a | n/a | n/a | stopped (agent affede0f013e754f6)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent ae6b57d13a8d738f3)
2026-12-23 | reviewer-aesthetic | n/a | n/a | n/a | stopped (agent aa07d9fa482e14820)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a01e1d6aba9b9e74f)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a4627344e25871624)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent ae6b57d13a8d738f3)
2026-12-23 | reviewer-aesthetic | n/a | n/a | n/a | stopped (agent aa07d9fa482e14820)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a065e069b95082a6c)
2026-12-23 | builder-editor | SYM2 toolbox registry entries for 4 lamp symbols | SYM2 | sonnet/low
2026-12-23 | reviewer-code | verify paused branches l55, toyux-c, toyux-b | RECOVER1 | haiku/medium
2026-12-23 | reviewer-code | verify paused branches docstyle, ifstyle | RECOVER1 | haiku/medium
2026-12-23 | reviewer-code | verify paused branch schlayout | RECOVER1 | haiku/medium
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent ab9f267bb09d45c3b)
2026-12-23 | builder-editor | MDFOOT footnotes in Markdown to LaTeX | MDFOOT | sonnet/low
2026-12-23 | builder-model | SYM2 manimations toolbox registry entries | SYM2 | sonnet/low
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a791e2f0fa1509ad6)
2026-12-23 | builder-toys | TOYUX1-C drop 3 Playbench tests | RECOVER1 | sonnet/low
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a26303aa0d39f9df4)
2026-12-23 | builder-toys | n/a | n/a | n/a | stopped (agent aa6d4c13f1122e797)
2026-12-23 | builder-model | n/a | n/a | n/a | stopped (agent a0f86c85bc18b7971)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a55da64955abc380f)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a400c4260ca959cf0)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a55da64955abc380f)
2026-12-23 | builder-model | n/a | n/a | n/a | stopped (agent a8a89ea90df5c050e)
2026-12-23 | builder-editor | MDCORP corporate document class option for md-to-latex | MDCORP | sonnet/low
2026-12-23 | builder-model | n/a | n/a | n/a | stopped (agent a8a89ea90df5c050e)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a583e732602af0587)
2026-12-23 | builder-editor | MDFIX unicode, \today date, image attrs in md-to-latex | MDFIX | sonnet/low
2026-12-23 | builder-model | n/a | n/a | n/a | stopped (agent a8a89ea90df5c050e)
2026-12-23 | builder-model | n/a | n/a | n/a | stopped (agent a8a89ea90df5c050e)
2026-12-23 | reviewer-code | RENDER1 quarto render check of local main | RENDER1 | haiku/high
2026-12-23 | reviewer-code | SCHLAYOUT-V verify schlayout branch | SCHLAYOUT-V | haiku/medium
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a79962dc8295e57e5)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a4c9e4aac9eaf66d0)
2026-12-23 | reviewer-code | critic for SYM2 (autonomous+critics) | SYM2 | haiku/medium
2026-12-23 | reviewer-aesthetic | TOYUX review of toyux-a and toyux-b WIP | TOYUXREV | haiku/medium
2026-12-23 | builder-model | n/a | n/a | n/a | stopped (agent a8a89ea90df5c050e)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a79cfbf590b879df2)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a5068dd447d1e0529)
2026-12-23 | builder-model | n/a | n/a | n/a | stopped (agent a8a89ea90df5c050e)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent af47260732cce498a)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent af47260732cce498a)
2026-12-23 | builder-toys | TOYUXB fix: restore still-point info/close button styles, finish orbit-loom chrome | TOYUXB | sonnet/low
2026-12-23 | reviewer-code | critic for TOYUXB | TOYUXB | haiku/medium
2026-12-23 | builder-toys | n/a | n/a | n/a | stopped (agent afe3c597f32c09e0d)
2026-12-23 | builder-site | PRIVFIX allowlist mathjax fixture in privacy scan | PRIVFIX | sonnet/low
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a4ca9a9a24c478a0e)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a4ca9a9a24c478a0e)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a4ca9a9a24c478a0e)
2026-12-23 | builder-toys | n/a | n/a | n/a | stopped (agent afe3c597f32c09e0d)
2026-12-23 | builder-site | n/a | n/a | n/a | stopped (agent a9587c5b41fe79d00)
2026-12-23 | builder-site | n/a | n/a | n/a | stopped (agent a9587c5b41fe79d00)
2026-12-23 | builder-model | n/a | n/a | n/a | stopped (agent a8a89ea90df5c050e)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent af47260732cce498a)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent af47260732cce498a)
2026-12-23 | builder-model | n/a | n/a | n/a | stopped (agent a8a89ea90df5c050e)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a4ca9a9a24c478a0e)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a4ca9a9a24c478a0e)
2026-12-23 | builder-editor | SCHEDIT SCHSTYLE then SCHLAYOUT3 | SCHEDIT | sonnet/low
2026-12-23 | reviewer-code | critic for SCHEDIT | SCHEDIT | haiku/medium
2026-12-23 | builder-site | CIPRIV privacy-scan test into publish.yml | CIPRIV | sonnet/low
2026-12-23 | builder-site | n/a | n/a | n/a | stopped (agent a06314e7684d14548)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a10543b7967affca6)
2026-12-23 | builder-model | n/a | n/a | n/a | stopped (agent a8a89ea90df5c050e)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a10543b7967affca6)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a10543b7967affca6)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a10543b7967affca6)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a10543b7967affca6)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a3c06823cf6719170)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a3c06823cf6719170)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a3c06823cf6719170)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a3c06823cf6719170)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a3c06823cf6719170)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a3c06823cf6719170)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a10543b7967affca6)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a3c06823cf6719170)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a10543b7967affca6)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a10543b7967affca6)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a3c06823cf6719170)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a10543b7967affca6)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a3c06823cf6719170)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a3c06823cf6719170)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a3c06823cf6719170)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a3c06823cf6719170)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a10543b7967affca6)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a10543b7967affca6)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent ac84c570ddf1bb064)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a3c06823cf6719170)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a3c06823cf6719170)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a10543b7967affca6)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a10543b7967affca6)
2026-12-23 | reviewer-code | FOOTCOMP pdflatex compile of table/heading footnote sample | FOOTCOMP | haiku/medium
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a18974896498c0fb0)
2026-12-23 | builder-editor | MDFOOT2 caption footnote fix | MDFOOT2 | sonnet/low
2026-12-23 | reviewer-code | critic for MDFOOT2 | MDFOOT2 | haiku/medium
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a10543b7967affca6)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a10543b7967affca6)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent abf09f933ae77d5d6)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a3c06823cf6719170)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a3c06823cf6719170)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a3c06823cf6719170)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a3c06823cf6719170)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a7501efff694783e4)
2026-12-23 | local-runner | render check on main | n/a | haiku/high
2026-12-23 | builder-model | SYM2 geometry fix in manimations | SYM2 | sonnet/low
2026-12-23 | builder-editor | SHELL5 plan only | SHELL5 | sonnet/low
2026-12-23 | local-runner | n/a | n/a | n/a | stopped (agent a5eb3ac47ec9794d4)
2026-12-23 | reviewer-code | critic for SYM2 | SYM2 | haiku/medium
2026-12-23 | reviewer-engineer | critic for SHELL5 plan | SHELL5 | haiku/medium
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a570cf93856d66b98)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a570cf93856d66b98)
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a4c9a9d90768a048a)
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a4c9a9d90768a048a)
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a4c9a9d90768a048a)
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a4c9a9d90768a048a)
2026-12-23 | builder-model | n/a | n/a | n/a | stopped (agent ad2fba2e2b42c6e75)
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a4c9a9d90768a048a)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a570cf93856d66b98)
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a4c9a9d90768a048a)
2026-12-23 | builder-editor | SHELL5 steps 1-3 | SHELL5 | sonnet/low
2026-12-23 | reviewer-engineer | critic for SHELL5 steps 1-3 | SHELL5 | haiku/medium
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent acec819674b775d93)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent acec819674b775d93)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent acec819674b775d93)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent acec819674b775d93)
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent afb58a3eb95aa1d16)
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent afb58a3eb95aa1d16)
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent afb58a3eb95aa1d16)
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent afb58a3eb95aa1d16)
2026-12-23 | builder-model | n/a | n/a | n/a | stopped (agent ad2fba2e2b42c6e75)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent acec819674b775d93)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent acec819674b775d93)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a0e83333a231eb15b)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent acec819674b775d93)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent acec819674b775d93)
2026-12-23 | builder-editor | SHELL5 steps 4-5 | SHELL5 | sonnet/low
2026-12-23 | reviewer-engineer | critic for SHELL5 steps 4-5 | SHELL5 | haiku/medium
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a45d6589bb8b6d3c5)
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a45d6589bb8b6d3c5)
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a45d6589bb8b6d3c5)
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a45d6589bb8b6d3c5)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a74b5b834ba7f4bc1)
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a45d6589bb8b6d3c5)
2026-12-23 | builder-site | navbar site version (hash+date, also on landing) | NAVVER | sonnet/low
2026-12-23 | builder-site | n/a | n/a | n/a | stopped (agent a48cc3209ba0220ac)
2026-12-23 | builder-site | n/a | n/a | n/a | stopped (agent a48cc3209ba0220ac)
2026-12-23 | builder-editor | doc generator: images keep Markdown position, all outputs | DOCFIG | sonnet/low
2026-12-23 | builder-site | navbar icons misaligned after NAVVER label | NAVFIX | sonnet/low
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a7f46e1d87b21a81d)
2026-12-23 | builder-site | n/a | n/a | n/a | stopped (agent ab20517a3daecb385)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a7f46e1d87b21a81d)
2026-12-23 | general-purpose | n/a | n/a | n/a | stopped (agent a926a857b2ee1533e)
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a09566c6f77b8626a)
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a09566c6f77b8626a)
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a09566c6f77b8626a)
2026-12-23 | general-purpose | n/a | n/a | n/a | stopped (agent a58ecd0cc91030fed)
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a09566c6f77b8626a)
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a09566c6f77b8626a)
2026-12-23 | builder-site | navbar tools row single owner (navbar-tools.scss), landing modifier | NAVMOD | sonnet/low
2026-12-23 | builder-site | n/a | n/a | n/a | stopped (agent ad36b1a002c39db15)
2026-12-23 | builder-site | n/a | n/a | n/a | stopped (agent ad36b1a002c39db15)
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a39eaaa8dd4965967)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a0e7e5ad99dd1e328)
2026-12-23 | general-purpose | n/a | n/a | n/a | stopped (agent a5c2449c2c12a84c7)
2026-12-23 | reviewer-code | n/a | n/a | n/a | stopped (agent a0e7e5ad99dd1e328)
2026-12-23 | general-purpose | n/a | n/a | n/a | stopped (agent ac76943fd13ba7d66)
2026-12-23 | general-purpose | n/a | n/a | n/a | stopped (agent a5c2449c2c12a84c7)
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a39eaaa8dd4965967)
2026-12-23 | general-purpose | n/a | n/a | n/a | stopped (agent a5c2449c2c12a84c7)
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a39eaaa8dd4965967)
2026-12-23 | builder-editor | Workbench broken: host right slot, contract test, list-agreement test | WBFIX | sonnet/low
2026-12-23 | local-runner | quarto render check on main | RENDER1 | haiku/high
2026-12-23 | scribe | fix stale Workbench docs | SCRIBE-WB | haiku/high
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a714bdbf84662ca08)
2026-12-23 | local-runner | browser scenarios wbtabs/wbswitch on wbfix | WBFIX-BR | haiku/high
2026-12-23 | scribe | n/a | n/a | n/a | stopped (agent a7d01def92175a497)
2026-12-23 | local-runner | n/a | n/a | n/a | stopped (agent a84261806ebb40b1e)
2026-12-23 | local-runner | n/a | n/a | n/a | stopped (agent a2dc58c3e82f2be91)
2026-12-23 | builder-editor | md-to-latex preamble missing float package (DOCFIG regression) | FLOATFIX | haiku/low
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent aaeda77edd393ae2e)
2026-12-23 | local-runner | browser scenarios wbtabs/wbswitch on main (rerun) | WBFIX-BR2 | haiku/high
2026-12-23 | local-runner | n/a | n/a | n/a | stopped (agent ab122df84f4684efd)
2026-12-23 | builder-editor | schematic propsModel TDZ crash on select all | SELFIX | haiku/low
2026-12-23 | reviewer-engineer + critic | startup blocking audit (symbol pack etc.) | PERF1 | haiku/high
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a51169c88c69bb2e2)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a108970af9d55c3cd)
2026-12-23 | general-purpose | n/a | n/a | n/a | stopped (agent ae8dc33ee5b3a1397)
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a51169c88c69bb2e2)
2026-12-23 | reviewer-engineer | n/a | n/a | n/a | stopped (agent a51169c88c69bb2e2)
2026-12-23 | local-runner | n/a | n/a | n/a | stopped (agent a2dc58c3e82f2be91)
2026-12-23 | builder-editor | startup perf: marks, lazy SVG parse, dynamic imports, static toolbar | PERF2 | haiku/low
2026-12-23 | builder-site | lazy per-tab CSS in workbench/index.qmd | PERF2css | haiku/low
2026-12-23 | builder-site | n/a | n/a | n/a | stopped (agent a15cceaf0e932a2ee)
2026-12-23 | builder-editor | PERF2css reassigned from builder-site (matrix: tools/workbench is builder-editor) | PERF2css | haiku/low
2026-12-23 | local-runner | full browser set on main f76129d6 baseline | BR-BASE | haiku/high
2026-12-23 | local-runner | n/a | n/a | n/a | stopped (agent aebcda64d831591a8)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a0acc292e52a22c71)
2026-12-23 | builder-editor | PERF2b: verify steps 1-2, static toolbar, dynamic imports (continues branch perf2) | PERF2b | haiku/low
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent ac69ab92a24151997)
2026-12-23 | local-runner | browser wbtabs/wbswitch on perf2css | BR-CSS | haiku/high
2026-12-23 | local-runner | n/a | n/a | n/a | stopped (agent a15d5a980c71065e3)
2026-12-23 | local-runner | all publish.yml steps on merged main before push | CI-ALL | haiku/high
2026-12-23 | ux-designer | whole-site design-language anomaly crawl | UXREV4 | haiku/medium
2026-12-23 | builder-editor | md-to-latex consecutive images -> subfigures | MULTIFIG | haiku/low
2026-12-23 | ux-designer | n/a | n/a | n/a | stopped (agent a52a3847034c29bb8)
2026-12-23 | ux-designer | n/a | n/a | n/a | stopped (agent a52a3847034c29bb8)
2026-12-23 | local-runner | n/a | n/a | n/a | stopped (agent aa4a7e227927eb48f)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a3eb9ec7af3f6c414)
2026-12-23 | builder-editor | PERF3: tabs/shell interactive before pack, gated palette/export, hot set idle load, MathJax labels (branch perf3 off perf2) | PERF3 | haiku/low
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a9dc66ed30ab0995f)
2026-12-23 | local-runner | n/a | n/a | n/a | stopped (agent aa4a7e227927eb48f)
2026-12-23 | local-runner | compile lamp_review.md + subfigure samples with MiKTeX on multifig | MULTIFIG-TEX | haiku/high
2026-12-23 | local-runner | n/a | n/a | n/a | stopped (agent aa4a7e227927eb48f)
2026-12-23 | builder-editor | CSS order tests broken by PERF2css (form-card.css before requirements/doc-generator sheets) | CSSFIX | haiku/low
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a4a6bb6c2997f246f)
2026-12-23 | local-runner | n/a | n/a | n/a | stopped (agent aa22acddc88db16e1)
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a9b7981c2eb3b9328)
2026-12-23 | local-runner | full local CI on merged main (cssfix, perf2, perf3, multifig) | CI-ALL2 | haiku/high
2026-12-23 | builder-editor | figure paths with spaces/%20 render as fbox placeholder | PATHFIX | haiku/low
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a82cc0c3311e01f3e)
2026-12-23 | ux-designer | n/a | n/a | n/a | stopped (agent a52a3847034c29bb8)
2026-12-23 | general-purpose critic | challenge UXREV4 report | UXREV4-critic | haiku/high
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent a82cc0c3311e01f3e)
2026-12-23 | n/a | n/a | n/a | n/a | stopped (agent acbd6482aa5b8c528)
2026-12-23 | local-runner | n/a | n/a | n/a | stopped (agent aedfe4fb91653bae7)
2026-12-23 | builder-editor? no: builder-site/doc-generator owner | DIVFIG div-based multi-figure | DIVFIG | haiku/low
2026-12-23 | local-runner | n/a | n/a | n/a | stopped (agent aebcda64d831591a8)
2026-12-23 | builder-logic | n/a | n/a | n/a | stopped (agent adff3c1dcf3824e8c)
2026-12-23 | local-runner | full render + full browser set on main 3e14e190 | BRBASE2 | haiku/low
2026-12-23 | ux-designer | n/a | n/a | n/a | stopped (agent a52a3847034c29bb8)
2026-12-23 | general-purpose | n/a | n/a | n/a | stopped (agent a57ef398394f692ae)
2026-12-23 | ux-designer | n/a | n/a | n/a | stopped (agent a52a3847034c29bb8)
2026-12-23 | ux-designer | UXREV5 re-crawl on main with critic fixes | UXREV5 | haiku/medium
2026-12-23 | builder-editor | n/a | n/a | n/a | stopped (agent aa2063b94fcb2069d)
2026-12-23 | ux-designer | n/a | n/a | n/a | stopped (agent a7654d8939d1f3df1)
2026-12-23 | local-runner | n/a | n/a | n/a | stopped (agent af7a6d63f7900cc61)
2026-12-23 | builder-site/slides/toys/logic | UXREV5 batches B1 B2 B4 B5 | ux1 ux2 ux4 ux5 | haiku/low
2026-12-23 | builder-slides | n/a | n/a | n/a | stopped (agent a8c269254c221ea30)
2026-12-23 | builder-logic | n/a | n/a | n/a | stopped (agent a869b1ed277c8ba9e)
2026-12-23 | builder-toys | n/a | n/a | n/a | stopped (agent ad6e05e5bb20805d3)
2026-12-23 | builder-logic | md-to-latex 375px overflow | UX6 | haiku/low
2026-12-23 | builder-site | n/a | n/a | n/a | stopped (agent a9082593f1947f9ee)
2026-12-23 | builder-editor | UXREV5 B3 shared rail, hover, doc-generator select | UX3 | haiku/low
2026-12-23 | builder-logic | n/a | n/a | n/a | stopped (agent ad034f1c8bcb55d54)
2026-12-24 | builder-editor | n/a | n/a | n/a | stopped (agent aa907029807bd4d50)
2026-12-23 | local-runner | full local CI on main | CIALL3 | haiku/low
2026-12-23 | builder-editor | review+debug lamp_review.md compile | LAMP | haiku/low
2026-12-24 | local-runner | n/a | n/a | n/a | stopped (agent a9335da2751d85a39)
2026-12-24 | local-runner | n/a | n/a | n/a | stopped (agent a9335da2751d85a39)
2026-12-24 | builder-editor | n/a | n/a | n/a | stopped (agent a6b6ec6867df21508)
2026-12-23 | builder-editor | blank-line-separated images group | BLANKFIG | haiku/low
2026-12-23 | builder-editor x3 + critic | BRFIX browser failures | BRFIX a b c | haiku/low (droneswarm trio BRFIX)
2026-12-24 | builder-editor | n/a | n/a | n/a | stopped (agent ae52a03effb990e78)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | builder-editor | n/a | n/a | n/a | stopped (agent a86efc72e7a5382e8)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | builder-editor | n/a | n/a | n/a | stopped (agent a4a433c1698ae94cd)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-23 | builder-logic | title page in md-to-latex all classes | TITLEPG | haiku/low
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-23 | builder-editor | figure caption follows figure alignment all classes | CAPALIGN | haiku/low
2026-12-24 | builder-logic | n/a | n/a | n/a | stopped (agent a3b00272be523589a)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | builder-editor | n/a | n/a | n/a | stopped (agent a545bb910c90d26b8)
2026-12-24 | builder-editor | n/a | n/a | n/a | stopped (agent a35975727899072c3)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | builder-editor | n/a | n/a | n/a | stopped (agent af719049d56194bb1)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | builder-editor | n/a | n/a | n/a | stopped (agent a545bb910c90d26b8)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-23 | builder-editor | heading page-break avoidance in md-to-latex | PGBRK | haiku/low
2026-12-24 | builder-editor | n/a | n/a | n/a | stopped (agent a507b604ae7eb55fa)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | builder-editor | n/a | n/a | n/a | stopped (agent a5cf25cab0a393f93)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | builder-editor | n/a | n/a | n/a | stopped (agent a14b776c936752088)
2026-12-23 | builder-editor | PGBRK implement (continue) | PGBRK2 | haiku/low
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a71001561cc86e163)
2026-12-23 | builder-logic | md-to-latex page to design language | MDLSTYLE | haiku/low
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | general-purpose | n/a | n/a | n/a | stopped (agent a725a38109922ece0)
2026-12-24 | builder-logic | n/a | n/a | n/a | stopped (agent a43ea21e836952110)
2026-12-24 | builder-editor | n/a | n/a | n/a | stopped (agent ae5f87ed1997839ef)
2026-12-24 | builder-editor | n/a | n/a | n/a | stopped (agent ae5f87ed1997839ef)
2026-12-23 | local-runner | full local CI on main | CIALL4 | haiku/low
2026-12-24 | local-runner | n/a | n/a | n/a | stopped (agent a22b6bb989b6724bc)
2026-12-24 | n/a | n/a | n/a | n/a | stopped (agent a4f1e072975159bb0)
2026-12-28 | builder-editor | Workbench shell bugs | WBFIX2 | opus/low (Blake's yes)
2026-12-28 | builder-logic | Function Lab controls | LOGICLAB1 | opus/low (Blake's yes)
2026-12-28 | builder-slides | slide tool buttons | SLBUG1 | opus/low (Blake's yes)
2026-12-28 | builder-editor | doc generator embed options | DOCFIG2 | opus/low (Blake's yes)
2026-12-28 | reviewer-code | critic for WBFIX2, LOGICLAB1, SLBUG1, DOCFIG2 (one each) | haiku/medium (cap lifted to 8 by Blake)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent aa7ef216639f65f1f)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent a028e296ab2890350)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent aa7ef216639f65f1f)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent ad1b203814a75077e)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent a028e296ab2890350)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent a9321a964e3fc3656)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent ad1b203814a75077e)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent a028e296ab2890350)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent aa7ef216639f65f1f)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent ad1b203814a75077e)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent a028e296ab2890350)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent aa7ef216639f65f1f)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent a9321a964e3fc3656)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent ad1b203814a75077e)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent ad1b203814a75077e)
2026-12-28 | builder-editor | n/a | n/a | n/a | stopped (agent a2b05fdee7d9babd2)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent ad1b203814a75077e)
2026-12-28 | builder-logic | n/a | n/a | n/a | stopped (agent a13cf457ed25888c4)
2026-12-28 | builder-slides | n/a | n/a | n/a | stopped (agent a971f03e33611c109)
2026-12-28 | builder-editor | n/a | n/a | n/a | stopped (agent ae96d1df4efb39acc)
2026-12-28 | builder-editor | n/a | n/a | n/a | stopped (agent a2b05fdee7d9babd2)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent aa7ef216639f65f1f)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent aa7ef216639f65f1f)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent a9321a964e3fc3656)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent a9321a964e3fc3656)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent a028e296ab2890350)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent a028e296ab2890350)
2026-12-28 | builder-logic | n/a | n/a | n/a | stopped (agent a13cf457ed25888c4)
2026-12-28 | builder-editor | n/a | n/a | n/a | stopped (agent a2b05fdee7d9babd2)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent a028e296ab2890350)
2026-12-28 | builder-slides | n/a | n/a | n/a | stopped (agent a971f03e33611c109)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent a028e296ab2890350)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent ad1b203814a75077e)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent a9321a964e3fc3656)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent a9321a964e3fc3656)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent a028e296ab2890350)
2026-12-28 | builder-editor | n/a | n/a | n/a | stopped (agent ae96d1df4efb39acc)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent a028e296ab2890350)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent aa7ef216639f65f1f)
2026-12-28 | reviewer-code | n/a | n/a | n/a | stopped (agent aa7ef216639f65f1f)
2026-12-28 | local-runner | n/a | n/a | n/a | stopped (agent a9bf6087852baa44f)
2026-12-28 | builder-editor | SHELL5 steps 6-7 (phone, host, Timing) | SHELL5 | sonnet/low
2026-12-28 | builder-model | SYM2 leftovers (terminal_open, label, iron bbox) | SYM2 | sonnet/low
2026-12-28 | builder-site | F26 self-host + F27 figure fixes (bundle) | F26,F27 | sonnet/low
2026-12-28 | builder-slides | SL2d3 box drag handles | SL2d | sonnet/low
2026-12-28 | n/a | n/a | n/a | n/a | stopped (agent ab4eff512576aa20e)
2026-12-28 | builder-model | n/a | n/a | n/a | stopped (agent acfd7c73d9c85ad6d)
2026-12-28 | builder-slides | n/a | n/a | n/a | stopped (agent a09dfb9f14afb7b40)
2026-12-28 | builder-editor | n/a | n/a | n/a | stopped (agent a99e21e43ca2cbbbc)
2026-12-28 | builder-site | n/a | n/a | n/a | stopped (agent aff5176e984e53c06)
2026-12-28 | n/a | n/a | n/a | n/a | stopped (agent ac9f39e0254b46f8b)
2026-12-28 | local-runner | n/a | n/a | n/a | stopped (agent aadb16316352b42d7)
2026-12-28 | n/a | n/a | n/a | n/a | stopped (agent a7a8a4ebbbceb4348)
2026-12-28 | n/a | n/a | n/a | n/a | stopped (agent a3746df17fe8bd7f9)
2026-12-29 | n/a | n/a | n/a | n/a | stopped (agent a2115dd35bdd12cea)
2026-12-29 | builder-editor | document tools ready for students | DOC1 | opus/medium
2026-12-29 | builder-site | browser test check list | STAB1 | opus/medium
2026-12-29 | builder-site | n/a | n/a | n/a | stopped (agent a86d419d47f08f9a1)
2026-12-29 | n/a | n/a | n/a | n/a | stopped (agent a754445a49a888287)
2026-12-29 | builder-editor | n/a | n/a | n/a | stopped (agent a14ffd7fc85a1dcd9)
2026-12-29 | builder-site | browser tests from approved check list | STAB1 | opus/medium
2026-12-29 | n/a | n/a | n/a | n/a | stopped (agent ad197e3a20267e9c8)
2026-12-29 | builder-site | pre-commit privacy scan, link check | CHK1 | opus/medium
2026-12-29 | builder-logic | state machine tool readiness check | FLAG1 | opus/medium
2026-12-29 | builder-logic | n/a | n/a | n/a | stopped (agent ac5fd555e4bc28c34)
2026-12-29 | builder-site | n/a | n/a | n/a | stopped (agent aa5edce8e1ad2811c)
2026-12-29 | builder-site | n/a | n/a | n/a | stopped (agent a2370fb0e2837de4d)
2026-12-29 | ux-designer | rail and toolbar rulings | STAB2 | sonnet/medium
2026-12-29 | builder-editor | shell, rail, toolbar fixes | STAB2 | opus/medium
2026-12-29 | builder-sim | simulator example load | STAB2 | opus/medium
2026-12-29 | builder-site | axe findings | STAB2 | opus/medium
2026-12-29 | ux-designer | n/a | n/a | n/a | stopped (agent a842b864f2dd384c4)
2026-12-29 | n/a | n/a | n/a | n/a | stopped (agent abbefbc36a375752e)
2026-12-29 | builder-sim | n/a | n/a | n/a | stopped (agent a228897e3f6f3ebed)
2026-12-29 | n/a | n/a | n/a | n/a | stopped (agent a79e3f275e51ffad4)
2026-12-29 | n/a | n/a | n/a | n/a | stopped (agent ae6b263a479e211d9)
2026-12-29 | builder-site | n/a | n/a | n/a | stopped (agent a6cc8ba071f756c72)
2026-12-29 | builder-logic | axe findings in logic tools | STAB2 | opus/medium
2026-12-29 | n/a | n/a | n/a | n/a | stopped (agent aba6eac59c65f53dd)
2026-12-29 | builder-site | n/a | n/a | n/a | stopped (agent a6cc8ba071f756c72)
2026-12-29 | n/a | n/a | n/a | n/a | stopped (agent a27c3daacf784efdf)
2026-12-29 | builder-logic | n/a | n/a | n/a | stopped (agent aee97a67f8bc8aba0)
2026-12-29 | n/a | n/a | n/a | n/a | stopped (agent a309a9e3e9bfd47f3)
2026-12-29 | builder-logic | FLAG1 | FLAG1 | opus/high (brainswarm, one wave)
2026-12-29 | reviewer-code | FLAG1 critic | FLAG1 | opus/high (brainswarm, one wave)
2026-12-29 | builder-site | PROT1 | PROT1 | opus/high (brainswarm, one wave)
2026-12-29 | reviewer-code | PROT1 critic | PROT1 | opus/high (brainswarm, one wave)
2026-12-29 | reviewer-code | n/a | n/a | n/a | stopped (agent ac028e07e4650e887)
2026-12-29 | reviewer-code | n/a | n/a | n/a | stopped (agent af6da57fcb169be36)
2026-12-29 | reviewer-code | n/a | n/a | n/a | stopped (agent ac028e07e4650e887)
2026-12-29 | n/a | n/a | n/a | n/a | stopped (agent a974f9b6224030b7f)
2026-12-29 | builder-editor | n/a | n/a | n/a | stopped (agent af61964f750e33301)
2026-12-29 | builder-logic | n/a | n/a | n/a | stopped (agent a33645f27ae06aafb)
2026-12-29 | reviewer-code | n/a | n/a | n/a | stopped (agent af6da57fcb169be36)
2026-12-29 | reviewer-code | n/a | n/a | n/a | stopped (agent ac028e07e4650e887)
2026-12-29 | reviewer-code | n/a | n/a | n/a | stopped (agent ac028e07e4650e887)
2026-12-29 | reviewer-code | n/a | n/a | n/a | stopped (agent ac028e07e4650e887)
2026-12-29 | reviewer-code | n/a | n/a | n/a | stopped (agent ac028e07e4650e887)
2026-12-29 | reviewer-code | n/a | n/a | n/a | stopped (agent ac028e07e4650e887)
2026-12-29 | builder-site | n/a | n/a | n/a | stopped (agent aec04e4b60ed869f0)
2026-12-29 | reviewer-code | n/a | n/a | n/a | stopped (agent ac028e07e4650e887)
2026-12-29 | reviewer-code | n/a | n/a | n/a | stopped (agent ac028e07e4650e887)
2026-12-29 | reviewer-code | n/a | n/a | n/a | stopped (agent af6da57fcb169be36)
2026-12-29 | builder-site | n/a | n/a | n/a | stopped (agent a0eb8eb413405f26e)
2026-12-29 | n/a | n/a | n/a | n/a | stopped (agent a72401f9b92f22733)
2026-12-29 | builder-slides | Slides fix checks 12,13,15 | SLIDESFIX | opus/medium | dispatched
2026-12-29 | builder-editor | Block Diagram panes and top bar | BDHOT1 merge 1 | opus/medium | dispatched
2026-12-29 | builder-logic | serial adder label crossing | FLAG1 | opus/medium | dispatched
2026-12-29 | builder-site | CI steps | PROT1 + FLAG1 | opus/medium | dispatched
2026-12-29 | n/a | n/a | n/a | n/a | stopped (agent afc4d66eef626f6af)
2026-12-29 | n/a | n/a | n/a | n/a | stopped (agent a4f6e747d5a620c02)
2026-12-29 | builder-logic | n/a | n/a | n/a | stopped (agent ab2c688ab4e2ac6bf)
2026-12-29 | builder-editor | FSM label spacing | FSMLBL | opus/medium | dispatched
2026-12-29 | builder-logic | FLAG1 step 4 page | FLAG1 | opus/high (brainswarm, until wave reports) | dispatched
2026-12-29 | reviewer-aesthetic | critic FLAGPG | FLAG1 | opus/high (brainswarm, until wave reports) | dispatched
2026-12-29 | builder-editor | Doc Generator dropdown and follow-ups | DGFIX | opus/high (brainswarm, until wave reports) | dispatched
2026-12-29 | reviewer-code | critic DGFIX | DGFIX | opus/high (brainswarm, until wave reports) | dispatched
2026-12-29 | explore | stale handoff rows | AUDIT | opus/high (brainswarm, until wave reports) | dispatched
2026-12-29 | explore | parked branches | AUDIT | opus/high (brainswarm, until wave reports) | dispatched
2026-12-29 | reviewer-code | critic SLIDESFIX | SLIDESFIX | opus/high (brainswarm, until wave reports) | dispatched
2026-12-29 | reviewer-code | critic BDHOT1 | BDHOT1 | opus/high (brainswarm, until wave reports) | dispatched
2026-12-29 | reviewer-code | critic CI steps | PROT1 | opus/high (brainswarm, until wave reports) | dispatched
2026-12-29 | reviewer-code | critic FSMLBL | FSMLBL | opus/high (brainswarm, until wave reports) | dispatched
2026-12-29 | builder-site | n/a | n/a | n/a | stopped (agent ab2e0fdf509ad37b5)
2026-12-29 | reviewer-aesthetic | n/a | n/a | n/a | stopped (agent aaa1976863e7a17a9)
2026-12-29 | n/a | n/a | n/a | n/a | stopped (agent a981100008d2bfeeb)
2026-12-29 | Explore | n/a | n/a | n/a | stopped (agent ae9476532ab62ae3f)
2026-12-29 | n/a | n/a | n/a | n/a | stopped (agent a36ec5d6785196c30)
2026-12-29 | reviewer-code | n/a | n/a | n/a | stopped (agent a888e1feea47e7f80)
2026-12-29 | reviewer-code | n/a | n/a | n/a | stopped (agent a663850cf51ac6d45)
2026-12-29 | builder-editor | n/a | n/a | n/a | stopped (agent af8d4c93bccbc5795)
2026-12-29 | Explore | n/a | n/a | n/a | stopped (agent a75a580f6eff6cc54)
2026-12-29 | reviewer-code | n/a | n/a | n/a | stopped (agent a3545c23bbf9f7cdd)
2026-12-29 | n/a | n/a | n/a | n/a | stopped (agent a4f30127c452820e3)
2026-12-29 | builder-editor | n/a | n/a | n/a | stopped (agent aa55f73d41868411e)
2026-12-29 | reviewer-code | n/a | n/a | n/a | stopped (agent a69650233a90e1ac9)
2026-12-29 | reviewer-code | n/a | n/a | n/a | stopped (agent a888e1feea47e7f80)
2026-12-29 | builder-logic | n/a | n/a | n/a | stopped (agent afa767d822e810d66)
2026-12-29 | builder-slides | n/a | n/a | n/a | stopped (agent a1c9201633557da2d)
2026-12-29 | builder-editor | n/a | n/a | n/a | stopped (agent af8d4c93bccbc5795)
2026-12-29 | reviewer-aesthetic | n/a | n/a | n/a | stopped (agent aaa1976863e7a17a9)
2026-12-29 | reviewer-code | n/a | n/a | n/a | stopped (agent a69650233a90e1ac9)
2026-12-29 | builder-logic | n/a | n/a | n/a | stopped (agent afa767d822e810d66)
2026-12-29 | local-runner | full render and browser checks on merged main | CHECK | haiku/high | dispatched
2026-12-29 | builder-slides | n/a | n/a | n/a | stopped (agent a1c9201633557da2d)
2026-12-29 | builder-editor | n/a | n/a | n/a | stopped (agent a9e690811abbc1f84)
2026-12-29 | local-runner | n/a | n/a | n/a | stopped (agent ac0557b6f846d92cd)
2026-12-29 | reviewer-code | n/a | n/a | n/a | stopped (agent a663850cf51ac6d45)
2026-12-29 | builder-slides | dead Markdown box, Export race | SLIDESBUG | opus/high (brainswarm) | dispatched
2026-12-29 | local-runner | n/a | n/a | n/a | stopped (agent ac0557b6f846d92cd)
2026-12-29 | local-runner | n/a | n/a | n/a | stopped (agent ac0557b6f846d92cd)
2026-12-29 | builder-editor | open arrows | BDHOT1-3 | opus/high (brainswarm, until Block Diagram done) | dispatched
2026-12-29 | builder-editor | interface editing | BDHOT1-4 | opus/high (brainswarm, until Block Diagram done) | dispatched
2026-12-29 | builder-site | block diagram browser checks | BDHOT1-T | opus/high (brainswarm, until Block Diagram done) | dispatched
2026-12-29 | reviewer-code | critic open arrows | BDHOT1-3 | opus/high (brainswarm, until Block Diagram done) | dispatched
2026-12-29 | reviewer-code | critic interface editing | BDHOT1-4 | opus/high (brainswarm, until Block Diagram done) | dispatched
2026-12-29 | reviewer-code | critic browser checks | BDHOT1-T | opus/high (brainswarm, until Block Diagram done) | dispatched
2026-12-29 | local-runner | n/a | n/a | n/a | stopped (agent ac0557b6f846d92cd)
2026-12-29 | reviewer-code | n/a | n/a | n/a | stopped (agent a657a85801bbcb29d)
2026-12-29 | reviewer-code | n/a | n/a | n/a | stopped (agent a6dbf39a1d867ac77)
2026-12-29 | n/a | n/a | n/a | n/a | stopped (agent a9da4b221f9fdbcb2)
2026-12-29 | n/a | n/a | n/a | n/a | stopped (agent af03543e7769c5f14)
2026-12-29 | reviewer-code | n/a | n/a | n/a | stopped (agent adf68ad3685aa8910)
2026-12-29 | local-runner | n/a | n/a | n/a | stopped (agent ac0557b6f846d92cd)
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent aa91c7a55e32c9b02)
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent ad6e17178b6e5141d)
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent af5b23378afb1822c)
2026-12-30 | local-runner | n/a | n/a | n/a | stopped (agent ac0557b6f846d92cd)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a3545c23bbf9f7cdd)
2026-12-30 | builder-site | n/a | n/a | n/a | stopped (agent a72726921b5840fcc)
2026-12-30 | builder-editor | n/a | n/a | n/a | stopped (agent a20c6e2c041590581)
2026-12-30 | builder-editor | n/a | n/a | n/a | stopped (agent a9e690811abbc1f84)
2026-12-30 | builder-editor | n/a | n/a | n/a | stopped (agent a0a321a9bcf81f416)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent adf68ad3685aa8910)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a6dbf39a1d867ac77)
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent abe90993b540495cc)
2026-12-30 | builder-editor | n/a | n/a | n/a | stopped (agent a20c6e2c041590581)
2026-12-29 | builder-slides | dead Markdown box, Export race (resume WIP) | SLIDESBUG | opus/medium | dispatched
2026-12-29 | local-runner | full browser run on main | STAB1 | haiku/high | dispatched
2026-12-29 | builder-editor | step 5 extras | BDHOT1 | opus/medium | dispatched
2026-12-30 | local-runner | n/a | n/a | n/a | stopped (agent a449b492df51c90b5)
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent a4a9fd9ebd173c7eb)
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent a9b03c90d396c8b2a)
2026-12-30 | builder-slides | n/a | n/a | n/a | stopped (agent ae195cb543607013b)
2026-12-30 | builder-slides | n/a | n/a | n/a | stopped (agent ae195cb543607013b)
2026-12-30 | builder-editor | n/a | n/a | n/a | stopped (agent a91737089ee0d7a6d)
2026-12-29 | reviewer-code | review Block Diagram merge 0e43b610 | REVIEW-BD2 | sonnet/low | dispatched
2026-12-29 | builder-site | CI step for protected-rules test | PROT1 | opus/medium | stopped: step already in publish.yml
2026-12-30 | local-runner | n/a | n/a | n/a | stopped (agent a449b492df51c90b5)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a047be892d7bc66aa)
2026-12-30 | builder-slides | n/a | n/a | n/a | stopped (agent ae195cb543607013b)
2026-12-29 | builder-editor | two open-arrow bugs from REVIEW-BD2 | BDHOT1 | opus/medium | dispatched
2026-12-30 | builder-slides | n/a | n/a | n/a | stopped (agent ae195cb543607013b)
2026-12-29 | scribe | full documentation audit and update, docs artifact | DOC-FULL | opus/high (Blake) | dispatched
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent afe40c70a52ff0d25)
2026-12-30 | builder-editor | n/a | n/a | n/a | stopped (agent a032d4f4b9228c534)
2026-12-29 | builder-editor | Workbench Selection pane clips dropdown | BDHOT1 | opus/medium | dispatched
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent a9b5661f0a8f445d1)
2026-12-29 | builder-site | browser checks for unchecked work | CHECKS1 | opus/high (brainswarm to 00:55) | dispatched
2026-12-29 | builder-site | self-host MathJax | F26m | opus/high (brainswarm to 00:55) | dispatched
2026-12-29 | builder-site | MDTEX critic findings | MDTEX2 | opus/high (brainswarm to 00:55) | dispatched
2026-12-29 | builder-editor | FSM2 remainder | FSM2 | opus/high (brainswarm to 00:55) | dispatched
2026-12-29 | reviewer-code | critics for CHECKS1, F26m, MDTEX2, FSM2 | CRIT-W1 | opus/high (brainswarm to 00:55) | dispatched
2026-12-29 | reviewer-code | bug hunts: logic, toys, editors | AUDIT-W1 | opus/high (brainswarm to 00:55) | dispatched
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a42edf71e09a0f930)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent acdd0198bec8cc4ed)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a4705241d0ab1401c)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a42edf71e09a0f930)
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent a3da6b3992d339fd5)
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent acec1d1f992a7f38d)
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent a1d0a8f360e31cdbd)
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent a4ed027ab18633a26)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a6ede915f1bc6db1b)
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent a91b4a77770a9989c)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a5709424dd8328c47)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a36ada7547d36440a)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent acdd0198bec8cc4ed)
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent ae95cb69d8b01e5a0)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent acdd0198bec8cc4ed)
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent a7811e4c6f41386df)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a234b0c4a09ebe365)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a4705241d0ab1401c)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent acdd0198bec8cc4ed)
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent af60b3ca2acde5f2f)
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent aa62cd91a7d96e56b)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a4705241d0ab1401c)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent acdd0198bec8cc4ed)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a4705241d0ab1401c)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent acdd0198bec8cc4ed)
2026-12-30 | builder-editor | n/a | n/a | n/a | stopped (agent a0ad623d646973e9f)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent acdd0198bec8cc4ed)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a4705241d0ab1401c)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a5709424dd8328c47)
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent adad1a34f0336b7d0)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent acdd0198bec8cc4ed)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a42edf71e09a0f930)
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent adf502e97c2f80527)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a5709424dd8328c47)
2026-12-30 | builder-slides | n/a | n/a | n/a | stopped (agent ae195cb543607013b)
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent a39b573e68efc071a)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a4705241d0ab1401c)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a42edf71e09a0f930)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a4705241d0ab1401c)
2026-12-30 | builder-editor | n/a | n/a | n/a | stopped (agent a452b58ff990d4d5c)
2026-12-30 | builder-editor + critic | AUDIT-editors Timing findings | TIMFIX | opus/high (brainswarm to 00:55) | dispatched
2026-12-30 | builder-editor + critic | AUDIT-editors Schematic findings | SCHFIX | opus/high (brainswarm to 00:55) | dispatched
2026-12-30 | resumed | CHECKS1, F26m, MDTEX2, DOC-FULL after spend limit | - | opus/high | resumed
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent a4b4b1bfb168253b3)
2026-12-30 | builder-site | n/a | n/a | n/a | stopped (agent aa2fb9800344b1ab1)
2026-12-30 | builder-site | n/a | n/a | n/a | stopped (agent a66795151159c3f3c)
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent a271780146099c128)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a9d0ba9e8938aac33)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a9d0ba9e8938aac33)
2026-12-30 | scribe | n/a | n/a | n/a | stopped (agent a8d2852d07b8cbc53)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a0856b8900fb592a4)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a0856b8900fb592a4)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a9d0ba9e8938aac33)
2026-12-30 | builder-logic | setup-and-hold skew sign (subtract) | SKEW | opus/medium | dispatched
2026-12-30 | builder-site | n/a | n/a | n/a | stopped (agent a66795151159c3f3c)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a0856b8900fb592a4)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a9d0ba9e8938aac33)
2026-12-30 | builder-logic | n/a | n/a | n/a | stopped (agent ae58a03a4de182a53)
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent a9c665ca773798de5)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a0856b8900fb592a4)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a9d0ba9e8938aac33)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a0856b8900fb592a4)
2026-12-30 | builder-site | n/a | n/a | n/a | stopped (agent a69c162e14dde4e6c)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a0856b8900fb592a4)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a0856b8900fb592a4)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a0856b8900fb592a4)
2026-12-30 | builder-editor | State Machine settings not saved (CHECKS1 47) | FSMSAVE | opus/high (swarm) | dispatched
2026-12-30 | builder-logic | Function Lab circuit and slow minimise (CHECKS1 42,43) | FLAB | opus/high (swarm) | dispatched
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent a14486129578168ad)
2026-12-30 | builder-toys | AUDIT-toys highs | TOYFIX | opus/high (swarm) | dispatched
2026-12-30 | builder-logic | AUDIT-logic 3,5,6 | TTFIX | opus/high (swarm) | dispatched
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a0856b8900fb592a4)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a0856b8900fb592a4)
2026-12-30 | builder-editor | n/a | n/a | n/a | stopped (agent a7e03a7a943e81195)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a0856b8900fb592a4)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a0856b8900fb592a4)
2026-12-30 | builder-toys | n/a | n/a | n/a | stopped (agent aae2681c4beb46ea9)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a0856b8900fb592a4)
2026-12-30 | builder-logic | n/a | n/a | n/a | stopped (agent a3e4db0852e6b02bc)
2026-12-30 | builder-logic | n/a | n/a | n/a | stopped (agent ad1501edd3c52c160)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a9d0ba9e8938aac33)
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a0856b8900fb592a4)
2026-12-30 | builder-editor | n/a | n/a | n/a | stopped (agent ab5a1be26457058eb)
2026-12-30 | builder-editor | n/a | n/a | n/a | stopped (agent a9a4cb1a58e4e3f8a)
2026-12-30 | builder-site | n/a | n/a | n/a | stopped (agent a9825ca52a407e760)
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent af0ed4bb973f22a7e)
2026-12-30 | builder-site | n/a | n/a | n/a | stopped (agent a139172b8f72f5934)
| 2026-12-30 | local-runner | both browser suites on origin/main, baseline for integ | STAB1 | haiku/high |
2026-12-30 | local-runner | n/a | n/a | n/a | stopped (agent acc475d12ea0f2d8b)
2026-12-30 | local-runner | n/a | n/a | n/a | stopped (agent acc475d12ea0f2d8b)
2026-12-30 | local-runner | n/a | n/a | n/a | stopped (agent acc475d12ea0f2d8b)
2026-12-30 | local-runner | n/a | n/a | n/a | stopped (agent acc475d12ea0f2d8b)
2026-12-30 | local-runner | n/a | n/a | n/a | stopped (agent acc475d12ea0f2d8b)
2026-12-30 | local-runner | n/a | n/a | n/a | stopped (agent acc475d12ea0f2d8b)
2026-12-30 | local-runner | n/a | n/a | n/a | stopped (agent acc475d12ea0f2d8b)
| 2026-12-30 | builder-logic | checks 42, 43 (Function Lab) | STAB3 | sonnet/low |
| 2026-12-30 | builder-editor | checks 45, 47, 48 + Figure Editor suite 9 fails | STAB3 | haiku/low |
| 2026-12-30 | builder-slides | check 46 (slide buttons) | STAB3 | sonnet/low |
2026-12-30 | builder-editor | n/a | n/a | n/a | stopped (agent a1cbb2d7449e6cb3a)
2026-12-30 | builder-slides | n/a | n/a | n/a | stopped (agent a74facad4c2acbbbb)
2026-12-30 | builder-editor | n/a | n/a | n/a | stopped (agent a1cbb2d7449e6cb3a)
| 2026-12-30 | builder-editor | checks 45, 47, 48 + Figure Editor suite, restart after haiku stopped | STAB3 | sonnet/low |
2026-12-30 | builder-logic | n/a | n/a | n/a | stopped (agent ad766b46094a2fb78)
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent a69d9b264675165c3)
| 2026-12-30 | builder-model | minimiser hang on 11 terms of 6 vars (check 42) | STAB3 | sonnet/low |
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent a12075f053deb12f6)
2026-12-30 | builder-model | n/a | n/a | n/a | stopped (agent ad99a9ebf76a248f5)
2026-12-30 | builder-editor | n/a | n/a | n/a | stopped (agent abedd9873f88015d9)
| 2026-12-30 | builder-site | merge fix-slides+fix-editor, re-pin model-v0.21.1, Frame N wording, full checks | STAB3 | sonnet/low |
| 2026-12-30 | reviewer-aesthetic | Block Diagram editor review: side panes, menus (screenshots approved) | BD4 | haiku/high |
| 2026-12-30 | builder-toys | toy audit items 5-8, 10-17 | TOYFIX2 | sonnet/low |
| 2026-12-30 | builder-logic | K-map retype wipes cells | LOGFIX2 | sonnet/low |
2026-12-30 | builder-logic | n/a | n/a | n/a | stopped (agent a1aa70f08748e0bb9)
2026-12-30 | builder-toys | n/a | n/a | n/a | stopped (agent a286900b7ba88eab8)
| 2026-12-30 | builder-model | solver A^1 and A.1' (AUDIT-logic 2) | MODELFIX | sonnet/low |
| 2026-12-30 | reviewer-code | report-only review 6cccabed..c65f7639 | REVIEW | haiku/low |
2026-12-30 | reviewer-code | n/a | n/a | n/a | stopped (agent a1787a16734524768)
2026-12-30 | reviewer-aesthetic | n/a | n/a | n/a | stopped (agent a2ed80ffd3e9bebf9)
2026-12-30 | builder-model | n/a | n/a | n/a | stopped (agent a92e735badbd9fa98)
2026-12-30 | builder-site | n/a | n/a | n/a | stopped (agent a3a9565157152b90a)
| 2026-12-30 | builder-logic | check 42 overflow; merge logfix2+toyfix2 into stab3; full checks | STAB3 | sonnet/low |
2026-12-30 | builder-logic | n/a | n/a | n/a | stopped (agent affa6452ecf7bf6e5)
2026-12-30 | builder-logic | n/a | n/a | n/a | stopped (agent affa6452ecf7bf6e5)
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent ac236f5329cbab57c)
| 2026-12-30 | builder-editor | UXFB1a shell panes, top bar, margins, clipping | UXFB1a | haiku/low |
| 2026-12-30 | builder-logic | REVIEW-0730 items 3-4 | REVFIX-L | sonnet/low |
| 2026-12-30 | builder-editor | REVIEW-0730 items 1-2 | REVFIX-E | haiku/low |
2026-12-30 | builder-logic | n/a | n/a | n/a | stopped (agent a196e3d8545dff0b9)
2026-12-30 | builder-editor | n/a | n/a | n/a | stopped (agent a5afc20ded6bc9e2b)
2026-12-30 | builder-editor | n/a | n/a | n/a | stopped (agent ad08b28ea36a1a2af)
2026-12-30 | builder-editor | n/a | n/a | n/a | stopped (agent ad08b28ea36a1a2af)
| 2026-12-30 | builder-editor | UXFB1a follow-up: icon strip, content-fit panes, clipping | UXFB1a | sonnet/low |
2026-12-30 | local-runner | n/a | n/a | n/a | stopped (agent a53cfaf03cdd220ef)
2026-12-30 | local-runner | n/a | n/a | n/a | stopped (agent ac9c3ca185bffe9fe)
2026-12-30 | local-runner | n/a | n/a | n/a | stopped (agent ac9c3ca185bffe9fe)
2026-12-30 | local-runner | n/a | n/a | n/a | stopped (agent ac9c3ca185bffe9fe)
2026-12-30 | n/a | n/a | n/a | n/a | stopped (agent ae3b7ad2d095c52d7)
2026-12-30 | builder-editor | n/a | n/a | n/a | stopped (agent a64773d6fb895113b)
| 2026-12-30 | builder-editor | finish UXFB1a (check 42, commit) | UXFB1a | sonnet/low |
| 2026-12-30 | builder-slides | S2a neutral lecture theme, blockRemote fix, class layout picker | SLIDES2 | sonnet/low |
2026-12-30 | builder-editor | n/a | n/a | n/a | stopped (agent a65e40579cb6a085a)
2026-12-30 | builder-slides | n/a | n/a | n/a | stopped (agent a1d43ef89291a2e7c)
| 2026-12-30 | local-runner | full browser run on main | CHECKRUN | haiku/high |
| 2026-12-30 | builder-editor | Block Diagram open-arrow bugs | BDARROW | sonnet/low |
2026-12-30 | builder-editor | n/a | n/a | n/a | stopped (agent aee689537e2d8c124)
2026-12-30 | local-runner | n/a | n/a | n/a | stopped (agent addabf0aa001017ac)
2026-12-31 | builder-editor | n/a | n/a | n/a | stopped (agent aee689537e2d8c124)
2026-12-31 | n/a | n/a | n/a | n/a | stopped (agent a8d5d9734d959aea5)
2026-12-31 | builder-editor | select arrow fix | DGFIX | sonnet/low
2026-12-31 | builder-slides | editing UI | SLIDES2 S2b | sonnet/low
2026-12-31 | n/a | n/a | n/a | n/a | stopped (agent ae08e66074886cd02)
2026-12-31 | builder-editor | n/a | n/a | n/a | stopped (agent a690275900f7dea2b)
2026-12-31 | builder-slides | n/a | n/a | n/a | stopped (agent ada1ca934d19fdf64)
2026-12-31 | builder-slides | citations | SLIDES2 S2c | sonnet/low
2026-12-31 | builder-slides | n/a | n/a | n/a | stopped (agent a5c35e79be102681c)
2026-12-31 | builder-slides | figure library | SLIDES2 S2d | sonnet/low
2026-12-31 | builder-slides | n/a | n/a | n/a | stopped (agent a4eaffb767344b2df)
2026-12-31 | builder-editor | save to library | SLIDES2 S2e (schematic, timing, FSM, block) | sonnet/low
2026-12-31 | local-runner | full browser run on main | STAB1 | haiku/high
2026-12-31 | builder-editor | n/a | n/a | n/a | stopped (agent af9b80f15359e1fca)
2026-12-31 | builder-logic | save to library | SLIDES2 S2e (truth table, K-map) | sonnet/low
2026-12-31 | local-runner | n/a | n/a | n/a | stopped (agent ab4b159825a923bd7)
2026-12-31 | builder-slides | parity proof | SLIDES2 S2f | sonnet/low
2026-12-31 | builder-logic | n/a | n/a | n/a | stopped (agent a305759d1926be538)
2026-12-31 | builder-editor | browser checks for DG2.4-2.6 | DG2 | sonnet/low
2026-12-31 | n/a | n/a | n/a | n/a | stopped (agent a18990b26181ac622)
2026-12-31 | n/a | n/a | n/a | n/a | stopped (agent ab706fcd259d565e2)
2026-12-31 | builder-editor | n/a | n/a | n/a | stopped (agent aff30b77da7ca2154)
2026-12-31 | builder-slides | n/a | n/a | n/a | stopped (agent a57339cb081924bb3)
2026-12-31 | builder-slides | alt text, library figures in (a)/(b) | SLIDES2 S2g | sonnet/low
2026-12-31 | builder-editor | browser checks for SHELL2.6-2.10 | SHELL2 | sonnet/low
2026-12-31 | builder-slides | n/a | n/a | n/a | stopped (agent a9d7d6d769b9a5742)
2026-12-31 | builder-editor | browser checks for TM5 | TM5 | sonnet/low
2026-12-31 | n/a | n/a | n/a | n/a | stopped (agent a3e31bce4fde45831)
2026-12-31 | builder-editor | n/a | n/a | n/a | stopped (agent a7f75dd4b194dffa6)
2026-12-31 | reviewer-code | review of today merges | SLIDES2 | haiku/low
2026-12-31 | builder-editor | n/a | n/a | n/a | stopped (agent a4da3f457126ac030)
2026-12-31 | reviewer-code | n/a | n/a | n/a | stopped (agent a0ee29a1fe366abea)
2026-12-31 | builder-slides | review fixes 1,3,4,6,7 | SLIDES2 S2h | sonnet/low
2026-12-31 | builder-editor | review fixes 2,5 | SLIDES2 S2i | sonnet/low
2026-12-31 | builder-slides | n/a | n/a | n/a | stopped (agent aa0143323ee502e2f)
2026-12-31 | builder-editor | n/a | n/a | n/a | stopped (agent ae989b573d7ebd666)
2026-12-31 | builder-logic | strings onboarding | STR1.6-7 | sonnet/low
2026-12-31 | builder-editor | strings onboarding | STR1.9-11 | sonnet/low
2026-12-31 | n/a | n/a | n/a | n/a | stopped (agent a6669831b8d8b0201)
2026-12-31 | builder-editor | n/a | n/a | n/a | stopped (agent af376ca6efed834f7)
2026-12-31 | builder-editor | strings onboarding | STR1.10 | sonnet/low
2026-12-31 | builder-logic | n/a | n/a | n/a | stopped (agent abd91aff3f14fbc4b)
2026-12-31 | builder-editor | n/a | n/a | n/a | stopped (agent aed66b1b8e8359ef1)
2026-12-31 | builder-editor | strings onboarding | STR1.11-12 | sonnet/low
2026-12-31 | n/a | n/a | n/a | n/a | stopped (agent afd1683c01d45f0fd)
2026-12-31 | builder-editor | n/a | n/a | n/a | stopped (agent af29f7409b5e40a9c)
2026-12-31 | builder-editor | strings onboarding | STR1.13-14 | sonnet/low
2026-12-31 | builder-logic | n/a | n/a | n/a | stopped (agent abd91aff3f14fbc4b)
2026-12-31 | builder-sim | strings onboarding | STR1.15 | sonnet/low
2026-12-31 | n/a | n/a | n/a | n/a | stopped (agent ae7f0e7c8f1dc917d)
2026-12-31 | builder-sim | n/a | n/a | n/a | stopped (agent a9af24d7ea377a05e)
2026-12-31 | builder-sim | n/a | n/a | n/a | stopped (agent a9af24d7ea377a05e)
2026-12-31 | builder-toys | strings onboarding | STR1 toys | sonnet/low
2026-12-31 | builder-toys | n/a | n/a | n/a | stopped (agent a4cfd3494c21bd4a3)
2026-12-31 | builder-site | strings script covers assets/js | STR1 toys prerequisite | sonnet/low
2026-12-31 | builder-site | n/a | n/a | n/a | stopped (agent aaa2a939c6ac45aab)
2026-12-31 | builder-toys | strings onboarding (rerun) | STR1 toys | sonnet/low
2026-12-31 | builder-toys | n/a | n/a | n/a | stopped (agent a3ffc8f807eba1622)
2026-12-31 | builder-toys | strings onboarding | STR1 toys (Conway, Aftercurrent) | sonnet/low
2026-12-31 | builder-editor | n/a | n/a | n/a | stopped (agent a1657895036f06c44)
2026-12-31 | builder-toys | n/a | n/a | n/a | stopped (agent ae6c42095f5c98ba2)
2026-12-31 | builder-editor | n/a | n/a | n/a | stopped (agent a1657895036f06c44)
2026-12-31 | builder-editor | rename script-made string keys; css-split test | STR1 | sonnet/low
2026-12-31 | builder-editor | n/a | n/a | n/a | stopped (agent a9d90fff8457ac310)
2026-12-31 | builder-editor | 17 failing headless scenarios (fx1, timingCanvas, timingRenameUndo) | TM5 | sonnet/low
2026-12-31 | builder-editor | n/a | n/a | n/a | stopped (agent a527dc2e4f711dbd7)
2026-12-31 | builder-editor | Ctrl+Y on empty timing diagram; full scenario run | TM5 | sonnet/low
2026-12-31 | builder-editor | n/a | n/a | n/a | stopped (agent a8cc81f3c23bb1230)
2026-12-31 | builder-editor | n/a | n/a | n/a | stopped (agent a8cc81f3c23bb1230)
