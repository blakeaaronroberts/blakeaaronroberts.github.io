# assets/fonts

Self-hosted fonts for the site look "blueprint" (`themes/blueprint/fonts.html`
holds the `@font-face` rules).

| File | Licence for |
|---|---|
| `Inter-OFL.txt` | Inter 4.0 variable (`InterVariable.woff2`), SIL OFL 1.1 |
| `PlexMono-OFL.txt` | IBM Plex Mono 1.1.0 Latin-1 (`IBMPlexMono-Regular-Latin1.woff2`, `-Medium-Latin1.woff2`), SIL OFL 1.1 |
| `FiraMono-OFL.txt` | Fira Mono v16 (`FiraMono-{400,500,700}-{latin,latin-ext,greek}.woff2`), SIL OFL 1.1 |
| `STIXTwo-OFL.txt` | STIX Two Text v18 variable (`STIXTwoText-Var-*.woff2`, `STIXTwoText-Italic-Var-*.woff2`), SIL OFL 1.1 |

The font binaries are listed under `vendored` in `scripts/third-party.json`
with their source release and SHA-256. To update one, replace the file, update
that entry and keep its licence text beside it. The figure fonts (STIX Two
Text, Fira Mono) are here too, with `themes/okabe-ito/fonts.html` holding their rules.
