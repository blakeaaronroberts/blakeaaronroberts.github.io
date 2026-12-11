# WAVE1: Surfer waveform viewer spike

Status: spike done on branch `wave1`. No binary added. Blake approves the steps below before anything is fetched.

## Obtain Surfer (Blake approves; nothing downloaded here)
- Project: surfer-project.org, source gitlab.com/surfer-project/surfer. Web build is released as a WASM bundle (index.html + .wasm + .js).
- URL, version, size, sha256: NOT verified. The releases page could not be read by the spike. Blake or reviewer-ip must read the latest release page, pick one version, and record URL, size and sha256 here before download.
- Steps once approved: download from the release page, check sha256 against the page, put under `assets/surfer/<version>/` (local path only), record the hash in this file and in `scripts/sri.js` list. Pin the version; the API is unstable.
- Blake must approve: (1) adding a third-party binary, (2) the chosen version, (3) EUPL-1.2 below, (4) site size cost.

## Licence: EUPL-1.2
- Copyleft, weak scope: changes to Surfer itself must be released under EUPL-1.2 (or listed compatible licences). Using it unmodified, served as a separate iframe app, does not make the site EUPL.
- Obligations when we distribute it: ship the licence text and source pointer, keep notices, state it is unmodified. Conflicts with the "no licence notice until Blake chooses" rule only for the site's own code; a third-party notice for Surfer is still required.
- reviewer-ip must confirm before publish. Not legal advice.

## postMessage commands (UNVERIFIED, from memory of Surfer's web API)
- Embed `assets/surfer/<version>/index.html` in an iframe, same origin, `sandbox="allow-scripts allow-same-origin"`.
- Needed: load a waveform from a URL (`{command:"LoadUrl", url}`, blob: URL of our VCD). Possibly also an inject-message command for zoom-to-fit and signal adds.
- All shapes live in `COMMANDS` in `tools/simulator/src/surfer.js`; check against the pinned release and edit only there.

## What the branch has
- `src/vcd.js` `traceToVcd(trace)`: trace/0.1 to VCD (1-bit wires, x before 0, ns, ps if fractional). Tests `test/vcd.test.js`.
- `src/surfer.js`: mount behind a flag (`options.surfer` or localStorage `simulator/surfer`=1), needs `options.surferBase` local path; remote paths refused. Off by default. Tests `test/surfer.test.js`.
- `pane.js`: "Send to Timing" button, shown only if the host passes `options.sendToTiming(traceText)`.

## Host wiring (done in WAVE1B, branch wave1b)
- Workbench host passes `sendToTiming: (text) => timing.load("trace", text)` when mounting the simulator, and opens the Timing pane. Timing already reads `trace` (E3.6). Needs builder-editor or workbench builder, about 5 lines.

## Messages
- builder-sim: spike done, see above. Decision for Blake: approve fetching a pinned Surfer release (and EUPL-1.2) or keep the VCD export only.
- builder-editor WAVE1B: host wired in schematic-editor/src/app.js mountSim via sendtiming.js; tests in schematic-editor/test/sendtiming.test.js. Follow-up for builder-sim: pane.js should await options.sendToTiming before saying "Sent to Timing."
