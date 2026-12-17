# UX1: Site overhaul plan

Branch `ux1`. Plan only. Roles named, no colours. Figures stay Okabe-Ito (`themes/okabe-ito/figures.scss`). Site pages use `themes/blueprint/`. Strings introduced here are unapproved.

Today: hairline `1px solid var(--role-edge|rule)` on buttons, fields, tabs, panes, toolbars, status bars, tables; square corners (`$enable-rounded: false`, `--ui-*` radius 0); mono type on all controls; `.ui-kbd` has a bevel. Count: ~116 border/shadow rules in `tools/shared/*.css`, more in each tool's CSS (`.fe-btn` 69 uses, `.fe-toolbar` 58, `.fe-pane` 34). Result reads as 1998.

## 1. Design principles

1. **Separate by tone, not by line.** Grouping comes from surface steps and space; borders only for focus and data. Rationale: removes the 1998 look at the root.
2. **One quiet surface ramp.** Four steps (ground, raised, sunken, overlay) as flat fills. Rationale: depth without shadows; Blake said no depth.
3. **Space is the grid.** One 4px base scale; generous padding, tighter in dense tools. Rationale: whitespace gives elegance and rhythm.
4. **Accent is rare and means "act".** Accent only for primary action, selection, focus. Rationale: intuition; the eye finds the next step.
5. **Type carries hierarchy.** Sans (Inter) for UI text, mono only for values, code, units. Sentence case, no all-caps micro labels. Rationale: mono everywhere feels like a terminal skin; hierarchy by size/weight/tone.
6. **Soft geometry, one radius family.** Small radii, nested radii concentric. Rationale: modern and approachable without bubbly pills.
7. **Motion explains.** 120-200 ms ease-out on state change, none decorative, honours reduced-motion. Rationale: feedback and continuity, not flair.
8. **Dense where work happens, calm where reading happens.** Two density modes (`comfortable` for pages, `compact` for tool chrome). Rationale: students use tools for hours.
9. **Accessible by default.** Text 4.5:1; controls distinguishable by fill contrast 3:1 against the surface they sit on, since borders are gone; visible focus ring. Rationale: W1 rule stays true without lines.
10. **Themes change roles, never structure.** Rationale: any visitor theme just works.

"Cool" for this audience: restraint, crisp type, tonal layering, fast tactile response, a distinctive accent, and a dark mode first-class. Not gradients, glass or glow.

## 2. Token plan

All in `custom.scss` (`:root`, where `--ui-*` and `--role-*` live today) and `themes/*/light|dark.scss`. Components read tokens only.

**Colour roles.** Keep existing: `background, ink, muted, accent, accent-hover, surface, press, problem, scrim, syn-*`. Add in `themes/<theme>/*.scss` (set once per theme per mode; `custom.scss` derives defaults with `color-mix`):
- `--role-raised` (panes, cards, menus: step above background)
- `--role-sunken` (fields, wells, code: step below)
- `--role-hover` (ink 6% over host), `--role-press` (existing, 10%)
- `--role-accent-soft` (accent 14% over background: selected tab, selected row, chips)
- `--role-on-accent` (text on accent fill)
- `--role-focus` (= accent, ring colour)
- Retire for chrome: `--role-edge`, `--role-rule`, `--role-rule-soft`. Keep `--role-rule` only for table row separation inside data (hairline at 50% tone) and print. `$border-color` etc. in blueprint map to the soft value.
- Contrast rule: raised/sunken differ from ground by >= 3:1 against their parent only where the surface is a control (fields, buttons); panes may be subtler (decorative grouping).
- Light/dark: blueprint light = warm paper ground, raised slightly lighter, sunken slightly darker; dark = ground darkest, raised lighter (tone goes up with elevation in dark). One ramp definition per mode, same role names.

**Spacing.** `--ui-s1..s8` = 4, 8, 12, 16, 24, 32, 48, 64 px. Control height keeps `--ui-h`; raise default to 32 (compact 28, touch 44). Panes pad s3 to s4.

**Type scale** (ratio ~1.2): `--ui-text-micro` .75rem, `-body` .875rem, `-control` .875rem, `-lead` 1rem, `-title` 1.125rem; page h1-h4 as now. Sans for controls; `--ui-font-mono` only for readouts, units, code. Weights 450/550/650. Micro labels lose uppercase and letter-spacing.

**Radius.** `--ui-r-sm` 6 (controls, chips), `--ui-r-md` 10 (panes, menus), `--ui-r-lg` 14 (dialogs, cards). Set `$border-radius*` to match in blueprint (flip `$enable-rounded` true). Figures and canvases keep square corners.

**Elevation without shadow or border.** Levels are fill steps only: 0 ground, 1 raised (panes, cards), 2 overlay (menu, dialog, tooltip: raised + `--role-scrim` behind modal dialogs; menus use a 1-step lighter fill plus 8px gap from the host). Sunken = fields and wells. Selection = `accent-soft`. Focus = 2px outline ring in `--role-focus` offset 2px (the only line allowed; it is state, not decoration). Forced-colors mode: restore a 1px `ButtonText` outline via `@media (forced-colors: active)`.

**Motion.** `--ui-dur-fast` 120 ms, `--ui-dur` 200 ms, `--ui-ease` cubic-bezier(.2,0,0,1). Transitions on background-color, color, transform, opacity only. `prefers-reduced-motion`: durations 0.

**Density.** `data-density="compact"` on `<html>` or a tool root rewrites `--ui-h`, spacing and `--ui-text-control`. Tools default compact; site pages comfortable.

## 3. Per-visitor theme selection (minimal change)

Today: Quarto's toggle gives two modes; `tools/shared/src/theme.js` mirrors it into `data-bs-theme`, `data-canvas`, `data-shell-theme`; Quarto compiles one light and one dark CSS (blueprint). Tokens reach the DOM as `--role-*`.

Plan:
1. **Runtime themes are CSS-variable sets.** Each theme folder adds `themes/<name>/tokens.css` emitted at build (a small SCSS to CSS step beside the existing sheets): `:root[data-theme="<name>"][data-canvas="light"] { --role-*: ... }` and the dark twin. The existing SCSS stays the source of truth for the Bootstrap mapping; the generated CSS holds only role variables. Blueprint stays the compiled default so first paint is unchanged.
2. **One new attribute**, `data-theme` on `<html>`, set from `localStorage["site-theme"]` by a tiny inline script in the existing header include (before paint, no flash).
3. **`theme.js`: add `setPalette(name)`** (about 15 lines): validates against a list, sets `data-theme`, stores it, dispatches the existing `site-theme-loaded` event so tools re-read roles. `applyTheme(dark)` is untouched; palette and light/dark stay two independent axes.
4. **Picker UI:** one menu in the navbar next to the dark toggle (`.ui-menu`, swatch + name), also in the shell's settings area. Initial set: Blueprint, Okabe-Ito (already exists as alternate), plus 2-3 new, e.g. a cool graphite and a high-contrast. Each theme must pass the contrast checks (below) in both modes.
5. **Guardrails:** themes may set only role tokens and font roles (`--role-font-text/mono`), never structure; a theme linter in the specimen tests checks contrast pairs. Figures ignore the picker (Okabe-Ito `--fig-*` fixed).
6. Fonts: themes naming other fonts must self-host (existing no-network-fonts rule); font swap via `--role-font-*` only.

## 4. Per-surface changes

Rule for all: delete `border`, `border-*`, `box-shadow`, `outline` decoration; replace with fill role and radius.

- **Shell chrome and rails** (`shell.css`, `editor-shell.css`, `rail.js`, `toolbar.js`, `status.js`): toolbar on ground, no bottom line; rails on `raised`; rail items are icon + label with `hover`/`accent-soft` active state and a 3px rounded active marker is NOT used (avoid trend). Status bar = text on ground, no top rule. Navbar: no underline; active page in `accent` text.
- **Tabs** (`.ui-tab`): drop underline gradient; tab = text button, selected = `accent-soft` fill + ink text, radius sm. Tab strip on `sunken` as a segmented track.
- **Buttons** (`.ui-btn`, `.ui-seg`): three tiers. Primary = accent fill with `on-accent`; default = `raised` fill (on ground) or `hover`-tone; quiet = transparent, hover fill. No outline. Segmented control = sunken track with a raised sliding thumb (this replaces `border-left` dividers). Sans labels.
- **Form fields** (`.ui-field/.ui-select/.ui-editor/.ui-check/.ui-range`): `sunken` fill, radius sm, no border; focus = ring; error = `problem` text + `problem` 14% fill, not a red border. Selects get a chevron icon. Check/radio: filled accent when on. Range: thicker track in `sunken`, fill in accent, round thumb in `ink`. Number fields with units: field + attached unit dropdown share one sunken well (supports the unit-dropdown ask in sys_wb_review).
- **Panes** (`.ui-disc`, `.ui-secbar`, `.ui-panel-head`, `.fe-pane`): `raised` fill, radius md, gap s2 between panes instead of rules; section bars become sentence-case headers with chevron, no top/bottom lines; disc bodies pad s3.
- **Tables** (`.ui-table`, report tables): no ink top/bottom rules; header = muted sentence-case text, rows separated by alternating 4% tone or 50% soft rule (data hairline is the one allowed line); right-align numerics, tabular figures. IEEE "TABLE I" captions stay (site content, not chrome); rules on published figure tables follow IEEE style and are out of scope.
- **Dialogs and menus** (`.ui-dialog`, `.ui-menu`, `.ui-tip`, `.ui-note`): overlay fill, radius lg/md, scrim behind dialogs, 8px offset; menu items radius sm with hover fill; `.ui-note` loses the left bar, uses accent-soft fill + icon. `.ui-kbd` flat sunken chip, no bevel.
- **Workbench** (`tools/workbench`): top bar + tool tabs as above; left rail raised; canvas/preview area is the lightest surface so the work is the focus; split handles are 8px invisible hit zones that show `hover` fill, no divider lines; panels float as raised cards with s2 gap on ground.
- **Editor chrome, `.fe-*`** (figure-editor, fsm-editor, block-diagram, doc-generator, timing, schematic, logic, requirements, slides): do not rewrite each tool. Map `.fe-btn`, `.fe-seg`, `.fe-toolbar`, `.fe-pane`, `.fe-sec`, `.fe-props`, `.fe-divider`, `.fe-group`, `.fe-help` onto `.ui-*` equivalents via shared token overrides first (UX1b), then delete per-tool border declarations tool by tool (UX1d..). `.fe-divider` becomes spacing (or a 1px `hover`-tone only inside dense property lists). Canvases keep their own ink and grid; grid lines are data, not chrome.
- **Site pages** (blueprint, Bootstrap): cards, navbar, code blocks, callouts get fill tones and radius via the existing SCSS variable mapping; `$card-border-color` and `$input-border-color` map to transparent. Landing keeps no nav.

## 5. Batch breakdown

Build order matters: tokens first, then shared sheet (one review point), then tools. Each batch adds specimen entries and reruns shared tests plus the render cadence in CLAUDE.md; aesthetic reviewer after UX1b and UX1f.

| Id | Scope | Risk | Difficulty |
|---|---|---|---|
| UX1a | Tokens: surface ramp, spacing, type, radius, motion, density in `custom.scss`; blueprint light and dark roles (raised, sunken, hover, accent-soft, on-accent, focus); contrast check script. No visible change until consumers switch. | low | M |
| UX1b | `ui.css` + `shell.css` + `editor-shell.css` + `frame.css` reskin (all section 4 shared components); specimen updated. Biggest visual jump. | med (one sheet governs all tools) | L |
| UX1c | Site pages and Bootstrap mapping (navbar, cards, code, callouts, tables in prose); `$enable-rounded`. | low | M |
| UX1d | Tool chrome pass 1: `.fe-*` aliases onto tokens; figure-editor, fsm-editor, block-diagram, doc-generator. | med | L |
| UX1e | Tool chrome pass 2: logic, timing, schematic, requirements, slides, simulator, `logic.css`, `svinput.css`. | med | L |
| UX1f | Workbench and shell layout (rails, split handles, floating panes); aesthetic review. | med-high (layout and Playwright-style tests rely on borders as hit areas) | L |
| UX1g | Theme selection: `setPalette`, header include, `tokens.css` generation, picker menu, two extra themes, theme linter. | med (first-paint flash, build step) | M |
| UX1h | Polish: motion, reduced-motion, forced-colors, touch, print, a11y audit and aesthetic review sign-off. | low | S-M |

Order: a, b (with c parallel), d, e, f, g, h. g can start after b if Blake wants themes early. Rollback: each batch is token-driven, so revert is one sheet.

Risks overall: hairline removal weakens affordance for pane edges and resize handles (mitigated by fill contrast and hover states); tests asserting border widths need updating; third-party embeds (WaveDrom, DigitalJS) keep their own look and may clash; Okabe-Ito alternate site theme must be re-expressed in the new roles.

## 6. Open questions (recommended defaults)

1. Corner radius family 6/10/14 (soft) or 3/6/8 (crisp, technical)? Default: 4/8/12 midpoint, leaning crisp, to suit engineers.
2. UI font: keep Inter for text and Plex Mono for values only, or sans everywhere? Default: Inter plus mono for values/units/code only.
3. How many themes at launch, and who designs them? Default: Blueprint, Okabe-Ito, one graphite; palette picker next to dark toggle; light/dark stays separate.
4. Do published figures' tables (IEEE rules) and third-party embeds stay exactly as they are? Default: yes, out of scope.
5. Order: ship the shared reskin (UX1b) before any theme picker (UX1g)? Default: yes, picker after reskin.

## Decisions (Blake, 2026-12-17)
- Radius 4/8/12 (overrides 6/10/14 in section 2). UI font Inter, Plex Mono for values only. Launch themes Blueprint, Okabe-Ito, one graphite. Figure tables and third-party embeds out of scope. UX1b before UX1g. Plan approved; UX1a dispatched first.
