# assets/vendor

Third-party libraries served by this site, unedited, each in a folder named
with its version. Self-hosted since batch F26 (2026-12-28); before that they
came from a CDN.

| Folder | What it is | Licence | Loaded by |
|---|---|---|---|
| `wavedrom-3.7.0/` | WaveDrom from npm: `wavedrom.min.js` and the default skin `skins/default.js` | MIT (`LICENSE`) | `_includes/wavedrom.html` |
| `digitaljs-0.14.2/` | DigitalJS from npm `dist/`: `main.js` and its chunks `285.main.js`, `821.main.js` | BSD-2-Clause (`LICENSE`); notices of the packages inside it in `*.LICENSE.txt` | `_includes/digitaljs.html` |

## Rules

- Never edit a file here. `scripts/test/selfhost.test.js` checks the hashes of
  `main.js`, `wavedrom.min.js` and the default skin, and that each licence is
  present; it runs in CI. The two DigitalJS chunks are not hash-checked.
- `scripts/colour-lint.js` and the privacy scan skip this folder.
- To restyle WaveDrom, edit `assets/wavedrom/lecture.js`, not this copy.

## Update

Add the new version as a new folder with its licence, change the paths in the
include, update the hashes in `selfhost.test.js`, the `vendored` entry in
`scripts/third-party.json` and the row in `THIRD_PARTY.md`, then delete the old
folder.
