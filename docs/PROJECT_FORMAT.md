---
title: "Project file format"
doc-type: reference
status: draft
updated: 2026-12-29
---

# Project file format (`project/0.1`)

Draft. Facts are from `tools/shared/src/project.js`, `zip-read.js` and `zip-write.js`, and from
`docs/batches/PX1.4.md`, `PX1.5.md`, `PX1.6.md` and `M2.md`. Where this page and the code disagree, the code wins.

## What it is

A project is one ZIP. Its first entry is `project.json` (the manifest); the other entries are the files the manifest lists.
The format is `project/0.1` (`FORMAT_MAJOR` 0, `FORMAT_MINOR` 1). Each part keeps its own format and its own loader; the
project reader only checks and hands over bytes.

## Manifest

`project.json` is pretty-printed JSON with these fields.

| Field | Meaning |
|---|---|
| `format` | `"project/<major>.<minor>"` |
| `tool` | The writing tool; `"workbench"` unless the caller passes another (Slides writes `"slides"`) |
| `name` | Required, non-empty text |
| `author`, `date` | Written only if the person typed them |
| `files` | List of `{ path, role, bytes, sha256 }`; `sha256` is 64 lower-case hex digits |

No clock, machine name or local path is ever written. `name`, `tool`, `author` and `date` must be text and must not look
like a local path (`C:\`, `/Users/`, `/home/x`), on write and on read.

## Roles

`circuit`, `timing`, `truth`, `simulator`, `settings`, `history`, `deck`, `source`, `image`, `diagram`, `fsm`, `requirements`, `docgen`, `derived`. A `derived`
file (figures, report, code, data) is written for reading and never read back. The Workbench's part files are
`circuit.json`, `timing.json`, `truth-table.json`, `simulator.json`, `settings.json`, `history/saves.json` (`history` only when
asked for), `diagram.json` (`diagram`, the Block Diagram), `fsm.json` (`fsm`, see below), `requirements.json`
(`requirements`), `document.json` (`docgen`, the Doc Generator) and `layout.json` (role `settings`, how the panes are
arranged). A deck uses `deck/deck.md` (`deck`),
`deck/sources/` (`source`) and `deck/images/` (`image`).

### The FSM part (`fsm.json`, SHELL1.11)

- Role `fsm`, file `fsm.json`, content `fsm/0.1` text (plain JSON, pretty-printed). It is written only when a machine is drawn:
  a machine with one state and no transitions is not carried (no `fsm.json`).
- Writing: the Workbench stores the FSM Editor's own file in browser storage; the host's codec (`figure-editor/src/fsmcodec.js`,
  passed to `projectParts` as `fsmFromStored`) turns that stored file into `fsm/0.1` text. Text already in `fsm/0.1` passes as it is.
- Opening: `reviewProject` reads `fsm.json` only when the host passes its codec (`fsmCodec`); without it the file is skipped and
  named, not opened. `applyProject` writes it back to storage through `fsmCodec.toStored`.
- Older ZIPs have no `fsm.json`; they open unchanged (the part is optional).
- Storage key: `figure-editor/fsm-editor/fsm` (under the host prefix). The FSM is a Workbench module shown in the Digital
  Sequential domain. The Block Diagram (`diagram`) and the Interface Definition each keep their own document; the interface set is not a part of the project ZIP.
- Not the same as the FSM Editor's own export: the FSM Editor's standalone ZIP (`tools/fsm-editor/src/config.js`) also holds a
  `fsm.json`, with role `source`, plus `fsm-layout.json` (role `diagram`). The Workbench writes role `fsm`.

## Browser-storage keys carried

`STORAGE_KEYS` lists the named keys a project reads: `figure-editor/autosave`, `timing-diagram/source`,
`figure-editor/truth-table:{id}`, `figure-editor/simulator/scenario/{id}`, `figure-editor/options`, `figure-editor/saves`, `figure-editor/block-diagram/source` (`diagram`) and `figure-editor/fsm-editor/fsm`
(`fsm`, SHELL1.11). Both are in the `STORAGE_KEYS` table of `tools/shared/src/project.js`.
Nothing else is read, never a sweep of storage. `NEVER_EXPORTED`: `timing-diagram/send`, `figure-editor/tour-seen`,
`figure-editor/private-theme`, `figure-editor/report-author`.

## Writing

`buildProject({ name, files, author, date, tool })` checks every name, refuses `project.json`, duplicates and unknown
roles, hashes each file, and writes stored (uncompressed) entries with `zipStore`. The same input gives the same bytes.

## Reading

`openProject(bytes)` runs `readZip` then `checkProject`. It never throws for a bad file; `problems` say why.

- Fatal (`ok` false): `no-manifest`, `bad-manifest`, `format-unknown`, `format-newer`, `unsafe-name`, `duplicate`,
  `missing-file`, `hash-mismatch`, and the `zip-*` codes from `readZip`.
- Per part: an unknown role is `skipped` and named; a `derived` file is `ignored`.
- A newer minor version (`newer-minor`) opens; an older minor (`older`) opens.
- `unlisted` holds ZIP entries the manifest does not list; they are not kept.

## ZIP rules (`zip-read.js`)

Limits (`ZIP_LIMITS`): 50 MB archive, 500 entries, 20 MB per entry, 100 MB expanded, ratio 100 per entry. Checked from the
central directory before inflating. Refused: encrypted, multi-disk, ZIP64, unknown method, nested archives, truncated
files, bad names. Names compare by `nameKey` (NFC, lower case). `unsafeNameReason` refuses empty, NUL, backslash,
absolute, drive letter, control and bidi characters, `.` and `..` segments, a trailing dot or space, and Windows
reserved names. Methods read: stored and deflate (`DecompressionStream`).

## Who uses it

- Workbench export (PX1.2, PX1.4): `tools/schematic-editor/src/projectfiles.js`, `export-dialog.js`.
- Workbench open (PX1.3): `projectimport.js`.
- Slides open and save (PX1.5): `tools/slides/src/bundle.js` keeps the project's other files and writes them back unchanged.
- Workbench "Slides (Markdown)" export (M2.7): `slidedeck.js`.
- Workbench FSM part (SHELL1.11): `projectfiles.js` (`projectParts`, `fsmText`), `projectimport.js` (`reviewProject`,
  `applyProject`, the `fsm` reader), codec in `tools/figure-editor/src/fsmcodec.js`.

## Known gaps (PX1.5, PX1.6)

- Slides does not write back unlisted files or files with an unknown role, and drops unknown manifest fields on save.
- PX1.6 part 1 (`docs/batches/PX1.6.md`) lists security findings against an earlier state of the code. Some are fixed (the
  README of `tools/shared` says so for limits and names); check the code before relying on any of them.
