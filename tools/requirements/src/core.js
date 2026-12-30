// The one place this tool reaches into the requirements core (tools/logic/requirements, ER2), through the core's src/index.js as the
// boundary rule asks. Used to read version 1 documents and to migrate them (migrate.js).
export * from "../../logic/requirements/src/index.js";
