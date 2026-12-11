// Lazy access to exports.js so the page loads before the export code is needed.
export const loadExports = () => import("./exports.js");
