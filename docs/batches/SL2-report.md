# SL2 report: Slides vs Marp default

Scope: inventory only, no code changes. "Our tool" = `tools/slides/` (marp-core 4.4.0 vendored, one theme `marp-theme.css`).
Hours are rough estimates for one builder, not quotes. "Spot directives" read as Marp local directives (`<!-- _class: x -->`, `_paginate`, `_header`, `_footer`, `_backgroundColor`).

| Feature | MARP default | Our tool | Gap | Est. cost (h) | Risk |
|---|---|---|---|---|---|
| Inline HTML and CSS | Rendered (HTML allowed, CSS in `<style>`) | Marp's default allow-list; no `html` option set (`deck.js:6`). Raw HTML is limited, not fully rendered | Partial | 3 | Medium: enabling HTML needs a sanitiser; export HTML and preview CSP must stay safe |
| Local directives (`_class`, `_paginate`, `_header`, `_footer`, `_backgroundColor`, `_color`) | Full set | Only `layout:` (own handler) and a `paginate: true` snippet. Other `_` directives pass through Marp but no theme classes exist to use them | Partial | 4 | Low |
| Global directives (`theme`, `size`, `paginate`, `header`, `footer`, `style`) | Full set | `size: 4:3` only; no header/footer text; theme fixed | Partial | 3 | Low |
| Selectable, movable, resizable image and text boxes on WYSIWYG | N/A (Marp has no WYSIWYG; PowerPoint-style boxes are a separate tool) | Click a block to edit text; blocks snap to layout regions; images sized by `![w:300]` only; no drag or resize handles | Missing | 20 | High: free position needs a Markdown form (proposed: a `<!-- box -->` directive) and conflicts with layout regions |
| Images: drag and resize on canvas | Markdown only | Markdown `![w:…]` only | Missing | 8 | Medium |
| Default Marp themes (`default`, `gaia`, `uncover`) | Built in | `themeSet.clear()` removes them (`deck.js:86`); one suite theme | Missing | 3 | Low |
| Custom Marp themes (`@theme` CSS) | Loadable | Not loadable; one theme only | Missing | 8 | Medium: validate CSS, keep the suite theme as default |
| Theme builder in left rail | N/A | None; side panes exist (Slides, Insert, Figures) and can host a rail pane | Missing | 12 | Medium: UI scope, colours must come from `themes/` tokens only |
| Essentials: undo/redo, bold/italic/code, reorder, delete, slide list | Via Markdown only | Present (`app.js`, `canvas.js`) | None | 0 | Low |
| Essentials: slide background and colour pick, keyboard nudge | Via directives | Missing | Missing | 6 | Low |
| Presenter notes | Supported | Not supported | Missing | 4 | Low |
| Emoji shortcodes | Supported | Not supported | Missing | 1 | Low |
| Auto-scaling text | Supported | Fixed 1280x720 px, no fit | Missing | 2 | Low |
| PDF export | Marp CLI | Browser print dialog only (static site cannot run marp-cli) | Structural | 0 | None (accepted limit) |
| Maths | Marp's KaTeX/none | Site MathJax 4 | Different by design | 0 | None |

Total for missing and partial rows (excluding structural and different-by-design): about 70 h (range 55 to 95).

## Recommended build order

1. Local and global directives pass-through with theme classes (7 h). Lowest risk; unlocks Blake's spot directives.
2. Default Marp themes restored, custom theme loader with validation (11 h). Needs `themes/` tokens only.
3. Inline HTML with sanitiser (3 h). Do after 1 so classes work.
4. Essentials: background/colour pick, nudge, notes, emoji, auto-scale (13 h).
5. Image drag and resize (8 h).
6. Free-position boxes on WYSIWYG (20 h). Do last; design first.
7. Theme builder in left rail (12 h). Depends on 2.

## Decision for Blake

Free-position boxes: should they be saved as a Markdown directive (keeps Markdown the only source, as now) or should they be dropped, keeping snap-to-layout regions?
