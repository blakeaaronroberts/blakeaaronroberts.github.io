# assets/wavedrom

| File | What it is |
|---|---|
| `lecture.js` | A restyled copy of the WaveDrom 3.7.0 default skin (`skins/default.js`): colours, line weights and font families changed; the drawing parts are WaveDrom's own. MIT licence, notice at the top of the file |

## Use

`_includes/wavedrom.html` loads, in this order: the default skin, then
`lecture.js` (it overrides `WaveSkin.default`), then WaveDrom 3.7.0, then calls
`WaveDrom.ProcessAll()` on load. The page writes
`<script type="WaveDrom">{ signal: [...] }</script>` inside a raw HTML block.
Both CDN scripts carry integrity hashes from `scripts/third-party.json`.

The skin must name only the figure fonts; `tools/schematic-editor/test/wavedrom-skin.test.js` checks that.
