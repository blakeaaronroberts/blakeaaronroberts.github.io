# PX1.6 part 1: security review of project ZIP import and export

Report only. Reviewed at origin/main 3596573: `tools/shared/src/zip-read.js`, `tools/shared/src/project.js`,
`tools/slides/src/bundle.js`, `tools/slides/src/app.js` (Open deck, Open folder, preview), `tools/slides/src/deck.js`.
Schematic editor skipped (PX1.3 not landed). No code was changed.

## Verdict

No remote-code or file-write path found. The reader never touches a file system, never inserts imported text as HTML, and
enforces its size limits from declared sizes before it inflates anything. The findings below are hardening and correctness.

## Findings, ranked

1. **Medium: opening an untrusted deck makes network requests (tracking and IP leak).** `app.js` renders imported `deck.md`
   in the preview; Marp passes `![](https://host/x.png)` through unchanged, and the exported HTML CSP allows `img-src https:`
   (`deck.js` `exportHtml`). A shared deck can beacon to a third party when opened or presented. Fix: in the preview iframe
   and the exported HTML, allow `img-src data:` only, or rewrite remote image URLs to a placeholder with a warning in
   `problems`.
2. **Medium (verify): MathJax `\href` in imported markdown.** `app.js` inlines `MathJax.tex2svg` output into slide HTML. The
   preview iframe is sandboxed without `allow-scripts`, so it is inert there. The exported HTML has `script-src 'unsafe-inline'`,
   so a `javascript:` link that survived MathJax would run. MathJax blocks `javascript:` by default; add a test with
   `$\href{javascript:alert(1)}{x}$` through `exportHtml`, and drop `\href`/`\class`/`\style` from the pinned MathJax config.
3. **Low-medium: images are kept byte for byte, so EXIF (GPS, camera, author) in an added JPEG goes into the saved project.**
   `bundle.js` `deckFiles` writes `imageBytes(url)` unchanged; `project.js` `LOCAL_PATH` checks only name, tool, author, date,
   never file contents. CLAUDE.md Privacy covers phone numbers and contacts, not location, but a photo is the likeliest leak.
   Fix: strip EXIF/XMP from JPEG and PNG text chunks on Add images, or warn once per save when found. Also scan `deck.md` and
   source JSON for `LOCAL_PATH` and `@` addresses before export and warn.
4. **Low: `checkProject` reports valid mixed-case files as unlisted.** `project.js` adds `path.toLowerCase()` to `listed` but
   tests `listed.has(n)` with `n` as written, so a listed `deck/images/Fig1.png` is counted in "Not kept: N file(s) not listed".
   Cosmetic, but the message misleads about what a save keeps. Fix: `listed.has(n.toLowerCase())`.
5. **Low: an imported manifest can make the project unsavable.** `bundle.js` `openDeckZip` copies `manifest.name`/`tool`
   (any type, unchecked) into `project`; `buildProject` then throws TypeError, or "looks like a local path" for a value
   such as `C:\x`. The imported deck opens but Save deck fails with an odd message. Fix: in `openDeckZip` keep only strings
   that pass `buildProject`'s checks, else fall back to `"deck"` and report a problem.
6. **Low: `limits` argument is not validated.** `readZip` does `Math.min(limits[k] ?? default, default)`; `NaN` or a string gives
   `NaN` and every comparison against it is false, disabling that limit. Callers pass nothing today. Fix:
   `Number.isFinite(v) && v >= 0 ? Math.min(v, max) : max`.
7. **Low: whole file is read into memory before the 50 MB check** (`app.js` `f.arrayBuffer()` in Open deck, and Open folder
   reads every picked file). Fix: check `f.size` against `ZIP_LIMITS.file` first; cap the folder total.
8. **Info: name rules are enough for in-memory use but not for extraction.** `unsafeNameReason` refuses `..`, `.`, empty
   segments, absolute, drive letter, backslash, NUL. It does not refuse control characters, bidi overrides (names are shown in
   `status.textContent`, so no markup risk, only spoofing), Windows reserved names (`CON`, trailing dot or space), or
   Unicode normalisation collisions (NFC against NFD, which the lower-case duplicate check does not catch). Any future
   "save to folder" or Workbench extraction must re-check these. Also a file `a` and an entry `a/b` are not flagged.
9. **Info: ZIP structure.** EOCD is found by scanning back (last match wins); a stored file that embeds an EOCD signature
   after a trailing comment is a polyglot risk only. Entries may overlap each other; bounded by the 100 MB total of declared
   sizes. Local-header name and sizes are ignored in favour of the central directory (correct). The ratio check is skipped
   at 1 KB or less (fine).
10. **Info: prototype pollution is not reachable.** `JSON.parse` makes `__proto__` an own property; the manifest is read by
    named keys only, never merged or spread into a shared object. `byName`, `out.files`, circuits, waves, images are `Map`s.
    Keep it that way: do not `Object.assign({}, manifest)` or index plain objects by manifest `path`.

## Confirmed good

- Size, count, ratio and total limits are checked from the central directory before inflating; a lying header is caught
  because the declared size is the inflate cap, then size and CRC-32 must match. Stored entries need `csize === usize`.
- Encrypted (bit 0, bit 6), multi-disk, ZIP64, unknown method, nested archives, truncated tail, bad UTF-8 names: refused.
- Duplicate and case-colliding names refused (zip-read and manifest). Hash and byte length checked for every listed file;
  `derived` files are never read back; unknown roles are skipped and reported.
- Imported SVG is shown only as `<img src="data:image/svg+xml">` or a CSS background, so its script cannot run; imported
  circuits are redrawn by `figureSvg`, not inserted. Raw HTML in markdown stays at Marp's default allow-list. Preview iframe
  has no `allow-scripts`. Names in `Not used:` messages are set with `textContent`.
- Exports carry no clock, machine name or path; `author` and `date` only if typed; `NEVER_EXPORTED` covers report-author,
  private theme, tour flag and send key. `STORAGE_KEYS` reads named keys only. `history` is off by default.
  Check before PX1.3 wires `figure-editor/options` (`settings`) that it holds no name or path.

## Fuzz list (for a follow-up test file, not written here)

- EOCD: comment length larger than the file; two EOCD signatures; EOCD inside a stored entry's data; count 0; count
  mismatch between disk and total; dirAt + dirSize equal to eocd; dirAt pointing into an entry.
- Central entries: name length past the directory; extra and comment lengths huge; two entries pointing at one local header;
  local offset into the directory; local name differing from central; data-descriptor flag (bit 3) with zero sizes.
- Names: `a/../b`, `./a`, `a//b`, `a/`, `A`/`a`, `K` (Kelvin)/`k`, NFC/NFD `é`, `CON.txt`, `a.`, `a `, control characters,
  U+202E, a 65535-byte name, a file `a` plus `a/b`.
- Sizes: usize 0 with csize large; usize 1025 with csize 1; usize at exactly 20 MiB; sum of entries at exactly 100 MiB; deflate
  data that expands to usize plus 1; truncated deflate; trailing bytes after the deflate end; CRC off by one; stored with
  csize not equal usize; 500 and 501 entries.
- Manifest: `__proto__`, `constructor`, `toString` as file path or key; `files` with `null`, number, nested array; `bytes`
  as `1.5`, `-1`, `"1"`, `1e999`; `sha256` upper case or 63 characters; `name`, `tool`, `author` as object, number, local path;
  `format` as `"project/0.1\n"`, `"project/00.1"`, `"project/0.1.0"`; a 10 MB manifest; BOM at start; duplicate JSON keys.
- Deck: `deck.md` invalid UTF-8; `deck/images/x.svg` with `<script>` and `onload`; image named `a"b.png`, `a).png`, `<b>.png`;
  `sources/x.json` that is valid JSON but not a circuit; markdown with `![](https://t.example/p.gif)`, `<img onerror>`,
  `[x](javascript:...)`, `$\href{javascript:...}{x}$`, `$\require{...}$`; a JPEG with GPS EXIF round-tripped through save.
- Round trip: open then save must not change `before`/`after` bytes, must not add `project.json` fields it did not read.
