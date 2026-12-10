// The one place this tool reaches into the requirements core (tools/logic/requirements, ER2). The core has no src/index.js yet,
// so the boundary rule (import another module only through its src/index.js) is not met here: Steward to add that index.js,
// then this file shrinks to a single `export * from "../../logic/requirements/src/index.js"`.
export * from "../../logic/requirements/src/model.js";
export * from "../../logic/requirements/src/traits.js";
