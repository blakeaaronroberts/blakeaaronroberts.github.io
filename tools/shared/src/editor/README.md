# Shared editor core

Parts any editor can use. Imports nothing outside `tools/shared/`. Draft.

- `typeset.js`: TeX from label text (`texOf`), MathJax SVG to outlined path nodes (`parseTypeset`), the pinned MathJax
  loader (`loadMathJax`, browser only), `typesetAll(needed, cache)`, and `createTypesetQueue({ needed, cache, redraw })`
  (one run at a time, reruns if asked again). Moved from the Schematic Editor (EC1.1); its `labels.js` and `mathjax.js`
  re-export.
- `xml.js`: small XML reader and writer (`parseXml`, `attr`, `writeXml`, `walk`). No DOM.
- `camera.js`: `createCamera(svg, {onApply, scale, margin})` gives `cam` (centre, units per pixel), `applyCamera`, `toWorld(evt)`,
  `zoomAt(factor, evt)` (clamped 0.004 to 1), `panBy`, `fit(box, {cover})` (the cover element, such as a flyout, is passed in),
  `isFitted`, `refit`; `WHEEL_FACTOR` (1.15). World units are the tool's. Moved from the Schematic Editor `view.js` (EC1.3).
- `selection.js`: `defineSelection(kinds)` gives pure `none`, `total`, `has`, `only` (click), `toggle` (Shift), `union` (box add),
  `prune(sel, live)` and `equal` over `{kind: [ids]}`. The tool declares its kinds. Moved from the Schematic Editor `app.js` (EC1.4).
- `gesture.js`: `createGesture({history, getDoc, setDoc})` with `begin(kind, base, ctx)`, `preview(next)`, `end()` (ONE
  `history.push(base)` only if the document changed) and `cancel()` (restores base). Base `null` is a drag that never writes the
  document (pan, box). Helpers: `panDelta`, `boxRect`, `moveDelta`, `resizeDeltas`, `exceeds`. Schematic move, box, pan and
  resize run through it; its segment and wire-end drags are its own gestures on the same begin/end contract (EC1.4).

Run: `quarto run tools/shared/test/run.js` (`typeset`, `camera`, `selection`, `gesture` tests).
