---
title: "Canvas embed test (EMB1.11)"
doc-type: test-plan
repo: blakeaaronroberts.github.io
---

# Canvas embed test

For Blake. In a Canvas test page: HTML editor, paste a snippet, save, view as a student. Report pass or fail per checklist line to the Steward. Prepared from code on branch `emb111`; nothing here was run in Canvas.

URL options (from `_includes/embed.html`, `tools/shared/src/embed.js`, `tools/figure-editor/src/domains.js`):
- `?embed` hides navbar, footer and links that leave the page; own storage under `embed/`.
- `&theme=light` or `&theme=dark` forces colours (only on pages loading `embed.html`; curated embeds ignore it).
- Workbench only: `&domain=digital|system` and `&mode=comb|seq` (digital only). `analog` is a stub and opens the full Workbench.
- The page posts `{type:"tool-size", tool, height}` to its parent. Canvas does not listen, so use the fixed heights below.

## Snippets

### Workbench, Digital, Combinational

```html
<iframe src="https://blakeaaronroberts.github.io/tools/workbench/?domain=digital&amp;mode=comb&amp;embed"
        title="Workbench, Digital, Combinational" width="100%" height="800"
        style="border:1px solid #888" loading="lazy" allowfullscreen></iframe>
```

### Workbench, Digital, Sequential

```html
<iframe src="https://blakeaaronroberts.github.io/tools/workbench/?domain=digital&amp;mode=seq&amp;embed"
        title="Workbench, Digital, Sequential" width="100%" height="800"
        style="border:1px solid #888" loading="lazy" allowfullscreen></iframe>
```

### Workbench, System

```html
<iframe src="https://blakeaaronroberts.github.io/tools/workbench/?domain=system&amp;embed"
        title="Workbench, System" width="100%" height="800"
        style="border:1px solid #888" loading="lazy" allowfullscreen></iframe>
```

### Workbench, full (no domain)

```html
<iframe src="https://blakeaaronroberts.github.io/tools/workbench/?embed"
        title="Workbench, full (no domain)" width="100%" height="800"
        style="border:1px solid #888" loading="lazy" allowfullscreen></iframe>
```

### Schematic Editor

```html
<iframe src="https://blakeaaronroberts.github.io/tools/schematic-editor/?embed"
        title="Schematic Editor" width="100%" height="700"
        style="border:1px solid #888" loading="lazy" allowfullscreen></iframe>
```

### Timing Diagram

```html
<iframe src="https://blakeaaronroberts.github.io/tools/timing-diagram/?embed"
        title="Timing Diagram" width="100%" height="700"
        style="border:1px solid #888" loading="lazy" allowfullscreen></iframe>
```

### Truth Table

```html
<iframe src="https://blakeaaronroberts.github.io/tools/logic/truth-table/?embed"
        title="Truth Table" width="100%" height="700"
        style="border:1px solid #888" loading="lazy" allowfullscreen></iframe>
```

### K-map

```html
<iframe src="https://blakeaaronroberts.github.io/tools/logic/kmap/?embed"
        title="K-map" width="100%" height="700"
        style="border:1px solid #888" loading="lazy" allowfullscreen></iframe>
```

### Boolean Solver

```html
<iframe src="https://blakeaaronroberts.github.io/tools/logic/solver/?embed"
        title="Boolean Solver" width="100%" height="700"
        style="border:1px solid #888" loading="lazy" allowfullscreen></iframe>
```

### Circuit Analyzer

```html
<iframe src="https://blakeaaronroberts.github.io/tools/logic/analyze/?embed"
        title="Circuit Analyzer" width="100%" height="700"
        style="border:1px solid #888" loading="lazy" allowfullscreen></iframe>
```

### Number Systems

```html
<iframe src="https://blakeaaronroberts.github.io/tools/logic/number-systems/?embed"
        title="Number Systems" width="100%" height="600"
        style="border:1px solid #888" loading="lazy" allowfullscreen></iframe>
```

### Block Diagram

```html
<iframe src="https://blakeaaronroberts.github.io/tools/block-diagram/?embed"
        title="Block Diagram" width="100%" height="700"
        style="border:1px solid #888" loading="lazy" allowfullscreen></iframe>
```

### FSM Editor

```html
<iframe src="https://blakeaaronroberts.github.io/tools/fsm-editor/?embed"
        title="FSM Editor" width="100%" height="700"
        style="border:1px solid #888" loading="lazy" allowfullscreen></iframe>
```

### Interface Definition

```html
<iframe src="https://blakeaaronroberts.github.io/tools/interface-definition/?embed"
        title="Interface Definition" width="100%" height="700"
        style="border:1px solid #888" loading="lazy" allowfullscreen></iframe>
```

### Slides

```html
<iframe src="https://blakeaaronroberts.github.io/tools/slides/?embed"
        title="Slides" width="100%" height="700"
        style="border:1px solid #888" loading="lazy" allowfullscreen></iframe>
```

### Simulator (not in Tools menu)

```html
<iframe src="https://blakeaaronroberts.github.io/tools/simulator/?embed"
        title="Simulator (not in Tools menu)" width="100%" height="700"
        style="border:1px solid #888" loading="lazy" allowfullscreen></iframe>
```

### Curated: K-map, majority of three

```html
<iframe src="https://blakeaaronroberts.github.io/embeds/kmap-majority/"
        title="Curated: K-map, majority of three" width="100%" height="640"
        style="border:1px solid #888" loading="lazy" allowfullscreen></iframe>
```

### Theme check (add to any snippet above)

Append `&amp;theme=dark` to the `src`. Example: `https://blakeaaronroberts.github.io/tools/logic/kmap/?embed&amp;theme=dark`.

## Checklist (per snippet unless noted)

Mark PASS or FAIL, with a note on failure.

- [ ] Loads: tool visible, no blank frame, no "refused to connect". PASS / FAIL:
- [ ] Sanitiser: Canvas keeps the iframe after save and reopen (`src` and `height` intact). PASS / FAIL:
- [ ] Allowlist: Canvas admin need not approve the domain. PASS / FAIL:
- [ ] Height: whole tool visible at the given height; no scrollbar trap that blocks scrolling the Canvas page. PASS / FAIL:
- [ ] Resize: narrower window and phone width (Canvas mobile app): still usable. PASS / FAIL:
- [ ] Fonts and maths render (they load from the site). PASS / FAIL:
- [ ] Theme: `&theme=dark` gives dark colours; Canvas dark or high-contrast mode hides no text. PASS / FAIL:
- [ ] Buttons: Export, Copy, Download work (file downloads; clipboard copy works in the frame). PASS / FAIL:
- [ ] Keyboard: Tab enters the frame, focus ring visible, Tab leaves it; Ctrl+C, Ctrl+V, Ctrl+Z act in the tool, not Canvas. PASS / FAIL:
- [ ] Keep: draw, reload Canvas page: work kept, or the "Your edits are not kept." note shows. PASS / FAIL:
- [ ] Safari and Firefox (storage partitioning): repeat Keep. PASS / FAIL:
- [ ] Links: nothing in the frame navigates it or opens another site. PASS / FAIL:
- [ ] Workbench domains: digital comb has no Sequential-only tabs; seq has them; mode selector works; system shows Blocks and Slide. PASS / FAIL:
- [ ] Two Workbench embeds on one page keep separate saved work (digital vs system). PASS / FAIL:
- [ ] Fullscreen: `allowfullscreen` kept; Canvas full-page view works. PASS / FAIL:

If Canvas strips the iframe: try Canvas "Embed Content" or an external-tool link with the URL; report which worked. Plan fallback if all fail: downloadable HTML page (`proposals/emb1-embeddable-plan.md`, D8).

## Not verifiable from code

- GitHub Pages response headers: no `X-Frame-Options` or `Content-Security-Policy` is set in the repo, and Pages gives no way to set them, but live headers were not fetched. Check in the browser Network tab or `curl -I https://blakeaaronroberts.github.io/tools/logic/kmap/`.
- Canvas: whether it strips `<iframe>`, adds `sandbox`, or limits `allow`. The snippets add no `allow` or `sandbox`; clipboard copy may need `allow="clipboard-write"`. This test shows it.
- Canvas domain allowlist (admin external-content whitelist) and the school's CSP `frame-src`.
- Storage in third-party frames (Safari ITP, Firefox, Chrome cookie changes): code detects blocked storage; real behaviour needs a browser test.
- The curated path `https://blakeaaronroberts.github.io/embeds/kmap-majority/` exists only after the post-render build step; confirm it loads first.
- `&theme=` calls Quarto `toggleColorMode`; the EMB1 note says check on first render.
- Simulator embeds by `?embed` but is not in the Tools menu list (`tools/shared/src/tools.js`).
- Heights are guesses: editors send a fixed 640; logic tools grow with output and may need a taller frame.
