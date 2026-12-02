# F22.1 plan: SystemVerilog in the Figure Editor

Status: **draft, waiting for Blake's OK.** Written by the site builder, 2026-11-24. Plan only; no product code, no commits.
Reads: circuit-model `model-v0.11.0` (C11.1, `circuit/0.4`), `DECISIONS.md` there (2026-11-20 and 2026-11-23 entries), `proposals/engine-memo.md`.

## 1. Recommendation in five lines

1. **Pin `model-v0.11.0`** and teach the editors `circuit/0.4`: keep `modules` untouched, accept `params.module` on a block, write 0.4 only when `modules` exists.
2. **Import runs in the browser, in two stages.** Release 1 uses slang alone (1.5 MB gzipped) for structural code. Behavioural code (`always_comb`, `always_ff`) needs the Yosys engine (about 18 MB gzipped) and comes in release 2, after slang-only is proven on the real site.
3. **The JSON route stays too.** The editor's Open already takes a circuit file; with 0.4 support it opens the importer's command-line output, so nothing waits on the browser work.
4. **One thing needs circuit-model first:** a browser engines adapter (today `import/sv/engines.mjs` is Node and Deno only; its header says "the browser loader comes later"). I recommend circuit-model writes it, as a small step before the editor's import panel (section 4).
5. **Release 1 shows:** an Import panel (paste or open `.sv`, pick the top module), the schematic with instances as labelled blocks, and errors with line numbers. It does not yet open a block, export, or drive the Timing pane (F22.2 to F22.4).

## 2. What GitHub Pages does with a `.wasm` file (tested)

Our site has no `.wasm` file yet, and I did not publish a test (no pushes or new repositories without Blake's say-so). Instead I fetched a real `.wasm` from another site served by GitHub Pages (`Server: GitHub.com`), asking with `curl` for gzip and for identity.

| File (served by GitHub Pages) | Request | Result |
|---|---|---|
| `mbbill.github.io/JSC.js/demo/jsc.wasm`, `Content-Type: application/wasm` | `Accept-Encoding: gzip, br` | `Content-Encoding: gzip`, 1,553,384 bytes (no brotli, though offered) |
| same file | `identity` | 5,199,336 bytes |
| `mdn.github.io/webassembly-examples/js-api-examples/simple.wasm` (83 bytes) | gzip | not compressed (too small to matter) |

So: **GitHub Pages compresses `.wasm` on the fly with gzip, about 3.3 to 1 on that file.** Limits of this test:

- One file, 5 MB. I could not test our 75 MB `yosys.core.wasm`; there may be a size ceiling for on-the-fly compression, and Pages documents none. Do not rely on it.
- `sql.js.org` also served a gzipped `.wasm`, but it sits behind Cloudflare, so it says nothing about Pages and I left it out.
- Pages answers `Cache-Control: max-age=600`, so a returning visitor revalidates every 10 minutes (a cheap 304 when unchanged). Pages cannot set headers, so there is no COOP/COEP and no `SharedArrayBuffer`; that is why slang is built without threads and `read_slang` runs with `--threads 1`. Both are already so.

**Consequence for the 19.5 MB figure** (C11.0): it holds if the browser receives gzip. Two ways to get that:

- *Pre-gzipped files* (circuit-model's C11.0b decision): no reliance on the host. slang already ships this way (`slang.wasm.gz`, loaded by our own adapter). **YoWASP does not allow it as shipped:** its `bundle.js` fetches `yosys.core.wasm` and `yosys-resources.0.tar` itself at import time (`fetch(new URL("./yosys.core.wasm", import.meta.url))`, through `globalThis.fetch`). Using `.wasm.gz` would need a small shim that redirects those URLs and decompresses with `DecompressionStream`, or patching the bundle. That shim is untested; it is release 2's first task.
- *Plain `.wasm` and trust Pages' gzip:* works for slang (4.7 MB, proven by the 5 MB test). For the 75 MB file it is unproven.

Release 1 (slang only) does not depend on the unknown: use the pre-gzipped `slang.wasm.gz` and decompress in the browser, so no host behaviour matters. (I did not test how Pages labels a `.gz` file; the F22.1b browser check will show whether it adds a second encoding, and the adapter can handle either.)

## 3. How the editors pin and read `circuit/0.4`

**Today.** `tools/schematic-editor/MODEL_PIN.json` pins `model-v0.9.0` (commit `c57e690`, schema `circuit/0.3`, reads 0.2 and 0.3). `tools/shared/scripts/copy-model.js` copies the simulator and the validator from that tag into `tools/shared/src/sim/` and `tools/shared/test/model/` (with MANIFEST hashes). The logic tools pin their own newer tag (`model-v0.10.0`) in a separate set; that stays.

**What breaks if we only bump the pin** (read from the code):

- `doc.js:906` refuses any schema other than 0.2 and 0.3.
- `doc.js:828` (`ORDER.top`) and the `only()` check reject an unknown top-level field, so `modules` is refused.
- `block.js:55` rejects any block param outside `shape, w, h, label, pins`, so `params.module` is refused.
- The pinned `simulate.mjs` at v0.11.0 imports `./flatten.mjs`, which `copy-model.js` does not copy today.

**Changes (all in F22.1, tests first):**

1. `copy-model.js`: default `--ref model-v0.11.0` for the editors' set; add `sim/flatten.mjs`; refresh the schema, validators and fixtures. `MODEL_PIN.json`: tag `model-v0.11.0`, commit `7cc774abaf659db4966e58a5ce68347d72092707`, schema `circuit/0.4`, `reads` `["circuit/0.2","circuit/0.3","circuit/0.4"]`, `schema_sha256` `ec734d9c1da2b36c3c43b1c2391192010e9c130f35ce8c71f0c483f7776ab0dc`, plus a `uses` line for `modules` and the SystemVerilog importer. (Note: circuit-model `main` is one commit past the tag, a workflow fix; the pin is the tag.)
2. `doc.js`: read 0.4; keep `modules` as an opaque object in memory (`doc.modules`), written back unchanged and in its place in the key order; write `circuit/0.4` only when `modules` is non-empty, otherwise the existing 0.2 or 0.3 rule. No editing of module bodies in release 1.
3. `block.js`: allow `params.module` (a string id) and carry it through; the block's pins stay exactly the module's port ids (the importer writes them).
4. `simlevels.js`: pass `modules` into the simulator so calculated levels work on a hierarchical import (the simulator flattens). **Check, do not assume:** I have not read how `simlevels.js` builds its input.
5. Tests: a 0.4 file from circuit-model's `examples/sv_demo.json` round-trips byte for byte; every file the editor writes validates against the pinned 0.4 schema in `tools/shared/test/model/`; an unknown schema (`circuit/0.5`) is still refused with the readable message; a 0.3 file saved without `modules` stays 0.3.

Older editors (and any 0.3-only reader) refuse a 0.4 file with the schema message; that is the format's rule, not a bug.

## 4. Browser or JSON: the decision and what it costs

**Browser import (recommended, staged).** Pasting SystemVerilog and seeing a schematic is the point of F22.1 ("paste or open a .sv file"), and JSON-only needs a command line, which students and Blake's slides workflow should not need.

What exists: `import/sv/index.mjs`, `map.mjs`, `import/layout.mjs` are plain JavaScript with no Node calls. What does not: `engines.mjs` uses `node:fs`, `node:zlib` and `import("@yowasp/yosys")`, and `importSystemVerilog` imports it directly.

Needed from circuit-model (proposed step **C11.1b**, small, with its own tag, say `model-v0.12.0`):

- a browser engines module: `fetch` the `.wasm.gz`, decompress with `DecompressionStream("gzip")`, `WebAssembly.compile`, same slang calls and same diagnostics parser as the Node one, so the two cannot drift;
- `importSystemVerilog(files, { top, engines })` takes the engines as an argument (Node's by default);
- `top` optional (slang picks the uninstantiated module), so the panel need not guess a top from the text;
- a test that runs the 9 importing and 16 refused fixtures through the browser module in headless Chrome and compares with the Node result.

If Blake prefers not to wait for circuit-model, the alternative is a thin adapter in the site (about 40 lines, `tools/shared/src/`), but it copies the diagnostics parser and the slang argument list, which the VISION rule "no module imports another's code" and the memo's "keep the adapter thin" argue against. I recommend circuit-model owns it.

The site gets the importer the usual way: `copy-model.js` gains a third set (importer files, `layout.mjs`, `third_party/slang/slang.mjs`, `slang.wasm.gz`, `third_party/NOTICES.md`) with hashes in a MANIFEST. `slang.wasm.gz` (1.5 MB) is committed to the site repo; `NOTICES.md` is served beside it and linked from the panel.

**Where the work runs.** In a Web Worker, not on the page: slang runs synchronously, pasted text is untrusted, and a huge generate loop would otherwise freeze the tab. The page starts it on Import, gives it 20 seconds, then terminates it and reports "took too long". Input is capped (proposal: 200 KB total). The importer already limits file names to letters, digits, `_`, `.`, `-` and writes only to slang's in-memory filesystem.

**JSON route.** Needs only section 3. It also remains the escape hatch if the browser build misbehaves. Releasing it first is possible (one step, no circuit-model work), but it does not answer "paste a module".

**Release 2: behavioural code.** YoWASP (`@yowasp/yosys` 0.71.1284, pinned by integrity hash; 74.9 MB raw, about 17 MB gzipped, plus 0.9 MB for resources). Open choices, decided when release 2 is planned:

- Commit the `.gz` files (17 MB in public git history per version, no network in CI) or fetch at CI from npm at the pinned integrity (small repo, adds an npm step to the site workflow, which touches F25's CI gates).
- The fetch shim from section 2, or Pages' own gzip, whichever the headless test shows works.
- Time: C11.0 measured slang in Deno (5 to 84 ms per design). Yosys in a browser is unmeasured; the Worker is required for it.

Until release 2, a module with `always_*` is reported as a problem with its line ("behavioural code needs the synthesis engine, not in this release"), the same way the importer's other refusals are shown.

## 5. What the first release shows

**In (F22.1):**

- A toolbar button **Import SystemVerilog**: a panel with a text area (paste), **Open .sv** (one or more files, read locally, never uploaded), and a **Top module** field (default: automatic).
- **Import** places the result as the figure: the importer's own layout (logic array for fully combinational bodies, left to right with auto-routed wires for the rest), then Blake tidies by hand. It replaces the current figure after a confirm, and one Undo restores the previous one. (Inserting into an existing figure is a later option; say if you want it in release 1.)
- Instances of other modules are labelled blocks showing the module name. To see a module's inside in release 1, set it as the top module (a list of the modules found fills the **Top module** choice after the first run). Opening a block in place is F22.2.
- **Problems list:** every entry as `file:line:column construct: message`; clicking an entry selects that line in the text area. The importer refuses rather than guesses (inout, arithmetic, `#` delays, async reset and the others in circuit-model's DECISIONS), and each refusal is shown the same way.
- Calculated levels work on the imported design (needs the check in section 3, item 4).
- The panel links to the third-party notices.

**Not in release 1:** opening or editing a module's body (F22.2); export to `.sv` and the round trip (F22.3); testbench, scenario and Timing pane (F22.4, and circuit-model C11.2 is still open); behavioural code (release 2); paste into an existing figure.

## 6. Tests and checks

Written first and failing, then the code:

1. Pin and 0.4 read/write (section 3, item 5).
2. Importer through the pinned copy in Deno, slang only: the structural fixtures give the same circuit as circuit-model's own output (compare to the copied examples); the refused fixtures give the same problem lines.
3. Panel logic without the DOM: input cap, timeout message, problem list to text-area ranges.
4. Browser check (headless Chrome, existing `test/browser` harness): import `full_adder`-style text from the page, screenshot the placed schematic; import a file with an error and check the reported line; measure bytes received for `slang.wasm.gz` over the real HTTP server and, after deploy, over Pages (this is the first test on our own host; I will report the number).
5. Privacy scan and the licence line in `DECISIONS.md` for slang and the NOTICES file (MIT and the bundle's list). The IEEE `vpi_user.h` flag stays with the IP Inspector; nothing shipped contains standard text.

Render and screenshot cadence follows CLAUDE.md: one render after all edits, one screenshot per changed page.

## 7. Steps after Blake's OK

| Step | What | Needs |
|---|---|---|
| F22.1a | Pin `model-v0.11.0`, `circuit/0.4` read/write, `modules` kept, block `module` param, tests; Open takes the importer's JSON. **Review stop:** open `examples/sv_demo.json` | nothing new |
| (circuit-model) C11.1b | Browser engines adapter, injectable engines, optional `top`, browser parity test, tag | Blake names the batch there |
| F22.1b | Import panel, Worker, problem list, slang-only; deploy and report Pages' real transfer size. **Review stop** | C11.1b tagged |
| F22.1c | Behavioural code: YoWASP shipping choice, shim or Pages gzip, timing in the browser | after F22.1b, Blake's choices in section 4 |

## 8. Decisions for Blake

1. **Browser adapter owner:** circuit-model (C11.1b, recommended) or a thin copy in the site?
2. **Release 1 without behavioural code**, YoWASP in F22.1c? (Course examples that use `always_ff` will not import until then.)
3. **Web Worker with a 20 second limit and a 200 KB input cap**, as above?
4. **Import replaces the figure** (confirm, one Undo) in release 1, or also offer inserting?
5. **F22.1a first** (the JSON route and 0.4 support), so something works while C11.1b is written?

## Discrepancies to report

- The handoff row for F22 says import runs in the browser "only if the C11.0 spike passes". It passed, but the pass line (under 25 MB) depended on gzip that the spike never checked; this plan checks it (section 2) and finds YoWASP cannot be pre-gzipped without a shim.
- circuit-model's `import/README.md` documents the importer as "Node and Deno"; the browser loader is not there yet.
- `git status` in the site repository shows an untracked `tools/logic/truth-table/` (not from this task; left alone).
