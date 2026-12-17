# assets/fonts

Self-hosted fonts for the site look "blueprint" (`themes/blueprint/fonts.html`
holds the `@font-face` rules).

| File | Licence for |
|---|---|
| `Inter-OFL.txt` | Inter 4.0 variable (`InterVariable.woff2`), SIL OFL 1.1 |
| `PlexMono-OFL.txt` | IBM Plex Mono 1.1.0 Latin-1 (`IBMPlexMono-Regular-Latin1.woff2`, `-Medium-Latin1.woff2`), SIL OFL 1.1 |

The font binaries are listed under `vendored` in `scripts/third-party.json`
with their source release and SHA-256. To update one, replace the file, update
that entry and keep its licence text beside it. The figure fonts (STIX Two
Text, Fira Mono) are not here; `themes/okabe-ito/fonts.html` loads them from
Google Fonts.
