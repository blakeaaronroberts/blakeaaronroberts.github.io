// CR1 (REV2a): in the Workbench the Interface Definition reads the requirements saved under the host's prefix.
import { readContext, requirementsKeyFor } from "../src/index.js";
import { crIdsOf } from "../../shared/src/design/index.js";
import { crIdsOf as modelCrIds } from "../../requirements/src/model.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const doc = { version: 2, title: "", customers: [{ id: "C1", text: "x" }], requirements: [{ id: "R1", customerId: "C1", statement: "s" }] };

Deno.test("requirementsKeyFor follows the diagram key's host prefix", () => {
  assert(requirementsKeyFor("figure-editor/block-diagram/source") === "figure-editor/requirements/requirements");
  assert(requirementsKeyFor("block-diagram/source") === "requirements/requirements");
  assert(requirementsKeyFor(undefined) === "requirements/requirements");
});

Deno.test("readContext reads the Workbench requirements, not the bare key", () => {
  const m = new Map([["figure-editor/requirements/requirements", JSON.stringify({ version: 2, doc })]]);
  Object.defineProperty(globalThis, "localStorage", { value: { getItem: (k) => m.get(k) ?? null }, configurable: true });
  try {
    const c = readContext(false, "figure-editor/block-diagram/source");
    assert(c.requirements?.requirements?.[0]?.id === "R1", "requirements not read");
    assert(readContext(true).requirements === undefined, "severed reads nothing");
  } finally { delete globalThis.localStorage; }
});

Deno.test("one requirements model: Requirements tool and shared reader share crIdsOf", () => {
  assert(crIdsOf === modelCrIds, "duplicate crIdsOf");
});
