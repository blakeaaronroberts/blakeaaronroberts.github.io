# Component specimen

A page showing every shared control in each state, in light and dark, side by side. It is the catalogue and the visual reference for `tools/shared/ui.css`. It is a page, not a module: no `src/` and no `mount`.

Parent: `tools/`. Depends on: `tools/shared/ui.css` (the controls), `tools/shared/src/icons.js` (`ICONS`, `iconSvg`), `tools/shared/src/range.js` (`bindRanges`, `fillRange`), and `tools/requirements/src/requirements.css` (the tool-owned controls that have a catalogue entry: kind card `rq-kind`, trait meter `rq-meter` / `rq-trait`, badge `rq-badge`, anatomy `rq-anatomy`). Used by: Blake and reviewers checking the look; nothing imports it.

## How it works

`index.qmd` loads `../shared/ui.css` and the requirements sheet. The script runs in one of two modes, chosen by the `frame` query parameter:

| Address | Mode |
|---|---|
| `index.html` (no `frame`) | Top page: hides the specimen (`html.sp-top-mode`) and shows two iframes, `./?embed&frame=light` and `./?embed&frame=dark`. Each iframe's height follows the `tool-size` message it posts |
| `?embed&frame=light` or `frame=dark` | One frame: forces its own colour mode (swaps the Quarto colour-scheme stylesheets and the body class, without touching the saved choice, so the other frame keeps its own), hides the site chrome (`html.sp-frame`), labels each section "Light" or "Dark", and posts `{ type: "tool-size", tool: "specimen", height }` to its parent |

```mermaid
sequenceDiagram
  participant T as top page (no frame)
  participant L as iframe light
  participant D as iframe dark
  T->>L: src = ./?embed&frame=light
  T->>D: src = ./?embed&frame=dark
  L-->>T: postMessage tool-size height
  D-->>T: postMessage tool-size height
  T->>T: set each iframe height
```

## What each section shows

Button; Segmented choice and tabs; Field, select, editor, checkbox; Fader in a ruled control grid; Disclosure, section bar, status bar; Toolbar; Tables; Overlay panel on a canvas (an interactive plate demonstration with two faders, Random and Reset); Notes; Menu, tooltip, keys, dialog; Requirement kind card, trait meter, badge, anatomy; Icons (every id in `ICONS`); and the plate roles as swatches (`--plate-*`). A `.st-*` class on a control forces a state (hover, active, focus) so a state can be shown without interaction.

Inputs: none. Output: the page. Colours and fonts come only from roles and tokens (`--role-*`, `--plate-*`, `--ui-*`); the page's own layout rules are the `sp-*` classes at the top of `index.qmd`.

## Run

```
quarto preview tools/specimen/index.qmd
quarto render tools/specimen/index.qmd
```

Rendering while a preview runs terminates the preview (CLAUDE.md). The page is noindex before launch (`tools/_metadata.yml`).

`test/specimen.test.js` checks the page's source against the shared-control rules. The folder has no `run.js`, so CI does
not run it and there is no `quarto run` command for it yet.

## How to extend

A new shared control gets a specimen entry: add a `<section>` with a `.sp-head` and one example of each state (use the `.st-*` classes), in `index.qmd`. A tool-owned control that needs an entry loads its own stylesheet from the page's `css:` list, as the requirements sheet does.
