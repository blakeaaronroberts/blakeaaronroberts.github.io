# Third-party attribution

Libraries and fonts the site and its tools load or bundle, with the version, licence and where each is loaded from.
Source of truth: `scripts/third-party.json` (CDN scripts and vendored files, with their SHA-384 or SHA-256 hashes)
and `assets/fonts/README.md` (font files and licence texts). Update those first, then this file.
"to confirm" marks a licence that those files do not state.

## Scripts loaded from a CDN

Each script is pinned to an exact version and carries an integrity hash (`scripts/sri.js`).

| Library | Version | Licence | Loaded from |
|---|---|---|---|
| MathJax, with the `@mathjax/mathjax-stix2-font` package | 4.1.3 | to confirm | `cdn.jsdelivr.net/npm/@mathjax/mathjax-stix2-font@4.1.3/` (`tex-mml-chtml-mathjax-stix2.js`, `tex-mml-svg-mathjax-stix2.js`) |
| DigitalJS | 0.14.2 | to confirm | `unpkg.com/digitaljs@0.14.2/dist/main.js` |
| WaveDrom | 3.7.0 | to confirm | `cdnjs.cloudflare.com/ajax/libs/wavedrom/3.7.0/` (`wavedrom.min.js`, `skins/default.js`) |

## Bundled into the repository

| Library | Version | Licence | Where it lives |
|---|---|---|---|
| `@marp-team/marp-core`, with its dependencies | 4.4.0 | MIT | `tools/slides/src/third_party/marp/marp.js`, built by `tools/slides/scripts/build-marp.js`; licences in `tools/slides/NOTICES.md` |

## Fonts (self-hosted)

All four are licensed under the SIL Open Font License 1.1. Licence texts sit beside the files in `assets/fonts/`.

| Font | Version | Licence | Files | Used by |
|---|---|---|---|---|
| Inter | 4.0 variable | SIL OFL 1.1 (`assets/fonts/Inter-OFL.txt`) | `InterVariable.woff2` | Blueprint site look (`themes/blueprint/fonts.html`) |
| STIX Two Text | v18 variable | SIL OFL 1.1 (`assets/fonts/STIXTwo-OFL.txt`) | `STIXTwoText-Var-*.woff2`, `STIXTwoText-Italic-Var-*.woff2` | Figures (`themes/okabe-ito/fonts.html`) |
| Fira Mono | v16 | SIL OFL 1.1 (`assets/fonts/FiraMono-OFL.txt`) | `FiraMono-{400,500,700}-{latin,latin-ext,greek}.woff2` | Figures (`themes/okabe-ito/fonts.html`) |
| IBM Plex Mono | 1.1.0 | SIL OFL 1.1 (`assets/fonts/PlexMono-OFL.txt`) | `IBMPlexMono-Regular-Latin1.woff2`, `IBMPlexMono-Medium-Latin1.woff2` | to confirm (`assets/fonts/README.md` names the blueprint look; the rules are in `themes/blueprint/fonts.html`) |

The font binaries are listed under `vendored` in `scripts/third-party.json` with their source release and SHA-256.
