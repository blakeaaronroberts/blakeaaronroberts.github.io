# Third-party attribution

Libraries and fonts the site and its tools load or bundle, with the version, licence and where each is loaded from.
Source of truth: `scripts/third-party.json` (CDN scripts and vendored files, with their SHA-384 or SHA-256 hashes)
and `assets/fonts/README.md` (font files and licence texts). Update those first, then this file.
"to confirm" marks a licence that those files do not state.

## Scripts loaded from a CDN

Each script is pinned to an exact version and carries an integrity hash (`scripts/sri.js`).

| Library | Version | Licence | Loaded from |
|---|---|---|---|
| MathJax, with the `@mathjax/mathjax-stix2-font` package | 4.1.3 | Apache-2.0 (`DECISIONS.md`, 2026-11-20) | `cdn.jsdelivr.net/npm/@mathjax/mathjax-stix2-font@4.1.3/` (`tex-mml-chtml-mathjax-stix2.js`, `tex-mml-svg-mathjax-stix2.js`); its speech worker from `cdn.jsdelivr.net/npm/mathjax@4.1.3/sre` |

## Bundled into the repository

| Library | Version | Licence | Where it lives |
|---|---|---|---|
| `@marp-team/marp-core`, with its dependencies | 4.4.0 | MIT | `tools/slides/src/third_party/marp/marp.js`, built by `tools/slides/scripts/build-marp.js`; licences in `NOTICES.md` beside it |
| WaveDrom, with its default skin | 3.7.0 | MIT (`LICENSE` beside it) | `assets/vendor/wavedrom-3.7.0/`; the restyled skin `assets/wavedrom/lecture.js` carries the same notice |
| DigitalJS, with the packages it bundles | 0.14.2 | BSD-2-Clause (`LICENSE` beside it; bundled notices in `*.LICENSE.txt`) | `assets/vendor/digitaljs-0.14.2/` |
| `@yowasp/yosys` (Yosys with yosys-slang, WebAssembly) | 0.71.1284 | ISC, with the components in `tools/shared/src/sv/third_party/NOTICES.md` | `tools/shared/src/sv/third_party/yowasp/`, fetched only when behavioural SystemVerilog is imported |
| slang (WebAssembly build) | see its README | see `tools/shared/src/sv/third_party/NOTICES.md` | `tools/shared/src/sv/third_party/slang/`, a pinned copy from circuit-model |
| IEEE citation style | as copied | CC BY-SA 3.0 (the file's own `rights` line) | `_csl/ieee.csl` |
| Information Hub demo | DEMO5 | see `infohub/THIRD-PARTY-NOTICES.txt` | `infohub/` |

## Fonts (self-hosted)

All four are licensed under the SIL Open Font License 1.1. Licence texts sit beside the files in `assets/fonts/`.

| Font | Version | Licence | Files | Used by |
|---|---|---|---|---|
| Inter | 4.0 variable | SIL OFL 1.1 (`assets/fonts/Inter-OFL.txt`) | `InterVariable.woff2` | Blueprint site look (`themes/blueprint/fonts.html`) |
| STIX Two Text | v18 variable | SIL OFL 1.1 (`assets/fonts/STIXTwo-OFL.txt`) | `STIXTwoText-Var-*.woff2`, `STIXTwoText-Italic-Var-*.woff2` | Figures (`themes/okabe-ito/fonts.html`) |
| Fira Mono | v16 | SIL OFL 1.1 (`assets/fonts/FiraMono-OFL.txt`) | `FiraMono-{400,500,700}-{latin,latin-ext,greek}.woff2` | Figures (`themes/okabe-ito/fonts.html`) |
| IBM Plex Mono | 1.1.0 | SIL OFL 1.1 (`assets/fonts/PlexMono-OFL.txt`) | `IBMPlexMono-Regular-Latin1.woff2`, `IBMPlexMono-Medium-Latin1.woff2` | Blueprint site look, for values (`themes/blueprint/fonts.html`) |

The font binaries are listed under `vendored` in `scripts/third-party.json` with their source release and SHA-256.

## Development only

Run by hand on a developer's machine. Never part of the site or its build.

| Package | Version | Licence | Used by |
|---|---|---|---|
| `playwright-core` | 1.66.1 | Apache-2.0 | `scripts/browser/` |
| `@axe-core/playwright`, `axe-core` | 4.14.1 | MPL-2.0 | `scripts/browser/` (accessibility checks) |
| Lychee | 0.25.0 | Apache-2.0 | `scripts/link-check.js`; installed separately |
