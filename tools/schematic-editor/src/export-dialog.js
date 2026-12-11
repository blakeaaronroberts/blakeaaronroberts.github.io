// PX1.4: the Export window. One window for every export: what to export (left), its contents and options (middle), the files that
// would be written with sizes (right), and a foot with a summary line, Cancel and Export. The strings are unapproved (listed in
// docs/batches/PX1.4.md). Text from outside (file names, reasons) is only ever set with textContent.
// The DOM-free helpers are exported for the tests; `createExportWindow` draws the window. What each target holds, which files it
// writes and how it writes them is the page's: it is passed in as a `provider` (see below).

import { formatSize, summaryLine, fileTree, nextTarget, targetList, rememberedAuthor } from "../../shared/src/editor/shell/export-helpers.js";
export { formatSize, summaryLine, fileTree, nextTarget, targetList, rememberedAuthor };
export { createExportWindow } from "../../shared/src/editor/shell/export-window.js";
