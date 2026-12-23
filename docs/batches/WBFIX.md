# WBFIX: Workbench tabs and selector restored

Role: builder-editor. Status: In progress 2026-12-23. Branch wbfix.

Cause: SHELL5 step 4 (f50c87aa) passes the Selection pane as `props`; the Workbench host `shell()` had no `data-slot="right"`, so `.fe-props` was null, app.js threw in mount, and `workbenchSwitch`/`tabKeys` never ran.

Done: right slot in `shell()`; `createShell` host mode throws if `props` has no slot; null check in mountPanes; setView and workbenchSwitch report unknown keys; tests in tools/figure-editor/test/wbfix.test.js (the two slot tests failed first); `outerHTML` setter in tools/shared/test/shell-dom.js.

Not done: real-browser click-through scenario (needs Chrome and Blake's go-ahead); checks-card gate entry (not owned); tab registry refactor.
